const { v4: uuidv4 } = require('uuid');
const { generateJSON, generateText } = require('../config/gemini');

const QUESTION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          text: { type: 'STRING' },
          type: { type: 'STRING' },
          difficulty: { type: 'STRING' },
          topic: { type: 'STRING' },
          expectedKeywords: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
          followUp: { type: 'STRING' },
        },
        required: ['text', 'type', 'difficulty', 'topic', 'expectedKeywords', 'followUp'],
      },
    },
  },
  required: ['questions'],
};

async function generateQuestions(parsedResume, options = {}) {
  const {
    interviewType = 'mixed',
    difficulty = 'medium',
    totalQuestions = 8,
    jobRole = null,
  } = options;

  const safeTotal = Math.min(Math.max(parseInt(totalQuestions, 10) || 8, 3), 15);
  const techCount = interviewType === 'behavioral'
    ? 0
    : interviewType === 'technical'
      ? safeTotal
      : Math.ceil(safeTotal * 0.6);
  const behavCount = safeTotal - techCount;

  const skills = (parsedResume?.technicalSkills || parsedResume?.skills || []).slice(0, 15);

  try {
    const resumeSummary = buildResumeSummary(parsedResume);

    const prompt = `You are a senior technical interviewer. Generate interview questions based on this candidate's resume.

${resumeSummary}
${jobRole ? `Target Role: ${jobRole}` : ''}
Difficulty: ${difficulty} (${getDifficultyGuideline(difficulty)})

Generate EXACTLY ${techCount} technical questions and ${behavCount} behavioral questions.

CRITICAL: Return ONLY a raw JSON object. No markdown. No code fences. No explanation.
The JSON must start with { and end with }

{
  "questions": [
    {
      "id": "unique_id_1",
      "text": "Full question text here",
      "type": "technical",
      "difficulty": "${difficulty}",
      "topic": "specific topic name",
      "expectedKeywords": ["keyword1", "keyword2", "keyword3"],
      "followUp": "a follow-up question"
    }
  ]
}

Rules:
- Technical questions MUST reference skills from the resume
- Behavioral questions MUST use STAR format ("Tell me about a time...")
- Each question must be unique and specific`;

    const result = await generateJSON(prompt, {
      temperature: 0.3,
      maxOutputTokens: 2500,
      responseMimeType: 'application/json',
      responseSchema: QUESTION_RESPONSE_SCHEMA,
    });

    let questions = normalizeQuestionPayload(result);

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error('Gemini returned empty questions array');
    }

    questions = questions.map((q) => ({
      id: String(q.id || uuidv4()),
      text: String(q.text || ''),
      type: String(q.type || 'technical'),
      difficulty: String(q.difficulty || difficulty),
      topic: String(q.topic || ''),
      expectedKeywords: Array.isArray(q.expectedKeywords) ? q.expectedKeywords.map(String) : [],
      followUp: String(q.followUp || ''),
    }));

    console.log(`Gemini generated ${questions.length} questions`);
    return questions;
  } catch (err) {
    const message = String(err?.message || err || '');
    if (/quota|429|RESOURCE_EXHAUSTED|cooldown/i.test(message)) {
      console.warn('Gemini unavailable due to quota limits, using fallback questions:', message);
    } else {
      console.warn('Gemini question generation failed, using fallback:', message);
    }
    return generateFallbackQuestions(skills, { totalQuestions: safeTotal, difficulty });
  }
}

function normalizeQuestionPayload(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.questions)) return payload.questions;

  if (typeof payload === 'string') {
    try {
      return normalizeQuestionPayload(JSON.parse(payload));
    } catch {
      return [];
    }
  }

  return [];
}

