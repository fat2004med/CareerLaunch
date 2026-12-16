const request = require('supertest');
const { createApp } = require('../../app');
const app = createApp();
let n = 0;
async function newUser(overrides = {}) {
  n += 1; const body = { name: `User ${n}`, email: `user${n}_${Date.now()}@test.com`, password: 'Passw0rd!x', ...overrides };
  const res = await request(app).post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.body.token, user: res.body.user, creds: body };
}
const api = (token) => ({
  get: (u) => request(app).get(u).set('Authorization', `Bearer ${token}`),
  post: (u, b) => request(app).post(u).set('Authorization', `Bearer ${token}`).send(b),
  put: (u, b) => request(app).put(u).set('Authorization', `Bearer ${token}`).send(b),
  patch: (u, b) => request(app).patch(u).set('Authorization', `Bearer ${token}`).send(b),
  del: (u) => request(app).delete(u).set('Authorization', `Bearer ${token}`),
});
async function makeAdmin(user) { const { User } = require('../../models'); await User.updateOne({ _id: user._id }, { $set: { role: 'admin' } }); }
module.exports = { app, request, newUser, api, makeAdmin };
