const { defineConfig } = require('vitest/config');
module.exports = defineConfig({ test: { environment: 'node', include: ['tests/**/*.test.js'], testTimeout: 30000, hookTimeout: 120000, fileParallelism: false, env: { NODE_ENV: 'test', MONGOMS_DISABLE_POSTINSTALL: '1' } } });
