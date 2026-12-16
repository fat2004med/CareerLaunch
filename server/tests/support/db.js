// Test database: tries mongodb-memory-server (real mongod) first; if the binary cannot be
// downloaded (offline / restricted network), falls back to the in-process memoryMongo server.
const mongoose = require('mongoose');
let handle;
async function startDb() {
  if (process.env.TEST_MONGODB_URI) { await mongoose.connect(process.env.TEST_MONGODB_URI); return 'external'; }
  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const srv = await Promise.race([MongoMemoryServer.create(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 60000))]);
    handle = { stop: () => srv.stop() }; await mongoose.connect(srv.getUri()); return 'mongodb-memory-server';
  } catch {
    const { startMemoryMongo } = require('./memoryMongo');
    const m = await startMemoryMongo(); handle = m; await mongoose.connect(m.uri); return 'memoryMongo (fallback)';
  }
}
async function stopDb() { await mongoose.connection.dropDatabase().catch(() => {}); await mongoose.disconnect(); if (handle) await handle.stop(); }
async function clearUsers() { const M = require('../../models'); await Promise.all(Object.values(M).map((m) => m.deleteMany({ }))); }
module.exports = { startDb, stopDb, clearUsers };
