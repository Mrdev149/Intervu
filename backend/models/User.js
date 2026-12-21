const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role:     { type: String, enum: ['candidate', 'hr', 'admin'], default: 'candidate' },
    avatar:   { type: String, default: '' },

    totalInterviews: { type: Number, default: 0 },
    averageScore:    { type: Number, default: 0 },

  
    voiceEnabled: { type: Boolean, default: true },

    isActive:    { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    isDemo:      { type: Boolean, default: false }, 
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
