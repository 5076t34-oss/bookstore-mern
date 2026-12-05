import { before, after } from 'node:test';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { signToken } from '../src/utils/token.js';

/** Start an in-memory MongoDB before the tests in a file, stop it after. */
export function useTestDB() {
  before(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret';
    console.log = () => {}; // keep test output clean
    console.warn = () => {};
    await connectDB(''); // '' forces the in-memory database
    await mongoose.connection.syncIndexes(); // make sure the unique email index exists
  });
  after(disconnectDB);
}

let counter = 0;
/** Create a user directly in the DB and return { user, token }. */
export async function createUser(role = 'user') {
  counter += 1;
  const user = await User.create({
    name: `${role} ${counter}`,
    email: `${role}${counter}@example.test`,
    password: 'password123',
    role,
  });
  return { user, token: signToken(user) };
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });
