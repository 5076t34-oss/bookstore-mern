import mongoose from 'mongoose';
import Book from '../models/Book.js';
import Order, { ORDER_STATUSES, STATUS_TRANSITIONS } from '../models/Order.js';

const MAX_LINES = 50;
const MAX_QTY_PER_LINE = 100;

/** Put stock back for every line of an order (used on cancel and on failed checkout). */
async function restock(lines) {
  await Promise.all(lines.map((l) => Book.updateOne({ _id: l.book }, { $inc: { stock: l.qty } })));
}

/**
 * POST /api/orders  (logged in)
 * Body: { items: [{ bookId, qty }], shippingAddress: {...} }
 *
 * The client only says WHICH books and HOW MANY. Prices and stock always come from the database.
 */
export async function createOrder(req, res) {
  const { items, shippingAddress } = req.body ?? {};

  // 1. Validate the shape of the request
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Your cart is empty' });
  }
  if (items.length > MAX_LINES) {
    return res.status(400).json({ message: `An order can contain at most ${MAX_LINES} different books` });
  }
  const wanted = new Map(); // bookId -> qty (merges duplicate lines)
  for (const item of items) {
    const qty = Number(item?.qty);
    if (!mongoose.isValidObjectId(item?.bookId) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_LINE) {
      return res.status(400).json({ message: 'Invalid item in order' });
    }
    wanted.set(String(item.bookId), (wanted.get(String(item.bookId)) ?? 0) + qty);
  }

  // 2. Load the books and check they exist
  const books = await Book.find({ _id: { $in: [...wanted.keys()] } });
  const byId = new Map(books.map((b) => [b._id.toString(), b]));
  const problems = [];
  for (const [bookId, qty] of wanted) {
    const book = byId.get(bookId);
    if (!book) problems.push({ bookId, message: 'This book is no longer available', available: 0 });
    else if (book.stock < qty) problems.push({ bookId, title: book.title, message: `Only ${book.stock} left`, available: book.stock });
  }
  if (problems.length) {
    return res.status(409).json({ message: 'Some items are no longer available in that quantity', problems });
  }

  // 3. Reserve stock atomically. Each update only succeeds if enough stock is left
  //    *at that moment*, so two people can never buy the last copy at the same time.
  const reserved = [];
  for (const [bookId, qty] of wanted) {
    const result = await Book.updateOne({ _id: bookId, stock: { $gte: qty } }, { $inc: { stock: -qty } });
    if (result.modifiedCount === 0) {
      await restock(reserved); // undo what we already took
      const book = await Book.findById(bookId);
      return res.status(409).json({
        message: 'Some items are no longer available in that quantity',
        problems: [{ bookId, title: book?.title, message: `Only ${book?.stock ?? 0} left`, available: book?.stock ?? 0 }],
      });
    }
    reserved.push({ book: bookId, qty });
  }

  // 4. Create the order with prices from the database (total computed in cents)
  const lines = [...wanted].map(([bookId, qty]) => {
    const b = byId.get(bookId);
    return { book: b._id, title: b.title, author: b.author, price: b.price, qty };
  });
  const total = lines.reduce((cents, l) => cents + Math.round(l.price * 100) * l.qty, 0) / 100;

  try {
    const order = await Order.create({ user: req.user._id, items: lines, total, shippingAddress });
    res.status(201).json(order);
  } catch (err) {
    await restock(reserved); // e.g. invalid address → give the stock back
    throw err;
  }
}

/** GET /api/orders/mine  (logged in) — newest first */
export async function myOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort('-createdAt').limit(100);
  res.json(orders);
}

/** GET /api/orders/:id  (owner or admin) */
export async function getOrder(req, res) {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  // 404 (not 403) for other people's orders, so order ids can't be probed
  const isOwner = order?.user?._id?.equals(req.user._id); // user may be null if the account was deleted
  if (!order || (req.user.role !== 'admin' && !isOwner)) {
    return res.status(404).json({ message: 'Order not found' });
  }
  res.json(order);
}

/** PATCH /api/orders/:id/cancel  (owner, only while still processing) */
export async function cancelMyOrder(req, res) {
  // Conditional update: only flips to cancelled if it's theirs AND still processing
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: 'processing' },
    { status: 'cancelled' },
    { new: true },
  );
  if (!order) {
    const exists = await Order.exists({ _id: req.params.id, user: req.user._id });
    return exists
      ? res.status(409).json({ message: 'This order can no longer be cancelled' })
      : res.status(404).json({ message: 'Order not found' });
  }
  await restock(order.items);
  res.json(order);
}

/** GET /api/orders  (admin) — ?status=&page=&limit= */
export async function listOrders(req, res) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const filter = ORDER_STATUSES.includes(req.query.status) ? { status: req.query.status } : {};

  const [orders, total] = await Promise.all([
    Order.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate('user', 'name email'),
    Order.countDocuments(filter),
  ]);
  res.json({ data: orders, page, limit, total, totalPages: Math.ceil(total / limit) });
}

/** PATCH /api/orders/:id/status  (admin)  { status } */
export async function updateStatus(req, res) {
  const { status } = req.body ?? {};
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${ORDER_STATUSES.join(', ')}` });
  }
  const current = await Order.findById(req.params.id);
  if (!current) return res.status(404).json({ message: 'Order not found' });
  if (!STATUS_TRANSITIONS[current.status].includes(status)) {
    return res.status(409).json({ message: `Can't change a ${current.status} order to ${status}` });
  }

  // Only update if nobody changed the status in the meantime
  const order = await Order.findOneAndUpdate(
    { _id: current._id, status: current.status },
    { status },
    { new: true },
  ).populate('user', 'name email');
  if (!order) return res.status(409).json({ message: 'Order was changed by someone else, please refresh' });

  if (status === 'cancelled') await restock(order.items);
  res.json(order);
}
