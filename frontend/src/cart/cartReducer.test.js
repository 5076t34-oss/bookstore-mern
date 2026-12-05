import { describe, it, expect } from 'vitest';
import { cartReducer, cartCount, cartSubtotal, sanitizeCart, initialCart } from './cartReducer.js';

const dune = { _id: 'a1', title: 'Dune', author: 'Frank Herbert', price: 14.99, stock: 3 };
const hobbit = { _id: 'b2', title: 'The Hobbit', author: 'J.R.R. Tolkien', price: 12.99, stock: 10 };
const soldOut = { _id: 'c3', title: 'Sold Out', author: 'X', price: 5, stock: 0 };

const add = (state, book, qty) => cartReducer(state, { type: 'add', book, qty });

describe('cartReducer', () => {
  it('adds a new book', () => {
    const s = add(initialCart, dune, 1);
    expect(s.items).toHaveLength(1);
    expect(s.items[0]).toMatchObject({ _id: 'a1', qty: 1 });
  });

  it('increases quantity when the same book is added again', () => {
    const s = add(add(initialCart, dune, 1), dune, 1);
    expect(s.items).toHaveLength(1);
    expect(s.items[0].qty).toBe(2);
  });

  it('never exceeds the stock', () => {
    const s = add(add(initialCart, dune, 2), dune, 5);
    expect(s.items[0].qty).toBe(3);
  });

  it('ignores out-of-stock books', () => {
    expect(add(initialCart, soldOut, 1)).toBe(initialCart);
  });

  it('setQty clamps to stock and removes at zero', () => {
    let s = add(initialCart, dune, 1);
    s = cartReducer(s, { type: 'setQty', id: 'a1', qty: 99 });
    expect(s.items[0].qty).toBe(3);
    s = cartReducer(s, { type: 'setQty', id: 'a1', qty: 0 });
    expect(s.items).toHaveLength(0);
  });

  it('removes and clears', () => {
    let s = add(add(initialCart, dune, 1), hobbit, 1);
    s = cartReducer(s, { type: 'remove', id: 'a1' });
    expect(s.items.map((i) => i._id)).toEqual(['b2']);
    expect(cartReducer(s, { type: 'clear' })).toEqual(initialCart);
  });
});

describe('selectors', () => {
  it('counts items and computes subtotal without float errors', () => {
    const s = add(add(initialCart, dune, 3), hobbit, 2); // 3×14.99 + 2×12.99
    expect(cartCount(s)).toBe(5);
    expect(cartSubtotal(s)).toBe(70.95);
  });
});

describe('sanitizeCart', () => {
  it('returns an empty cart for garbage', () => {
    expect(sanitizeCart(null)).toEqual(initialCart);
    expect(sanitizeCart({ items: 'nope' })).toEqual(initialCart);
  });

  it('drops invalid items and keeps valid ones', () => {
    const valid = { ...dune, coverImage: '', qty: 2 };
    const s = sanitizeCart({ items: [valid, { _id: 'x', qty: -1 }, { ...valid, qty: 99 }] });
    expect(s.items).toEqual([valid]);
  });
});
