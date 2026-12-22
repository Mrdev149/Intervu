const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const { authenticate } = require('../middleware/auth');
const Resume = require('../models/Resume');
const Interview = require('../models/Interview');
const { generateQuestions } = require('../services/questionGenerator');
const { synthesizeSpeech } = require('../services/tts');
const { evaluateAnswer, generateFinalReport, transcribeAudio } = require('../services/evaluator');

const router = express.Router();
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function validId(id) {
  return mongoose.isValidObjectId(id);
}

async function findOwnedInterview(id, userId) {
  if (!validId(id)) return null;
  return Interview.findOne({ _id: id, user: userId });
}

function buildReport(interview) {
  const questionBreakdown = interview.questions.map((question, index) => {
    const answer = interview.answers.find((item) => item.questionIndex === index);
    const evaluation = answer?.evaluation || {};
    return {
      question: question.text,
      type: question.type,
      answer: answer?.answer || '',
      score: Number(evaluation.score) || 0,
      relevance: Number(evaluation.relevance) || 0,
      depth: Number(evaluation.depth) || 0,
      clarity: Number(evaluation.clarity) || 0,
      feedback: evaluation.feedback || '',
      strengths: evaluation.strengths || [],
      improvements: evaluation.improvements || [],
    };
  });

  return {
    ...interview.report,
    title: interview.title,
    difficulty: interview.difficulty,
    completedAt: interview.completedAt,
    duration: interview.duration,
    integrity: interview.integrity,
    questionBreakdown,
  };
}

router.post('/create', authenticate, async (req, res) => {
  const { resumeId, interviewType = 'mixed', difficulty = 'medium', jobRole = '', totalQuestions = 8 } = req.body;
  if (!resumeId || !validId(resumeId)) return res.status(400).json({ error: 'A valid resume ID is required' });
  if (!['mixed', 'technical', 'behavioral'].includes(interviewType)) {
    return res.status(400).json({ error: 'Invalid interview type' });
  }
  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    return res.status(400).json({ error: 'Invalid difficulty' });
  }

  const count = Math.min(Math.max(parseInt(totalQuestions, 10) || 8, 3), 15);

  try {
    const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    if (!resume.isProcessed || !resume.parsed) {
      return res.status(409).json({ error: 'Resume is still processing' });
    }

    const questions = await generateQuestions(resume.parsed, {
      interviewType,
      difficulty,
      totalQuestions: count,
      jobRole,
    });

    const interview = await Interview.create({
      user: req.user._id,
      resume: resume._id,
      title: `${jobRole || 'Mock'} Interview`,
      interviewType,
      difficulty,
      jobRole,
      totalQuestions: questions.length,
      questions,
    });

    res.status(201).json({ interview });
  } catch (err) {
    console.error('Interview create failed:', err.message);
    res.status(500).json({ error: 'Failed to create interview' });
  }
});

router.post('/:id/start', authenticate, async (req, res) => {
  try {
    const interview = await findOwnedInterview(req.params.id, req.user._id);
    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    if (interview.status === 'completed') return res.status(409).json({ error: 'Interview is already completed' });

    interview.status = 'in_progress';
    interview.startedAt = interview.startedAt || new Date();
    interview.currentQuestionIndex = 0;
    await interview.save();
    res.json({ interview });
  } catch (err) {
    res.status(500).json({ error: 'Failed to start interview' });
  }
});

router.get('/:id/question/:index', authenticate, async (req, res) => {
  const index = Number(req.params.index);
  if (!Number.isInteger(index) || index < 0) {
    return res.status(400).json({ error: 'Invalid question index' });
  }
  try {
    const interview = await findOwnedInterview(req.params.id, req.user._id);
    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    const question = interview.questions[index];
    if (!question) return res.status(404).json({ error: 'Question not found' });

    interview.currentQuestionIndex = index;
    await interview.save();
    const audio = await synthesizeSpeech(question.text);
    res.json({ question, audio });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load question' });
  }
});

