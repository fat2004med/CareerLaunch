import { describe, it, expect, beforeAll, afterAll } from 'vitest';
const { startDb, stopDb } = require('../support/db');
const { app, request, newUser, api } = require('./helpers');

beforeAll(async () => { const mode = await startDb(); console.log('Test DB:', mode); });
afterAll(stopDb);

describe('Authentication', () => {
  it('registers a user, hashes the password and never returns it', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Hina', email: 'hina@test.com', password: 'Secret123' });
    expect(res.status).toBe(201); expect(res.body.token).toBeTruthy(); expect(res.body.user.password).toBeUndefined();
    const { User } = require('../../models'); const u = await User.findOne({ email: 'hina@test.com' }).select('+password');
    expect(u.password).not.toBe('Secret123'); expect(u.password.startsWith('$2')).toBe(true);
  });
  it('rejects duplicate emails and weak passwords', async () => {
    expect((await request(app).post('/api/auth/register').send({ name: 'Hina', email: 'hina@test.com', password: 'Secret123' })).status).toBe(409);
    const weak = await request(app).post('/api/auth/register').send({ name: 'X Y', email: 'x@test.com', password: 'short' });
    expect(weak.status).toBe(400); expect(weak.body.error.details.length).toBeGreaterThan(0);
  });
  it('logs in with valid credentials and rejects invalid ones', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'hina@test.com', password: 'Secret123' });
    expect(ok.status).toBe(200); expect(ok.body.token).toBeTruthy();
    const bad = await request(app).post('/api/auth/login').send({ email: 'hina@test.com', password: 'Wrong1234' });
    expect(bad.status).toBe(401); expect(bad.body.error.message).toMatch(/Invalid email or password/);
    expect((await request(app).post('/api/auth/login').send({ email: 'nobody@test.com', password: 'Secret123' })).status).toBe(401);
  });
  it('protects routes: no token, bad token', async () => {
    expect((await request(app).get('/api/dashboard')).status).toBe(401);
    expect((await request(app).get('/api/dashboard').set('Authorization', 'Bearer not.a.token')).status).toBe(401);
  });
  it('logout invalidates the token server-side', async () => {
    const { token } = await newUser();
    expect((await api(token).get('/api/auth/me')).status).toBe(200);
    expect((await api(token).post('/api/auth/logout')).status).toBe(200);
    expect((await api(token).get('/api/auth/me')).status).toBe(401);
  });
  it('normal users cannot access admin operations (authorization)', async () => {
    const { token } = await newUser();
    expect((await api(token).get('/api/admin/users')).status).toBe(403);
    expect((await api(token).post('/api/admin/content/questions', { question: 'x', category: 'y' })).status).toBe(403);
  });
  it('supports forgot/reset password and password change', async () => {
    const f = await request(app).post('/api/auth/forgot-password').send({ email: 'hina@test.com' });
    expect(f.status).toBe(200); const token = new URL(f.body.devResetUrl).searchParams.get('token');
    expect((await request(app).post('/api/auth/reset-password').send({ token, password: 'NewPass456' })).status).toBe(200);
    expect((await request(app).post('/api/auth/reset-password').send({ token, password: 'NewPass456' })).status).toBe(400);
    const login = await request(app).post('/api/auth/login').send({ email: 'hina@test.com', password: 'NewPass456' }); expect(login.status).toBe(200);
    const ch = await api(login.body.token).post('/api/auth/change-password', { currentPassword: 'NewPass456', newPassword: 'Another789' });
    expect(ch.status).toBe(200);
    expect((await request(app).post('/api/auth/forgot-password').send({ email: 'ghost@test.com' })).body.devResetUrl).toBeUndefined();
  });
});
