import Book, { GENRES } from '../models/Book.js';

/** GET /api/books/genres — lets the frontend build its filter from one source of truth */
export function listGenres(req, res) {
  res.json(GENRES);
}

// Only these fields may be set by a client (prevents overwriting _id, timestamps, etc.)
const ALLOWED_FIELDS = ['title', 'author', 'description', 'genre', 'price', 'stock', 'publishedYear', 'coverImage'];
const pick = (body) =>
  Object.fromEntries(Object.entries(body ?? {}).filter(([k]) => ALLOWED_FIELDS.includes(k)));

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/books
 * Query: search, genre, minPrice, maxPrice, sort, page, limit
 */
export async function listBooks(req, res) {
  const { search, genre, minPrice, maxPrice, sort = '-createdAt' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(String(search)), 'i');
    filter.$or = [{ title: rx }, { author: rx }];
  }
  if (genre) filter.genre = String(genre);
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const SORTS = { price: 'price', '-price': '-price', title: 'title', '-createdAt': '-createdAt' };
  const [books, total] = await Promise.all([
    Book.find(filter).sort(SORTS[sort] ?? '-createdAt').skip((page - 1) * limit).limit(limit),
    Book.countDocuments(filter),
  ]);

  res.json({ data: books, page, limit, total, totalPages: Math.ceil(total / limit) });
}

/** GET /api/books/:id */
export async function getBook(req, res) {
  const book = await Book.findById(req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json(book);
}

/** POST /api/books */
export async function createBook(req, res) {
  const book = await Book.create(pick(req.body));
  res.status(201).json(book);
}

/** PUT /api/books/:id */
export async function updateBook(req, res) {
  const book = await Book.findByIdAndUpdate(req.params.id, pick(req.body), {
    new: true, // return the updated document
    runValidators: true, // apply schema rules on update too
  });
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json(book);
}

/** DELETE /api/books/:id */
export async function deleteBook(req, res) {
  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.status(204).end();
}
