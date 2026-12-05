import { Link } from 'react-router-dom';
import { useCart } from '../cart/CartContext.jsx';
import BookCover from '../components/BookCover.jsx';
import QuantityInput from '../components/QuantityInput.jsx';
import { formatPrice } from '../utils/format.js';

export default function CartPage() {
  const { items, count, subtotal, setQty, remove, clear } = useCart();

  if (items.length === 0) {
    return (
      <section className="cart-empty">
        <h1>Your cart is empty</h1>
        <p className="muted">Find something good to read.</p>
        <Link to="/" className="btn-primary">Browse books</Link>
      </section>
    );
  }

  return (
    <section>
      <h1>Your cart</h1>
      <div className="cart-layout">
        <ul className="cart-items">
          {items.map((item) => (
            <li key={item._id} className="cart-item">
              <Link to={`/books/${item._id}`} className="cart-thumb" tabIndex={-1}>
                <BookCover book={item} />
              </Link>
              <div className="cart-item-info">
                <Link to={`/books/${item._id}`} className="cart-item-title">{item.title}</Link>
                <p className="muted">{item.author}</p>
                <p className="muted small">{formatPrice(item.price)} each</p>
              </div>
              <div className="cart-item-actions">
                <QuantityInput
                  value={item.qty}
                  max={item.stock}
                  onChange={(q) => setQty(item._id, q)}
                  label={`Quantity of ${item.title}`}
                />
                <button className="link-btn" onClick={() => remove(item._id)}>Remove</button>
              </div>
              <p className="cart-line-total">{formatPrice(Math.round(item.price * 100) * item.qty / 100)}</p>
            </li>
          ))}
        </ul>

        <aside className="cart-summary">
          <h2>Summary</h2>
          <div className="summary-row">
            <span>Items ({count})</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="summary-row muted">
            <span>Shipping</span>
            <span>Free</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          {/* Checkout needs user accounts (Step 4) and orders (Step 5) */}
          <button className="btn-primary btn-block" disabled title="Checkout arrives in Step 5">
            Checkout
          </button>
          <p className="muted small">Checkout is coming soon.</p>
          <button className="link-btn" onClick={clear}>Empty cart</button>
        </aside>
      </div>
    </section>
  );
}
