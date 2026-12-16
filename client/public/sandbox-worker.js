/* CareerLaunch coding sandbox (dedicated Web Worker).
 * Served with its own strict Content-Security-Policy (no network, no imports) by the server.
 * Runs learner JavaScript against test cases; the page terminates this worker after a time limit. */
'use strict';
function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  var ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every(function (k) { return Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]); });
}
function evaluate(code, functionName, tests, log) {
  log = log || function () {};
  var consoleShim = { log: function () { log(Array.prototype.map.call(arguments, function (x) { return typeof x === 'object' ? JSON.stringify(x) : String(x); }).join(' ')); } };
  if (!/^[A-Za-z_$][\w$]*$/.test(functionName)) return { error: 'Invalid function name', results: [], passed: 0, total: tests.length };
  var fn;
  try {
    fn = new Function('console', '"use strict";\n' + code + '\n;return typeof ' + functionName + " === 'function' ? " + functionName + ' : undefined;')(consoleShim);
  } catch (e) { return { error: 'Syntax/Runtime error: ' + e.message, results: [], passed: 0, total: tests.length }; }
  if (typeof fn !== 'function') return { error: 'Define a function named ' + functionName + '.', results: [], passed: 0, total: tests.length };
  var results = tests.map(function (t, i) {
    var base = { i: i, expected: JSON.stringify(t.expected), input: JSON.stringify(t.input).slice(1, -1), hidden: !!t.hidden };
    try {
      var out = fn.apply(null, JSON.parse(JSON.stringify(t.input)));
      return Object.assign(base, { pass: deepEqual(out, t.expected), output: out === undefined ? 'undefined' : JSON.stringify(out) });
    } catch (e) { return Object.assign(base, { pass: false, output: 'Error: ' + e.message }); }
  });
  return { results: results, passed: results.filter(function (r) { return r.pass; }).length, total: results.length };
}
if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof window === 'undefined') {
  ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel'].forEach(function (k) { try { self[k] = undefined; } catch (e) { /* ignore */ } });
  self.onmessage = function (e) {
    var logs = []; var d = e.data;
    var r = evaluate(d.code, d.functionName, d.tests, function (m) { if (logs.length < 50) logs.push(String(m).slice(0, 500)); });
    r.logs = logs; self.postMessage(r);
  };
}
if (typeof module !== 'undefined') module.exports = { deepEqual: deepEqual, evaluate: evaluate };
