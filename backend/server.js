const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const helmet   = require('helmet');
const morgan   = require('morgan');
const rateLimit = require('express-rate-limit');
const path     = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const authRoutes       = require('./routes/auth');
const userRoutes       = require('./routes/user');
const resumeRoutes     = require('./routes/resume');
const interviewRoutes  = require('./routes/interview');
const evaluationRoutes = require('./routes/evaluation');

const app = express();

app.use(helmet());
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      100,
  message:  { error: 'Too many requests, please wait.' },
});
app.use('/api/', limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

app.use('/api/auth',       authRoutes);
app.use('/api/user',       userRoutes);
app.use('/api/resume',     resumeRoutes);
app.use('/api/interview',  interviewRoutes);
app.use('/api/evaluation', evaluationRoutes);

app.get('/health', (req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

app.use((req, res) => res.status(404).json({ error: `Route ${req.originalUrl} not found` }));
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.statusCode || 500).json({ error: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
const mongoUri = (process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai-interviewer').trim();

if (!process.env.MONGODB_URI) {
  console.warn('MONGODB_URI is not set; falling back to mongodb://127.0.0.1:27017/ai-interviewer');
}

if (!process.env.GEMINI_API_KEY) {
  console.warn('GEMINI_API_KEY is not set; AI features will use fallback behavior where available');
}

mongoose
  .connect(mongoUri)
  .then(() => {
    console.log('✅ MongoDB connected');
    app.listen(PORT, () => {
      console.log(`🚀 Server: http://localhost:${PORT}`);
      console.log(`📡 API:    http://localhost:${PORT}/api`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB failed:', err.message);
    process.exit(1);
  });

module.exports = app;
