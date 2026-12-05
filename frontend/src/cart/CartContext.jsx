import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { cartReducer, cartCount, cartSubtotal, initialCart, sanitizeCart } from './cartReducer.js';

const STORAGE_KEY = 'bookstore.cart.v1';
const CartContext = createContext(null);

function loadCart() {
  try {
    return sanitizeCart(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return initialCart; // corrupted JSON or storage disabled
  }
}

export function CartProvider({ children }) {
  // Lazy initial state: read localStorage once, on first render
  const [cart, dispatch] = useReducer(cartReducer, undefined, loadCart);

  // Save on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* storage full or disabled — cart still works for this visit */
    }
  }, [cart]);

  // Keep several open tabs in sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY) return;
      try {
        dispatch({ type: 'replace', cart: JSON.parse(e.newValue) });
      } catch {
        dispatch({ type: 'clear' });
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // useMemo: consumers only re-render when the cart actually changes
  const value = useMemo(
    () => ({
      items: cart.items,
      count: cartCount(cart),
      subtotal: cartSubtotal(cart),
      add: (book, qty = 1) => dispatch({ type: 'add', book, qty }),
      setQty: (id, qty) => dispatch({ type: 'setQty', id, qty }),
      remove: (id) => dispatch({ type: 'remove', id }),
      clear: () => dispatch({ type: 'clear' }),
      qtyOf: (id) => cart.items.find((i) => i._id === id)?.qty ?? 0,
    }),
    [cart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
