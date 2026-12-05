import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import Book from './models/Book.js';
import User from './models/User.js';

export const sampleBooks = [
  { title: 'The Pragmatic Programmer', author: 'David Thomas & Andrew Hunt', genre: 'Technology', price: 39.99, stock: 12, publishedYear: 2019, description: 'Classic advice on the craft of software development.' },
  { title: 'Clean Code', author: 'Robert C. Martin', genre: 'Technology', price: 34.5, stock: 8, publishedYear: 2008, description: 'A handbook of agile software craftsmanship.' },
  { title: 'Sapiens', author: 'Yuval Noah Harari', genre: 'History', price: 18.99, stock: 20, publishedYear: 2011, description: 'A brief history of humankind.' },
  { title: 'Atomic Habits', author: 'James Clear', genre: 'Self-Help', price: 16.0, stock: 25, publishedYear: 2018, description: 'Tiny changes, remarkable results.' },
  { title: 'The Hobbit', author: 'J.R.R. Tolkien', genre: 'Fantasy', price: 12.99, stock: 15, publishedYear: 1937, description: 'Bilbo Baggins goes on an unexpected journey.' },
  { title: 'Dune', author: 'Frank Herbert', genre: 'Fiction', price: 14.99, stock: 10, publishedYear: 1965, description: 'Politics, religion and ecology on the desert planet Arrakis.' },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', genre: 'Science', price: 15.5, stock: 6, publishedYear: 1988, description: 'From the Big Bang to black holes.' },
  { title: 'The Hound of the Baskervilles', author: 'Arthur Conan Doyle', genre: 'Mystery', price: 9.99, stock: 9, publishedYear: 1902, description: 'Sherlock Holmes investigates a legendary hound.' },
];

/**
 * Create the admin account from ADMIN_EMAIL / ADMIN_PASSWORD in .env, if both are set
 * and the account doesn't exist yet. Credentials never live in the code.
 */
export async function ensureAdmin() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) return;
  if (await User.exists({ email: email.toLowerCase() })) return;
  await User.create({ name: 'Admin', email, password, role: 'admin' });
  console.log(`✔  Created admin account ${email}`);
}

export async function seedIfEmpty() {
  if ((await Book.estimatedDocumentCount()) === 0) {
    await Book.insertMany(sampleBooks);
    console.log(`✔  Seeded ${sampleBooks.length} sample books`);
  }
  await ensureAdmin();
}

// `npm run seed` — wipe and re-seed a real database (needs MONGO_URI)
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { connectDB, disconnectDB } = await import('./config/db.js');
  await connectDB();
  await Book.deleteMany({});
  await Book.insertMany(sampleBooks);
  console.log(`✔  Database reset with ${sampleBooks.length} books`);
  await ensureAdmin();
  await disconnectDB();
}
