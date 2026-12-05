import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatDate, formatPrice, orderNumber } from '../utils/format.js';

const STEPS = ['processing', 'shipped', 'delivered'];

export default function OrderDetailsPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const justPlaced = useLocation().state?.justPlaced;
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .getOrder(id, controller.signal)
      .then(setOrder)
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => controller.abort();
  }, [id]);

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return;
    setBusy(true);
    try {
      setOrder({ ...(await api.cancelOrder(id)), user: order.user });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (error && !order) {
    return (
      <section>
        <p className="alert">{error}</p>
        <Link to="/orders">← My orders</Link>
      </section>
    );
  }
  if (!order) return <p className="muted">Loading…</p>;

  const isOwner = order.user?._id === user?._id;
  const stepIndex = STEPS.indexOf(order.status);
  const a = order.shippingAddress;

  return (
    <section className="order-details">
      <Link to={isAdmin && !isOwner ? '/admin/orders' : '/orders'} className="back-link">
        ← {isAdmin && !isOwner ? 'All orders' : 'My orders'}
      </Link>

      {justPlaced && (
        <div className="success-banner" role="status">
          <strong>Thank you! Your order has been placed.</strong>
          <span>We&apos;ll let you know when it ships.</span>
        </div>
      )}

      <div className="admin-header">
        <h1>Order {orderNumber(order._id)}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="muted">
        Placed {formatDate(order.createdAt)}
        {isAdmin && order.user && ` by ${order.user.name} (${order.user.email})`}
      </p>

      {order.status !== 'cancelled' && (
        <ol className="progress" aria-label="Order progress">
          {STEPS.map((s, i) => (
            <li key={s} className={i <= stepIndex ? 'done' : ''}>{s}</li>
          ))}
        </ol>
      )}

      <div className="cart-layout">
        <div>
          <table className="admin-table">
            <thead>
              <tr><th>Book</th><th className="num">Price</th><th className="num">Qty</th><th className="num">Subtotal</th></tr>
            </thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.book}>
                  <td><Link to={`/books/${i.book}`}>{i.title}</Link><div className="muted small">{i.author}</div></td>
                  <td className="num">{formatPrice(i.price)}</td>
                  <td className="num">{i.qty}</td>
                  <td className="num">{formatPrice(Math.round(i.price * 100) * i.qty / 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="cart-summary">
          <h2>Summary</h2>
          <div className="summary-row muted"><span>Shipping</span><span>Free</span></div>
          <div className="summary-row summary-total"><span>Total</span><span>{formatPrice(order.total)}</span></div>
          <h2 className="mt">Ship to</h2>
          <address className="muted">
            {a.fullName}<br />{a.address}<br />{a.postalCode} {a.city}<br />{a.country}
          </address>
          {isOwner && order.status === 'processing' && (
            <button className="link-btn mt" onClick={cancel} disabled={busy}>Cancel order</button>
          )}
          {error && <p className="alert">{error}</p>}
        </aside>
      </div>
    </section>
  );
}