function generateFallbackQuestions(skills, options = {}) {
  const { totalQuestions = 5, difficulty = 'medium' } = options;

  const technicalTemplates = [
    (skill) => ({ text: `Explain ${skill} and describe a real project where you used it.`, topic: skill }),
    (skill) => ({ text: `What are the key advantages and limitations of ${skill}?`, topic: skill }),
    (skill) => ({ text: `How would you debug a critical issue in a ${skill} application?`, topic: skill }),
    (skill) => ({ text: `Describe the best practices you follow when working with ${skill}.`, topic: skill }),
    (skill) => ({ text: `How does ${skill} compare to its alternatives, and when would you pick it?`, topic: skill }),
  ];

  const behavioralQuestions = [
    { text: 'Tell me about a time you solved a difficult technical problem. What was your approach?', topic: 'Problem Solving' },
    { text: 'Describe a situation where you had to learn a new technology quickly under pressure.', topic: 'Adaptability' },
    { text: 'Tell me about a time you disagreed with a teammate. How did you handle it?', topic: 'Collaboration' },
  ];

  const questions = [];
  const skillList = Array.isArray(skills) && skills.length > 0
    ? skills
    : ['Software Engineering', 'Problem Solving', 'System Design'];

  for (let i = 0; i < Math.min(totalQuestions, skillList.length * technicalTemplates.length); i += 1) {
    const skill = skillList[i % skillList.length];
    const template = technicalTemplates[Math.floor(i / skillList.length) % technicalTemplates.length];
    const generated = template(skill);

    questions.push({
      id: uuidv4(),
      text: generated.text,
      type: 'technical',
      difficulty: String(difficulty),
      topic: String(generated.topic),
      expectedKeywords: [String(skill)],
      followUp: `Can you go deeper on how ${skill} works internally?`,
    });

    if (questions.length >= totalQuestions) break;
  }

  for (const question of behavioralQuestions) {
    if (questions.length >= totalQuestions) break;
    questions.push({
      id: uuidv4(),
      text: question.text,
      type: 'behavioral',
      difficulty: String(difficulty),
      topic: question.topic,
      expectedKeywords: [],
      followUp: 'What would you do differently if you faced that situation again?',
    });
  }

  console.log(`Fallback generated ${questions.length} questions`);
  return questions.slice(0, totalQuestions);
}

function buildResumeSummary(parsed) {
  if (!parsed) return 'No resume data provided.';

  const parts = [];
  if (parsed.name) parts.push(`Candidate: ${parsed.name}`);
  if (parsed.totalExperienceYears) parts.push(`Experience: ${parsed.totalExperienceYears} years`);
  if (parsed.technicalSkills?.length) {
    parts.push(`Technical Skills: ${parsed.technicalSkills.slice(0, 15).join(', ')}`);
  }
  if (parsed.experience?.length) {
    const recent = parsed.experience
      .slice(0, 2)
      .map((experience) => `${experience.role} at ${experience.company}`)
      .join(', ');
    parts.push(`Recent Experience: ${recent}`);
  }
  if (parsed.education?.length) {
    const education = parsed.education[0];
    parts.push(`Education: ${education.degree} in ${education.field} from ${education.institution}`);
  }
  if (parsed.projects?.length) {
    parts.push(`Projects: ${parsed.projects.slice(0, 2).map((project) => project.name).join(', ')}`);
  }

  return parts.join('\n');
}

function getDifficultyGuideline(difficulty) {
  return {
    easy: 'ask fundamental concepts and basic definitions',
    medium: 'ask practical application and trade-offs',
    hard: 'ask system design, optimisation and advanced concepts',
  }[difficulty] || 'ask practical questions';
}

async function generateFollowUp(question, answer) {
  try {
    const prompt = `Interview question: "${question}"\nCandidate answer: "${answer}"\n\nGenerate ONE short follow-up question to probe deeper. Return ONLY the question text.`;
    const text = await generateText(prompt, { temperature: 0.5, maxOutputTokens: 100 });
    return typeof text === 'string' ? text.trim() : 'Can you elaborate on that?';
  } catch {
    return 'Can you explain that in more detail?';
  }
}

module.exports = { generateQuestions, generateFollowUp };
