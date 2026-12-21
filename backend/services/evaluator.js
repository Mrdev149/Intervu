const { generateJSON, getClient } = require('../config/gemini');

// ─── Evaluate a single answer ───────────────────────────────────────────────
async function evaluateAnswer(question, answer, expectedKeywords = []) {
  // Short / empty answer — return zero immediately, no API call
  if (!answer || answer.trim().length < 10) {
    return {
      score: 0, relevance: 0, depth: 0, clarity: 0,
      feedback: 'No meaningful answer was provided.',
      keywords: [], missedKeywords: Array.isArray(expectedKeywords) ? expectedKeywords : [],
      strengths: [], improvements: ['Please provide a detailed answer next time'],
    };
  }

  const prompt = `You are a senior technical interviewer evaluating a candidate's answer.

Question: ${question.text}
Type: ${question.type}
Expected concepts: ${(expectedKeywords || []).join(', ') || 'general knowledge'}

Candidate answer:
"""
${answer.slice(0, 2000)}
"""

CRITICAL: Return ONLY a raw JSON object. No markdown. No code fences.
Start with { and end with }

{
  "score": 7,
  "relevance": 8,
  "depth": 6,
  "clarity": 7,
  "feedback": "2-3 sentences of constructive feedback here",
  "keywords": ["concept1", "concept2"],
  "missedKeywords": ["missed1", "missed2"],
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["improvement 1", "improvement 2"]
}

Scoring: 9-10 Exceptional | 7-8 Good | 5-6 Adequate | 3-4 Partial | 0-2 Minimal`;

  try {
    const result = await generateJSON(prompt, { temperature: 0.2, maxOutputTokens: 600 });

    // Ensure all numeric fields are actually numbers
    return {
      score:           Number(result.score)     || 5,
      relevance:       Number(result.relevance) || 5,
      depth:           Number(result.depth)     || 5,
      clarity:         Number(result.clarity)   || 5,
      feedback:        String(result.feedback   || 'Answer evaluated.'),
      keywords:        Array.isArray(result.keywords)       ? result.keywords.map(String)       : [],
      missedKeywords:  Array.isArray(result.missedKeywords) ? result.missedKeywords.map(String) : [],
      strengths:       Array.isArray(result.strengths)      ? result.strengths.map(String)      : [],
      improvements:    Array.isArray(result.improvements)   ? result.improvements.map(String)   : [],
    };
  } catch (err) {
    console.warn('Evaluation failed, using default scores:', err.message);
    return {
      score: 5, relevance: 5, depth: 5, clarity: 5,
      feedback: 'Your answer was received. Automated evaluation was unavailable.',
      keywords: [], missedKeywords: [],
      strengths: ['Answer submitted'], improvements: ['Try to be more detailed'],
    };
  }
}

// ─── Generate final report ───────────────────────────────────────────────────
async function generateFinalReport(interview, parsedResume) {
  const evaluated = (interview.answers || []).filter(
    (a) => a.evaluation && a.evaluation.score != null
  );

  if (evaluated.length === 0) {
    return {
      finalScore: 0,
      overallFeedback: 'No answers were submitted.',
      strengths: [], areasForImprovement: [], recommendation: 'no_hire',
    };
  }

  const totalScore = evaluated.reduce((s, a) => s + (Number(a.evaluation.score) || 0), 0);
  const finalScore = Math.round((totalScore / (evaluated.length * 10)) * 100);

  const allStrengths    = [...new Set(evaluated.flatMap((a) => a.evaluation.strengths    || []))];
  const allImprovements = [...new Set(evaluated.flatMap((a) => a.evaluation.improvements || []))];

  const prompt = `You are an HR professional writing a final interview assessment.

Skills: ${(parsedResume?.technicalSkills || []).slice(0, 10).join(', ') || 'Not specified'}
Final Score: ${finalScore}/100
Answered: ${evaluated.length} of ${(interview.questions || []).length} questions

Scores: ${evaluated.map((a, i) => `Q${i + 1}: ${a.evaluation.score}/10`).join(', ')}
Strengths seen: ${allStrengths.slice(0, 4).join(', ') || 'none noted'}
Areas to improve: ${allImprovements.slice(0, 4).join(', ') || 'none noted'}

CRITICAL: Return ONLY a raw JSON object. No markdown. No code fences.
Start with { and end with }

{
  "overallFeedback": "3-4 sentence assessment of the candidate",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "areasForImprovement": ["area 1", "area 2", "area 3"],
  "recommendation": "hire",
  "recommendationReason": "1-2 sentence reason"
}

recommendation must be exactly one of: strong_hire, hire, borderline, no_hire`;

  try {
    const report = await generateJSON(prompt, { temperature: 0.3, maxOutputTokens: 500 });

    // Validate recommendation value
    const validRecs = ['strong_hire', 'hire', 'borderline', 'no_hire'];
    const rec = validRecs.includes(report.recommendation)
      ? report.recommendation
      : (finalScore >= 70 ? 'hire' : finalScore >= 50 ? 'borderline' : 'no_hire');

    return {
      finalScore,
      overallFeedback:      String(report.overallFeedback || 'Interview completed.'),
      strengths:            Array.isArray(report.strengths)            ? report.strengths.map(String)            : allStrengths.slice(0, 3),
      areasForImprovement:  Array.isArray(report.areasForImprovement)  ? report.areasForImprovement.map(String)  : allImprovements.slice(0, 3),
      recommendation:       rec,
      recommendationReason: String(report.recommendationReason || ''),
    };
  } catch (err) {
    console.warn('Final report generation failed, using computed fallback:', err.message);
    return {
      finalScore,
      overallFeedback: `Interview completed with a score of ${finalScore}/100.`,
      strengths:           allStrengths.slice(0, 3),
      areasForImprovement: allImprovements.slice(0, 3),
      recommendation: finalScore >= 70 ? 'hire' : finalScore >= 50 ? 'borderline' : 'no_hire',
    };
  }
}

// ─── Transcribe audio via Gemini multimodal ─────────────────────────────────
async function transcribeAudio(audioBuffer, mimeType = 'audio/webm') {
  try {
    const ai = getClient();

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          parts: [
            { text: 'Transcribe this audio exactly. Return only the spoken words, no commentary.' },
            { inlineData: { mimeType, data: audioBuffer.toString('base64') } },
          ],
        },
      ],
    });

    const text = (response.text || '').trim();
    return text || '[Could not transcribe audio]';
  } catch (err) {
    console.warn('Audio transcription failed:', err.message);
    return '[Transcription unavailable — please type your answer]';
  }
}

module.exports = { evaluateAnswer, generateFinalReport, transcribeAudio };
