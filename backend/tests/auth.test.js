import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { useTestDB, createUser, bearer } from './helpers.js';

useTestDB();
beforeEach(() => User.deleteMany({}));

const alice = { name: 'Alice', email: 'Alice@Example.test', password: 'supersecret1' };

test('register creates a user, returns a token and never the password', async () => {
  const res = await request(app).post('/api/auth/register').send(alice);
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'alice@example.test'); // stored lowercase
  assert.equal(res.body.user.role, 'user');
  assert.equal(res.body.user.password, undefined);

  const stored = await User.findOne({ email: 'alice@example.test' }).select('+password');
  assert.notEqual(stored.password, alice.password); // hashed, not plain text
});

test('register cannot be used to create an admin', async () => {
  const res = await request(app).post('/api/auth/register').send({ ...alice, role: 'admin' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'user');
});

test('register rejects duplicate email, short password and bad email', async () => {
  await request(app).post('/api/auth/register').send(alice);
  const dup = await request(app).post('/api/auth/register').send({ ...alice, email: 'alice@example.test' });
  assert.equal(dup.status, 409);

  const bad = await request(app).post('/api/auth/register').send({ name: 'B', email: 'nope', password: '123' });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.errors.email);
  assert.ok(bad.body.errors.password);
});

test('login works with the right password and gives one generic error otherwise', async () => {
  await request(app).post('/api/auth/register').send(alice);

  const ok = await request(app).post('/api/auth/login').send({ email: 'ALICE@example.test', password: alice.password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  const wrongPw = await request(app).post('/api/auth/login').send({ email: alice.email, password: 'wrong-password' });
  const noUser = await request(app).post('/api/auth/login').send({ email: 'ghost@example.test', password: 'whatever1' });
  assert.equal(wrongPw.status, 401);
  assert.equal(noUser.status, 401);
  assert.equal(wrongPw.body.message, noUser.body.message);
});

test('GET /api/auth/me requires a valid token', async () => {
  assert.equal((await request(app).get('/api/auth/me')).status, 401);
  assert.equal((await request(app).get('/api/auth/me').set(bearer('garbage'))).status, 401);

  const { user, token } = await createUser();
  const res = await request(app).get('/api/auth/me').set(bearer(token));
  assert.equal(res.status, 200);
  assert.equal(res.body._id, user._id.toString());
});

test('token of a deleted user is rejected', async () => {
  const { user, token } = await createUser();
  await User.findByIdAndDelete(user._id);
  assert.equal((await request(app).get('/api/auth/me').set(bearer(token))).status, 401);
});
