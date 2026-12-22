const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    type: { type: String, enum: ['technical', 'behavioral'], required: true },
    difficulty: { type: String, required: true },
    topic: { type: String, default: '' },
    expectedKeywords: [{ type: String }],
    followUp: { type: String, default: '' },
  },
  { _id: false }
);

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    questionIndex: { type: Number, required: true },
    answer: { type: String, default: '' },
    timeTaken: { type: Number, default: 0 },
    inputType: { type: String, enum: ['text', 'audio'], default: 'text' },
    evaluation: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true },
    title: { type: String, default: '' },
    interviewType: {
      type: String,
      enum: ['mixed', 'technical', 'behavioral'],
      default: 'mixed',
    },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    jobRole: { type: String, default: '' },
    totalQuestions: { type: Number, required: true },
    questions: [questionSchema],
    answers: [answerSchema],
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    currentQuestionIndex: { type: Number, default: 0 },
    startedAt: { type: Date },
    completedAt: { type: Date },
    duration: { type: Number, default: 0 },
    finalScore: { type: Number, default: 0 },
    recommendation: { type: String, default: '' },
    report: { type: mongoose.Schema.Types.Mixed, default: null },
    integrity: {
      tabSwitchCount: { type: Number, default: 0 },
      warnings: [{ type: mongoose.Schema.Types.Mixed }],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Interview', interviewSchema);
