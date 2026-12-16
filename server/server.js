const env = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');

(async () => {
  try {
    await connectDB(env.MONGODB_URI);
    console.log('MongoDB connected');
    createApp().listen(env.PORT, () => console.log(`CareerLaunch API running on http://localhost:${env.PORT}`));
  } catch (e) {
    console.error('Failed to start server:', e.message);
    console.error('Is MongoDB running? Check MONGODB_URI in server/.env');
    process.exit(1);
  }
})();
