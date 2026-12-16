// OPTIONAL, for quick demos only: starts the in-memory MongoDB-compatible test server on port 27018.
// Data is lost when it stops. Use real MongoDB Community Edition for normal use.
const { startMemoryMongo } = require('../tests/support/memoryMongo');
startMemoryMongo(Number(process.env.MEMORY_DB_PORT) || 27018).then((m) => console.log(`In-memory demo DB: ${m.uri.replace('careerlaunch_test', 'careerlaunch')}`));
