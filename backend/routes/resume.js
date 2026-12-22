const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const mongoose = require('mongoose');
const { authenticate } = require('../middleware/auth');
const Resume = require('../models/Resume');
const { processResume } = require('../services/resumeParser');

const router = express.Router();
const uploadDir = path.join(__dirname, '..', 'uploads');

const storage = multer.diskStorage({
  destination: async (_req, _file, callback) => {
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      callback(null, uploadDir);
    } catch (err) {
      callback(err);
    }
  },
  filename: (_req, file, callback) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_');
    callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (allowed.includes(file.mimetype)) return callback(null, true);
    callback(new Error('Only PDF and DOCX files are supported'));
  },
});

async function removeFile(filePath) {
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Failed to remove resume file:', err.message);
  }
}

router.post('/upload', authenticate, upload.single('resume'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'A resume file is required' });

  try {
    const resume = await Resume.create({
      user: req.user._id,
      originalName: req.file.originalname,
      fileName: req.file.filename,
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });

    setImmediate(async () => {
      try {
        const fileType = req.file.mimetype === 'application/pdf' ? 'pdf' : 'docx';
        const result = await processResume(req.file.path, fileType);
        resume.parsed = result.parsed;
        resume.rawText = result.rawText;
        resume.isProcessed = true;
        await resume.save();
      } catch (err) {
        console.error('Resume processing failed:', err.message);
        resume.processingError = err.message;
        await resume.save();
      } finally {
        await removeFile(req.file.path);
      }
    });

    res.status(201).json({ resume });
  } catch (err) {
    await removeFile(req.file.path);
    res.status(500).json({ error: 'Resume upload failed' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ resumes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load resumes' });
  }
});

router.get('/:id/status', authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid resume ID' });
  }
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    res.json({ resume });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load resume status' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid resume ID' });
  }
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    res.json({ resume });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load resume' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid resume ID' });
  }
  try {
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!resume) return res.status(404).json({ error: 'Resume not found' });
    await removeFile(resume.filePath);
    res.json({ message: 'Resume deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete resume' });
  }
});

router.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Resume exceeds 10MB' : err.message });
  }
  if (err) return res.status(400).json({ error: err.message });
  return res.status(500).json({ error: 'Resume request failed' });
});

module.exports = router;
