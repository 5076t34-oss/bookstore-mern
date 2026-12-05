import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import Book from '../src/models/Book.js';
import { useTestDB, createUser, bearer } from './helpers.js';

useTestDB();

let admin; // headers with an admin token
let user; // headers with a normal user token
before(async () => {
  admin = bearer((await createUser('admin')).token);
  user = bearer((await createUser('user')).token);
});
beforeEach(() => Book.deleteMany({}));

const valid = { title: 'Dune', author: 'Frank Herbert', price: 14.99, genre: 'Fiction' };

test('GET /api/health returns ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('GET /api/books/genres returns the genre list', async () => {
  const res = await request(app).get('/api/books/genres');
  assert.equal(res.status, 200);
  assert.ok(res.body.includes('Fiction'));
});

test('POST /api/books: admin can create a book', async () => {
  const res = await request(app).post('/api/books').set(admin).send(valid);
  assert.equal(res.status, 201);
  assert.equal(res.body.title, 'Dune');
  assert.ok(res.body._id);
});

test('writes need a login (401) and the admin role (403)', async () => {
  const { _id } = await Book.create(valid);

  assert.equal((await request(app).post('/api/books').send(valid)).status, 401);
  assert.equal((await request(app).post('/api/books').set(user).send(valid)).status, 403);
  assert.equal((await request(app).put(`/api/books/${_id}`).set(user).send({ price: 1 })).status, 403);
  assert.equal((await request(app).delete(`/api/books/${_id}`).set(user)).status, 403);

  assert.equal(await Book.countDocuments(), 1); // nothing changed
});

test('POST /api/books rejects missing fields and negative price', async () => {
  const res = await request(app).post('/api/books').set(admin).send({ title: 'X', price: -1 });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.author);
  assert.ok(res.body.errors.price);
});

test('GET /api/books supports search, genre filter and pagination', async () => {
  await Book.insertMany([
    valid,
    { title: 'Clean Code', author: 'Robert Martin', price: 30, genre: 'Technology' },
    { title: 'Refactoring', author: 'Martin Fowler', price: 40, genre: 'Technology' },
  ]);

  let res = await request(app).get('/api/books?search=martin');
  assert.equal(res.body.total, 2);

  res = await request(app).get('/api/books?genre=Fiction');
  assert.equal(res.body.total, 1);

  res = await request(app).get('/api/books?limit=2&page=2');
  assert.equal(res.body.data.length, 1);
  assert.equal(res.body.totalPages, 2);
});

test('GET/PUT/DELETE /api/books/:id', async () => {
  const { _id } = await Book.create(valid);

  let res = await request(app).get(`/api/books/${_id}`);
  assert.equal(res.status, 200);

  res = await request(app).put(`/api/books/${_id}`).set(admin).send({ price: 9.5 });
  assert.equal(res.body.price, 9.5);

  res = await request(app).delete(`/api/books/${_id}`).set(admin);
  assert.equal(res.status, 204);

  res = await request(app).get(`/api/books/${_id}`);
  assert.equal(res.status, 404);
});

test('invalid id returns 400, unknown route returns 404', async () => {
  assert.equal((await request(app).get('/api/books/not-an-id')).status, 400);
  assert.equal((await request(app).get('/api/nope')).status, 404);
});
