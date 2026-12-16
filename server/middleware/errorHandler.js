const env = require('../config/env');
// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, _next) => {
  let status = err.status || 500; let message = err.message || 'Server error'; let details = err.details;
  if (err.name === 'ValidationError') { status = 400; message = 'Validation failed'; details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })); }
  if (err.name === 'CastError') { status = 400; message = 'Invalid identifier'; }
  if (err.code === 11000) { status = 409; message = `Duplicate value for ${Object.keys(err.keyValue || err.keyPattern || { field: 1 }).join(', ')}`; }
  if (err.code === 'LIMIT_FILE_SIZE') { status = 413; message = `File too large (max ${env.MAX_UPLOAD_MB} MB)`; }
  if (err.type === 'entity.too.large') { status = 413; message = 'Request body too large'; }
  if (status >= 500) {
    // Log without request bodies or headers so passwords/tokens never reach logs.
    if (env.NODE_ENV !== 'test') console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${err.name}: ${err.message}`);
    if (env.NODE_ENV === 'production') message = 'Something went wrong. Please try again.';
  }
  res.status(status).json({ error: { message, ...(details ? { details } : {}) } });
};
