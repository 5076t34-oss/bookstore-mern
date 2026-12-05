import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import Book from '../src/models/Book.js';
import Order from '../src/models/Order.js';
import { useTestDB, createUser, bearer } from './helpers.js';

useTestDB();

let admin, alice, bob; // auth headers
before(async () => {
  admin = bearer((await createUser('admin')).token);
  alice = bearer((await createUser('user')).token);
  bob = bearer((await createUser('user')).token);
});

let dune, hobbit;
beforeEach(async () => {
  await Promise.all([Book.deleteMany({}), Order.deleteMany({})]);
  [dune, hobbit] = await Book.insertMany([
    { title: 'Dune', author: 'Frank Herbert', price: 14.99, stock: 3 },
    { title: 'The Hobbit', author: 'J.R.R. Tolkien', price: 12.99, stock: 10 },
  ]);
});

const address = { fullName: 'Alice Doe', address: '1 Main St', city: 'Springfield', postalCode: '12345', country: 'USA' };
const placeOrder = (headers, items, shippingAddress = address) =>
  request(app).post('/api/orders').set(headers).send({ items, shippingAddress });
const stockOf = async (book) => (await Book.findById(book._id)).stock;

test('placing an order requires login', async () => {
  const res = await request(app).post('/api/orders').send({ items: [{ bookId: dune._id, qty: 1 }], shippingAddress: address });
  assert.equal(res.status, 401);
});

test('creates an order with server prices, correct total, and reduces stock', async () => {
  const res = await placeOrder(alice, [
    { bookId: dune._id, qty: 2, price: 0.01 }, // a price sent by the client must be ignored
    { bookId: hobbit._id, qty: 1 },
  ]);
  assert.equal(res.status, 201);
  assert.equal(res.body.total, 42.97); // 2×14.99 + 12.99
  assert.equal(res.body.items[0].price, 14.99);
  assert.equal(res.body.status, 'processing');
  assert.equal(await stockOf(dune), 1);
  assert.equal(await stockOf(hobbit), 9);
});

test('rejects ordering more than is in stock and changes nothing', async () => {
  const res = await placeOrder(alice, [{ bookId: hobbit._id, qty: 1 }, { bookId: dune._id, qty: 4 }]);
  assert.equal(res.status, 409);
  assert.equal(res.body.problems[0].available, 3);
  assert.equal(await stockOf(dune), 3);
  assert.equal(await stockOf(hobbit), 10);
  assert.equal(await Order.countDocuments(), 0);
});

test('two simultaneous orders for the last copies: only one succeeds', async () => {
  const [a, b] = await Promise.all([
    placeOrder(alice, [{ bookId: dune._id, qty: 3 }]),
    placeOrder(bob, [{ bookId: dune._id, qty: 3 }]),
  ]);
  assert.deepEqual([a.status, b.status].sort(), [201, 409]);
  assert.equal(await stockOf(dune), 0); // never negative
});

test('invalid address is rejected and stock is given back', async () => {
  const res = await placeOrder(alice, [{ bookId: dune._id, qty: 1 }], { fullName: 'A' });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors['shippingAddress.city']);
  assert.equal(await stockOf(dune), 3);
});

test('rejects empty carts and bad quantities', async () => {
  assert.equal((await placeOrder(alice, [])).status, 400);
  assert.equal((await placeOrder(alice, [{ bookId: dune._id, qty: 0 }])).status, 400);
  assert.equal((await placeOrder(alice, [{ bookId: dune._id, qty: 1.5 }])).status, 400);
  assert.equal((await placeOrder(alice, [{ bookId: 'nope', qty: 1 }])).status, 400);
});

test('users see only their own orders', async () => {
  const { body: order } = await placeOrder(alice, [{ bookId: dune._id, qty: 1 }]);

  const mine = await request(app).get('/api/orders/mine').set(alice);
  assert.equal(mine.body.length, 1);
  assert.equal((await request(app).get('/api/orders/mine').set(bob)).body.length, 0);

  assert.equal((await request(app).get(`/api/orders/${order._id}`).set(alice)).status, 200);
  assert.equal((await request(app).get(`/api/orders/${order._id}`).set(bob)).status, 404);
  assert.equal((await request(app).get(`/api/orders/${order._id}`).set(admin)).status, 200);
});

test('owner can cancel while processing; stock comes back; can not cancel twice', async () => {
  const { body: order } = await placeOrder(alice, [{ bookId: dune._id, qty: 2 }]);
  assert.equal(await stockOf(dune), 1);

  assert.equal((await request(app).patch(`/api/orders/${order._id}/cancel`).set(bob)).status, 404);

  const res = await request(app).patch(`/api/orders/${order._id}/cancel`).set(alice);
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'cancelled');
  assert.equal(await stockOf(dune), 3);

  assert.equal((await request(app).patch(`/api/orders/${order._id}/cancel`).set(alice)).status, 409);
  assert.equal(await stockOf(dune), 3); // not restocked twice
});

test('admin lists all orders and moves status forward only', async () => {
  const { body: order } = await placeOrder(alice, [{ bookId: dune._id, qty: 1 }]);
  await placeOrder(bob, [{ bookId: hobbit._id, qty: 1 }]);

  assert.equal((await request(app).get('/api/orders').set(alice)).status, 403);
  const all = await request(app).get('/api/orders').set(admin);
  assert.equal(all.body.total, 2);
  assert.ok(all.body.data[0].user.email); // populated customer

  const setStatus = (status) => request(app).patch(`/api/orders/${order._id}/status`).set(admin).send({ status });
  assert.equal((await setStatus('shipped')).status, 200);
  assert.equal((await setStatus('processing')).status, 409); // can't go backwards
  assert.equal((await setStatus('delivered')).status, 200);
  assert.equal((await setStatus('cancelled')).status, 409); // delivered is final
  assert.equal((await setStatus('lost')).status, 400);

  // customer can't cancel once shipped/delivered
  assert.equal((await request(app).patch(`/api/orders/${order._id}/cancel`).set(alice)).status, 409);
});

test('admin cancelling an order restocks it', async () => {
  const { body: order } = await placeOrder(alice, [{ bookId: hobbit._id, qty: 4 }]);
  assert.equal(await stockOf(hobbit), 6);
  await request(app).patch(`/api/orders/${order._id}/status`).set(admin).send({ status: 'cancelled' });
  assert.equal(await stockOf(hobbit), 10);
});
