const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
  isActive: { type: Boolean, default: true },
  onboardingCompleted: { type: Boolean, default: false },
  careerTarget: { type: String, default: '' },
  userType: { type: String, enum: ['student', 'graduate', 'experienced', 'intern', 'entry', 'changer', 'freelancer', 'advancement', ''], default: '' },
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },
  tokenVersion: { type: Number, default: 0 },
  lastLoginAt: Date,
}, { timestamps: true });

userSchema.pre('save', async function hash(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
userSchema.methods.comparePassword = function compare(pw) { return bcrypt.compare(pw, this.password); };
userSchema.set('toJSON', { transform: (_d, r) => { delete r.password; delete r.resetPasswordToken; delete r.resetPasswordExpires; delete r.__v; return r; } });

module.exports = mongoose.model('User', userSchema);