router.post('/:id/answer', authenticate, async (req, res) => {
  const { questionId, answer, questionIndex, timeTaken = 0 } = req.body;
  if (!questionId || !answer || typeof answer !== 'string') {
    return res.status(400).json({ error: 'Question ID and answer are required' });
  }
  const index = Number(questionIndex);
  if (!Number.isInteger(index) || index < 0) {
    return res.status(400).json({ error: 'Invalid question index' });
  }

  try {
    const interview = await findOwnedInterview(req.params.id, req.user._id);
    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    const question = interview.questions[index];
    if (!question || question.id !== questionId) {
      return res.status(400).json({ error: 'Question does not match this interview' });
    }

    const evaluation = await evaluateAnswer(question, answer, question.expectedKeywords);
    const existing = interview.answers.find((item) => item.questionIndex === index);
    const answerData = {
      questionId,
      questionIndex: index,
      answer,
      timeTaken: Math.max(Number(timeTaken) || 0, 0),
      inputType: 'text',
      evaluation,
    };
    if (existing) Object.assign(existing, answerData);
    else interview.answers.push(answerData);
    await interview.save();
    res.json({ evaluation });
  } catch (err) {
    console.error('Answer evaluation failed:', err.message);
    res.status(500).json({ error: 'Failed to evaluate answer' });
  }
});

router.post('/:id/answer/audio', authenticate, audioUpload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'An audio recording is required' });
  const { questionId, questionIndex, timeTaken = 0 } = req.body;
  const index = Number(questionIndex);
  if (!questionId || !Number.isInteger(index) || index < 0) {
    return res.status(400).json({ error: 'Question ID and index are required' });
  }

  try {
    const interview = await findOwnedInterview(req.params.id, req.user._id);
    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    const question = interview.questions[index];
    if (!question || question.id !== questionId) {
      return res.status(400).json({ error: 'Question does not match this interview' });
    }

    const transcription = await transcribeAudio(req.file.buffer, req.file.mimetype);
    const evaluation = await evaluateAnswer(question, transcription, question.expectedKeywords);
    const answerData = {
      questionId,
      questionIndex: index,
      answer: transcription,
      timeTaken: Math.max(Number(timeTaken) || 0, 0),
      inputType: 'audio',
      evaluation,
    };
    const existing = interview.answers.find((item) => item.questionIndex === index);
    if (existing) Object.assign(existing, answerData);
    else interview.answers.push(answerData);
    await interview.save();
    res.json({ transcription, evaluation });
  } catch (err) {
    console.error('Audio answer failed:', err.message);
    res.status(500).json({ error: 'Failed to process audio answer' });
  }
});

router.post('/:id/complete', authenticate, async (req, res) => {
  try {
    const interview = await findOwnedInterview(req.params.id, req.user._id);
    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    if (interview.status === 'completed') {
      return res.json({ interview, report: buildReport(interview) });
    }

    const resume = await Resume.findOne({ _id: interview.resume, user: req.user._id });
    const reportData = await generateFinalReport(interview, resume?.parsed);
    interview.status = 'completed';
    interview.completedAt = new Date();
    interview.duration = interview.startedAt
      ? Math.max(Math.floor((interview.completedAt - interview.startedAt) / 1000), 0)
      : 0;
    interview.finalScore = reportData.finalScore;
    interview.recommendation = reportData.recommendation;
    interview.report = reportData;
    await interview.save();

    res.json({ interview, report: buildReport(interview) });
  } catch (err) {
    console.error('Interview completion failed:', err.message);
    res.status(500).json({ error: 'Failed to complete interview' });
  }
});

router.post('/:id/anticheat', authenticate, async (req, res) => {
  const { event, duration = 0 } = req.body;
  if (!event) return res.status(400).json({ error: 'Event is required' });
  try {
    const interview = await findOwnedInterview(req.params.id, req.user._id);
    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    if (event === 'tab_switch') interview.integrity.tabSwitchCount += 1;
    interview.integrity.warnings.push({ event, duration, timestamp: new Date() });
    await interview.save();
    res.json({ integrity: interview.integrity });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record anti-cheat event' });
  }
});

router.get('/', authenticate, async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const filter = { user: req.user._id };
  if (['pending', 'in_progress', 'completed'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  try {
    const [interviews, count] = await Promise.all([
      Interview.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Interview.countDocuments(filter),
    ]);
    res.json({ interviews, pages: Math.max(Math.ceil(count / limit), 1) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load interviews' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const interview = await findOwnedInterview(req.params.id, req.user._id);
    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    res.json({ interview });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load interview' });
  }
});

router.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Audio exceeds 10MB' : err.message });
  }
  if (err) return res.status(400).json({ error: err.message });
  return res.status(500).json({ error: 'Interview request failed' });
});

module.exports = router;
