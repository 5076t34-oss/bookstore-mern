import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatDate, formatPrice, orderNumber } from '../utils/format.js';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api
      .myOrders(controller.signal)
      .then(setOrders)
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => controller.abort();
  }, []);

  if (error) return <p className="alert">{error}</p>;
  if (!orders) return <p className="muted">Loading…</p>;

  if (orders.length === 0) {
    return (
      <section className="cart-empty">
        <h1>No orders yet</h1>
        <Link to="/" className="btn-primary">Browse books</Link>
      </section>
    );
  }

  return (
    <section>
      <h1>My orders</h1>
      <ul className="order-list">
        {orders.map((o) => {
          const count = o.items.reduce((n, i) => n + i.qty, 0);
          return (
            <li key={o._id}>
              <Link to={`/orders/${o._id}`} className="order-row">
                <div>
                  <strong>Order {orderNumber(o._id)}</strong>
                  <p className="muted small">{formatDate(o.createdAt)} · {count} {count === 1 ? 'book' : 'books'}</p>
                </div>
                <StatusBadge status={o.status} />
                <span className="price">{formatPrice(o.total)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
