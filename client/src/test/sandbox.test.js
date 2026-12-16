import { describe, it, expect } from 'vitest';
import fs from 'fs'; import path from 'path';
// Load the exact worker file shipped to browsers and evaluate it as a CommonJS-style module.
const src = fs.readFileSync(path.join(__dirname, '../../public/sandbox-worker.js'), 'utf8');
const mod = { exports: {} }; new Function('module', src)(mod);
const { evaluate, deepEqual } = mod.exports;

describe('coding sandbox evaluator', () => {
  const tests = [{ input: [[2, 7, 11, 15], 9], expected: [0, 1] }, { input: [[3, 3], 6], expected: [0, 1], hidden: true }];
  it('passes a correct solution', () => {
    const r = evaluate('function twoSum(n,t){const m=new Map();for(let i=0;i<n.length;i++){if(m.has(t-n[i]))return[m.get(t-n[i]),i];m.set(n[i],i);}}', 'twoSum', tests);
    expect(r.passed).toBe(2); expect(r.results[1].hidden).toBe(true);
  });
  it('reports wrong answers, runtime errors and syntax errors', () => {
    expect(evaluate('function twoSum(){ return [1,0]; }', 'twoSum', tests).passed).toBe(0);
    expect(evaluate('function twoSum(){ throw new Error("boom") }', 'twoSum', tests).results[0].output).toMatch(/boom/);
    expect(evaluate('function twoSum( {', 'twoSum', tests).error).toMatch(/Syntax/);
    expect(evaluate('const x = 1;', 'twoSum', tests).error).toMatch(/Define a function/);
  });
  it('captures console output and rejects unsafe function names', () => {
    const logs = []; evaluate('function f(a){ console.log("got", a); return a; }', 'f', [{ input: [1], expected: 1 }], (m) => logs.push(m));
    expect(logs).toEqual(['got 1']);
    expect(evaluate('x', 'f;alert(1)', []).error).toMatch(/Invalid/);
  });
  it('deepEqual compares nested structures', () => {
    expect(deepEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true);
    expect(deepEqual([1, 2], [2, 1])).toBe(false); expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  });
});
