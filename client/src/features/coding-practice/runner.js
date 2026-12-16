/**
 * Restricted JavaScript execution for coding challenges.
 * Code runs in /sandbox-worker.js — a dedicated Web Worker (separate thread, no DOM, no access to the
 * app's storage or token). The server sends that file with a strict CSP (connect-src 'none'), network
 * APIs are removed inside it, and the worker is terminated after a time limit.
 * Learner code is never executed on the server.
 */
export function runInSandbox({ code, functionName, tests, timeoutMs = 3000 }) {
  return new Promise((resolve) => {
    let w;
    try { w = new Worker('/sandbox-worker.js'); } catch (e) { resolve({ error: `Could not start sandbox: ${e.message}`, results: [], passed: 0, total: tests.length, logs: [] }); return; }
    const done = (r) => { clearTimeout(timer); w.terminate(); resolve(r); };
    const timer = setTimeout(() => done({ error: `Time limit exceeded (${timeoutMs / 1000}s). Check for infinite loops.`, results: [], passed: 0, total: tests.length, logs: [] }), timeoutMs);
    w.onmessage = (e) => done(e.data);
    w.onerror = (e) => { e.preventDefault(); done({ error: e.message || 'Sandbox error', results: [], passed: 0, total: tests.length, logs: [] }); };
    w.postMessage({ code: String(code).slice(0, 20000), functionName, tests });
  });
}
