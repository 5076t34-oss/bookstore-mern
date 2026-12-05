// Pure cart logic: no React, no localStorage — easy to unit test.
// State shape: { items: [{ _id, title, author, price, stock, coverImage, qty }] }

export const initialCart = { items: [] };

const clamp = (qty, stock) => Math.max(0, Math.min(Math.floor(qty), stock));

// Keep only the fields the cart needs (a snapshot of the book when it was added)
const toItem = (book, qty) => ({
  _id: book._id,
  title: book.title,
  author: book.author,
  price: book.price,
  stock: book.stock,
  coverImage: book.coverImage ?? '',
  qty,
});

export function cartReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const { book, qty = 1 } = action;
      const existing = state.items.find((i) => i._id === book._id);
      const newQty = clamp((existing?.qty ?? 0) + qty, book.stock);
      if (newQty === 0) return state; // out of stock: nothing to add
      if (existing) {
        return {
          items: state.items.map((i) => (i._id === book._id ? { ...i, stock: book.stock, qty: newQty } : i)),
        };
      }
      return { items: [...state.items, toItem(book, newQty)] };
    }

    case 'setQty': {
      const item = state.items.find((i) => i._id === action.id);
      if (!item) return state;
      const qty = clamp(action.qty, item.stock);
      if (qty === 0) return { items: state.items.filter((i) => i._id !== action.id) };
      return { items: state.items.map((i) => (i._id === action.id ? { ...i, qty } : i)) };
    }

    case 'remove':
      return { items: state.items.filter((i) => i._id !== action.id) };

    case 'clear':
      return initialCart;

    case 'replace': // e.g. cart changed in another browser tab
      return sanitizeCart(action.cart);

    default:
      throw new Error(`Unknown cart action: ${action.type}`);
  }
}

/** Number of books in the cart (sum of quantities) */
export const cartCount = (state) => state.items.reduce((n, i) => n + i.qty, 0);

/** Subtotal, computed in cents to avoid floating-point errors like 0.1 + 0.2 */
export const cartSubtotal = (state) =>
  state.items.reduce((cents, i) => cents + Math.round(i.price * 100) * i.qty, 0) / 100;

/** Make sure data loaded from localStorage is a valid cart (it could be old or tampered with) */
export function sanitizeCart(raw) {
  if (!raw || !Array.isArray(raw.items)) return initialCart;
  const items = raw.items.filter(
    (i) =>
      i && typeof i._id === 'string' && typeof i.title === 'string' &&
      Number.isFinite(i.price) && i.price >= 0 &&
      Number.isInteger(i.stock) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= i.stock,
  );
  return { items };
}
