const { GoogleGenAI } = require('@google/genai');

const DEFAULT_MODEL = 'gemini-2.5-flash';
let geminiCooldownUntil = 0;

function getApiKey() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set');
  }
  return apiKey;
}

function getClient() {
  return new GoogleGenAI({ apiKey: getApiKey() });
}

function getCooldownError() {
  if (Date.now() < geminiCooldownUntil) {
    const waitMs = Math.max(geminiCooldownUntil - Date.now(), 0);
    const waitSeconds = Math.ceil(waitMs / 1000);
    return new Error(`Gemini quota cooldown active. Retry in ${waitSeconds}s.`);
  }
  return null;
}

function parseRetryDelayMs(rawMessage) {
  if (!rawMessage) return null;

  const retryInfoMatch = rawMessage.match(/"retryDelay":"(\d+)s"/i);
  if (retryInfoMatch) {
    return parseInt(retryInfoMatch[1], 10) * 1000;
  }

  const decimalSecondsMatch = rawMessage.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  if (decimalSecondsMatch) {
    return Math.ceil(parseFloat(decimalSecondsMatch[1]) * 1000);
  }

  const integerSecondsMatch = rawMessage.match(/retry in\s+(\d+)\s*s/i);
  if (integerSecondsMatch) {
    return parseInt(integerSecondsMatch[1], 10) * 1000;
  }

  return null;
}

function isQuotaErrorMessage(rawMessage) {
  return /429|RESOURCE_EXHAUSTED|quota exceeded|rate limit/i.test(rawMessage || '');
}

function updateQuotaCooldown(err) {
  const rawMessage = String(err?.message || err || '');
  if (!isQuotaErrorMessage(rawMessage)) return false;

  const retryDelayMs = parseRetryDelayMs(rawMessage) || 60000;
  geminiCooldownUntil = Date.now() + retryDelayMs;
  return true;
}

function stripCodeFences(text) {
  return text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
}

function findBalancedJsonBlocks(text) {
  const blocks = [];
  let start = -1;
  let depth = 0;
  let quote = null;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if ((ch === '{' || ch === '[') && depth === 0) {
      start = i;
      depth = 1;
      continue;
    }

    if (depth === 0) continue;

    if (ch === '{' || ch === '[') {
      depth += 1;
      continue;
    }

    if (ch === '}' || ch === ']') {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        blocks.push(text.slice(start, i + 1));
        start = -1;
      }
    }
  }

  return blocks;
}

function repairJson(candidate) {
  return candidate
    .replace(/^\uFEFF/, '')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/[\u0000-\u0019]/g, ' ');
}

function buildGenerationConfig(options = {}) {
  const config = {
    temperature: options.temperature ?? 0.4,
    maxOutputTokens: options.maxOutputTokens ?? 2048,
  };

  if (options.responseMimeType) {
    config.responseMimeType = options.responseMimeType;
  }

  if (options.responseSchema) {
    config.responseSchema = options.responseSchema;
  }

  return config;
}

function tryParseJsonCandidates(candidates) {
  const errors = [];

  for (const candidate of candidates) {
    try {
      return JSON.parse(repairJson(candidate));
    } catch (err) {
      errors.push(err);
    }
  }

  if (errors.length > 0) {
    throw errors[0];
  }

  throw new Error('No JSON object or array found in Gemini response');
}

async function generateText(prompt, options = {}) {
  const cooldownError = getCooldownError();
  if (cooldownError) {
    throw cooldownError;
  }

  const ai = getClient();
  const response = await ai.models.generateContent({
    model: options.model || DEFAULT_MODEL,
    contents: prompt,
    config: buildGenerationConfig(options),
  });
  return response.text;
}

async function repairJsonWithModel(raw, options = {}) {
  const repairPrompt = `Convert the following content into valid JSON.

Rules:
- Return only valid JSON
- Do not add explanations
- Do not wrap in markdown
- Preserve the original structure and values as closely as possible
- If the content is a JSON object, return a JSON object
- If the content is a JSON array, return a JSON array

Content:
${raw}`;

  const repaired = await generateText(repairPrompt, {
    ...options,
    temperature: 0,
    maxOutputTokens: options.maxOutputTokens ?? 2500,
    responseMimeType: 'application/json',
  });

  const cleaned = stripCodeFences(repaired);
  const blocks = findBalancedJsonBlocks(cleaned);
  const candidates = blocks.length > 0 ? blocks : [cleaned];
  return tryParseJsonCandidates(candidates);
}

async function generateJSON(prompt, options = {}, retries = 2) {
  try {
    const raw = await generateText(prompt, {
      ...options,
      temperature: options.temperature ?? 0.2,
    });

    const cleaned = stripCodeFences(raw);
    const blocks = findBalancedJsonBlocks(cleaned);
    const candidates = blocks.length > 0 ? blocks : [cleaned];

    return tryParseJsonCandidates(candidates);
  } catch (err) {
    const quotaLimited = updateQuotaCooldown(err);
    const isRateLimit = quotaLimited || (err?.message || '').includes('429');

    if (!isRateLimit && retries > 0) {
      try {
        const raw = await generateText(prompt, {
          ...options,
          temperature: options.temperature ?? 0.2,
        });
        return await repairJsonWithModel(raw, options);
      } catch (repairErr) {
        err = repairErr;
      }
    }

    if ((err?.message || '').includes('429') && retries > 0) {
      console.log('Gemini quota hit, retrying in 10s...');
      await new Promise((resolve) => setTimeout(resolve, 10000));
      return generateJSON(prompt, options, retries - 1);
    }
    console.error('Gemini JSON parse failed:', err.message);
    throw err;
  }
}

module.exports = { getClient, generateText, generateJSON, DEFAULT_MODEL };
