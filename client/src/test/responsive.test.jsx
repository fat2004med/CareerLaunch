import { describe, it, expect } from 'vitest';
import fs from 'fs'; import path from 'path';
// Static responsive-layout guards (the visual check is done in a real browser — see docs/TESTING.md).
const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
describe('responsive layout guards', () => {
  it('prevents horizontal overflow on the page body', () => { expect(read('styles/index.css')).toMatch(/body \{ overflow-x: hidden; \}/); });
  it('wide tables scroll inside their card instead of the page', () => {
    for (const f of ['features/applications/Applications.jsx', 'features/admin/Admin.jsx', 'features/learning/Learning.jsx']) expect(read(f)).toMatch(/overflow-x-auto/);
  });
  it('sidebar collapses to a mobile drawer', () => { const s = read('layouts/AppLayout.jsx'); expect(s).toMatch(/lg:block/); expect(s).toMatch(/Open menu/); });
});
