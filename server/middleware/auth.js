const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (user) => jwt.sign({ sub: String(user._id), role: user.role, v: user.tokenVersion || 0 }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

const protect = asyncHandler(async (req, _res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) throw ApiError.unauthorized();
  let payload;
  try { payload = jwt.verify(token, env.JWT_SECRET); } catch { throw ApiError.unauthorized('Session expired or invalid. Please log in again.'); }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('Account not found or disabled.');
  if ((user.tokenVersion || 0) !== (payload.v || 0)) throw ApiError.unauthorized('Session ended. Please log in again.');
  req.user = user;
  next();
});
const requireRole = (...roles) => (req, _res, next) => (roles.includes(req.user?.role) ? next() : next(ApiError.forbidden()));
module.exports = { protect, requireRole, signToken };
