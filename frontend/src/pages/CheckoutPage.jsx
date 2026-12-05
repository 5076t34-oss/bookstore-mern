import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useCart } from '../cart/CartContext.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { formatPrice } from '../utils/format.js';

const FIELDS = [
  ['fullName', 'Full name', 'name'],
  ['address', 'Street address', 'street-address'],
  ['city', 'City', 'address-level2'],
  ['postalCode', 'Postal code', 'postal-code'],
  ['country', 'Country', 'country-name'],
];

export default function CheckoutPage() {
  const cart = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [address, setAddress] = useState({ fullName: user?.name ?? '', address: '', city: '', postalCode: '', country: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [stockNotes, setStockNotes] = useState([]);

  if (cart.items.length === 0 && !submitting) return <Navigate to="/cart" replace />;

  const update = (e) => setAddress({ ...address, [e.target.name]: e.target.value });

  async function placeOrder(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    setStockNotes([]);
    try {
      const order = await api.createOrder(
        cart.items.map((i) => ({ bookId: i._id, qty: i.qty })),
        address,
      );
      cart.clear();
      navigate(`/orders/${order._id}`, { replace: true, state: { justPlaced: true } });
    } catch (err) {
      setSubmitting(false);
      if (err.status === 409 && err.problems) {
        // Stock changed since the book was added: fix the cart and tell the user what changed
        for (const p of err.problems) cart.setQty(p.bookId, p.available);
        setStockNotes(err.problems.map((p) => {
          const title = p.title ?? cart.items.find((i) => i._id === p.bookId)?.title ?? 'A book';
          return p.available === 0 ? `${title} is sold out and was removed.` : `${title}: only ${p.available} left, quantity updated.`;
        }));
        setError('Your cart was updated. Please review it and place the order again.');
      } else {
        // Server reports address errors as "shippingAddress.city" etc.
        const fe = {};
        for (const [k, v] of Object.entries(err.fields ?? {})) fe[k.replace('shippingAddress.', '')] = v;
        setFieldErrors(fe);
        setError(Object.keys(fe).length ? 'Please fix the highlighted fields.' : err.message);
      }
    }
  }

  return (
    <section>
      <h1>Checkout</h1>
      <div className="cart-layout">
        <form onSubmit={placeOrder} className="book-form checkout-form" noValidate>
          <h2>Shipping address</h2>
          {FIELDS.map(([name, label, autoComplete]) => (
            <label key={name}>
              {label}
              <input name={name} value={address[name]} onChange={update} autoComplete={autoComplete} required />
              {fieldErrors[name] && <span className="field-error">{fieldErrors[name]}</span>}
            </label>
          ))}
          <p className="muted small">
            This is a portfolio project: no payment is taken. Orders are &quot;pay on delivery&quot;.
          </p>
          {stockNotes.length > 0 && (
            <ul className="alert stock-notes">{stockNotes.map((n) => <li key={n}>{n}</li>)}</ul>
          )}
          {error && <p className="alert" role="alert">{error}</p>}
          <button className="btn-primary" disabled={submitting || cart.items.length === 0}>
            {submitting ? 'Placing order…' : `Place order · ${formatPrice(cart.subtotal)}`}
          </button>
        </form>

        <aside className="cart-summary">
          <h2>Your order</h2>
          {cart.items.map((i) => (
            <div key={i._id} className="summary-row">
              <span>{i.qty} × {i.title}</span>
              <span>{formatPrice(Math.round(i.price * 100) * i.qty / 100)}</span>
            </div>
          ))}
          <div className="summary-row muted"><span>Shipping</span><span>Free</span></div>
          <div className="summary-row summary-total"><span>Total</span><span>{formatPrice(cart.subtotal)}</span></div>
          <Link to="/cart" className="small">← Edit cart</Link>
        </aside>
      </div>
    </section>
  );
}
