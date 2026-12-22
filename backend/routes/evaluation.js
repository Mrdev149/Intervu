const express = require('express');
const mongoose = require('mongoose');
const { authenticate } = require('../middleware/auth');
const Interview = require('../models/Interview');

const router = express.Router();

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

router.get('/stats/overview', authenticate, async (req, res) => {
  try {
    const interviews = await Interview.find({ user: req.user._id }).sort({ createdAt: -1 });
    const completed = interviews.filter((item) => item.status === 'completed');
    const scores = completed.map((item) => Number(item.finalScore) || 0);
    const averageScore = scores.length
      ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
      : 0;

    res.json({
      stats: {
        total: interviews.length,
        completed: completed.length,
        averageScore,
        bestScore: scores.length ? Math.max(...scores) : 0,
        scoreTrend: completed
          .slice()
          .reverse()
          .map((item, index) => ({ interview: `#${index + 1}`, score: item.finalScore })),
        recentInterviews: completed.slice(0, 5).map((item) => ({
          id: item._id,
          score: item.finalScore,
          difficulty: item.difficulty,
          recommendation: item.recommendation,
          date: item.completedAt || item.updatedAt,
        })),
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load evaluation stats' });
  }
});

router.get('/:id/report', authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid interview ID' });
  }
  try {
    const interview = await Interview.findOne({ _id: req.params.id, user: req.user._id });
    if (!interview) return res.status(404).json({ error: 'Interview not found' });
    if (interview.status !== 'completed') {
      return res.status(409).json({ error: 'Interview is not completed' });
    }
    res.json({ report: buildReport(interview) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load report' });
  }
});

module.exports = router;
