require('dotenv').config();
const isTest = process.env.NODE_ENV === 'test';
const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/careerlaunch',
  JWT_SECRET: process.env.JWT_SECRET || (isTest ? 'test-secret-only-for-automated-tests-123456' : ''),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MAX_UPLOAD_MB: parseInt(process.env.MAX_UPLOAD_MB, 10) || 5,
};
if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) {
  // eslint-disable-next-line no-console
  console.error('FATAL: JWT_SECRET must be set in server/.env and be at least 32 characters long.');
  if (!isTest) process.exit(1);
}
module.exports = env;
