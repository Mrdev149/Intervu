const pdfParse = require('pdf-parse');
const mammoth  = require('mammoth');
const fs       = require('fs').promises;
const { generateJSON } = require('../config/gemini');

async function extractTextFromFile(filePath, fileType) {
  const buffer = await fs.readFile(filePath);
  if (fileType === 'pdf') {
    const data = await pdfParse(buffer);
    return data.text;
  }
  if (fileType === 'docx' || fileType === 'doc') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  throw new Error(`Unsupported file type: ${fileType}`);
}

async function parseResumeWithAI(rawText) {
  const prompt = `You are a resume parser. Extract information from this resume.

CRITICAL: Return ONLY a raw JSON object. No markdown. No code fences. No explanation.
The response must start with { and end with }

Resume:
"""
${rawText.slice(0, 8000)}
"""

Return this exact JSON structure (use empty string or empty array for missing fields, never null):
{
  "name": "",
  "email": "",
  "phone": "",
  "location": "",
  "summary": "",
  "skills": [],
  "technicalSkills": [],
  "softSkills": [],
  "experience": [{"company":"","role":"","duration":"","startDate":"","endDate":"","description":"","technologies":[]}],
  "education": [{"institution":"","degree":"","field":"","year":"","gpa":""}],
  "projects": [{"name":"","description":"","technologies":[],"url":""}],
  "certifications": [],
  "languages": [],
  "totalExperienceYears": 0
}`;

  // generateJSON already returns a parsed object — do NOT call JSON.parse on it again
  const parsed = await generateJSON(prompt, { temperature: 0.1, maxOutputTokens: 3000 });

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Gemini returned invalid resume data');
  }

  return parsed;
}

function parseResumeKeywords(rawText) {
  const lines      = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  const emailMatch = rawText.match(/[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(\+?\d[\d\s\-().]{8,}\d)/);

  const techKeywords = [
    'JavaScript','TypeScript','Python','Java','C++','C#','Go','Rust','Ruby','Kotlin','Swift',
    'React','Next.js','Vue','Angular','Node.js','Express','Django','Flask','FastAPI','Spring',
    'MongoDB','PostgreSQL','MySQL','Redis','Docker','Kubernetes','AWS','GCP','Azure',
    'Machine Learning','Deep Learning','TensorFlow','PyTorch','HTML','CSS','Tailwind',
  ];

  const foundSkills = techKeywords.filter((s) =>
    new RegExp(s.replace(/\+/g, '\\+'), 'i').test(rawText)
  );

  return {
    name: lines[0] || '',
    email: emailMatch?.[0] || '',
    phone: phoneMatch?.[0]?.trim() || '',
    location: '', summary: '',
    skills: foundSkills,
    technicalSkills: foundSkills,
    softSkills: [], experience: [], education: [], projects: [],
    certifications: [], languages: [], totalExperienceYears: 0,
  };
}

async function processResume(filePath, fileType) {
  const rawText = await extractTextFromFile(filePath, fileType);
  let parsed;
  try {
    parsed = await parseResumeWithAI(rawText);
    if (!parsed.skills || parsed.skills.length === 0) {
      throw new Error('No skills detected by AI');
    }
  } catch (err) {
    console.warn('⚠️ Gemini resume parsing failed, using keyword fallback:', err.message);
    parsed = parseResumeKeywords(rawText);
  }
  return { rawText, parsed };
}

module.exports = { processResume, extractTextFromFile, parseResumeWithAI };
