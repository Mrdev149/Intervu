const express = require('express');
const { authenticate } = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

router.get('/profile', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

router.patch('/profile', authenticate, async (req, res) => {
  try {
    const allowed = ['name', 'preferredLanguage', 'voiceEnabled'];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
