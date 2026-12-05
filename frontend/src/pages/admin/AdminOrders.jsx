import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate, formatPrice, orderNumber } from '../../utils/format.js';

// Mirrors the server's allowed transitions (the server still enforces them)
const NEXT = { processing: ['shipped', 'cancelled'], shipped: ['delivered', 'cancelled'], delivered: [], cancelled: [] };

export default function AdminOrders() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api
      .allOrders({ status, page, limit: 20 }, controller.signal)
      .then((data) => { setResult(data); setError(''); })
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => controller.abort();
  }, [status, page]);

  async function changeStatus(order, next) {
    if (next === 'cancelled' && !window.confirm(`Cancel order ${orderNumber(order._id)}? Stock will be returned.`)) return;
    try {
      const updated = await api.setOrderStatus(order._id, next);
      setResult((r) => ({ ...r, data: r.data.map((o) => (o._id === updated._id ? updated : o)) }));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="admin-header">
        <h1>Orders</h1>
        <Link to="/admin/books">Manage books →</Link>
      </div>

      <div className="filters">
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {Object.keys(NEXT).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {error && <p className="alert" role="alert">{error}</p>}

      {result && (
        <>
          <table className="admin-table">
            <thead>
              <tr><th>Order</th><th>Date</th><th>Customer</th><th className="num">Total</th><th>Status</th><th>Update</th></tr>
            </thead>
            <tbody>
              {result.data.map((o) => (
                <tr key={o._id}>
                  <td><Link to={`/orders/${o._id}`}>{orderNumber(o._id)}</Link></td>
                  <td className="small">{formatDate(o.createdAt)}</td>
                  <td>{o.user ? <>{o.user.name}<div className="muted small">{o.user.email}</div></> : <span className="muted">deleted user</span>}</td>
                  <td className="num">{formatPrice(o.total)}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="row-actions start">
                    {NEXT[o.status].length === 0 && <span className="muted small">—</span>}
                    {NEXT[o.status].map((next) => (
                      <button
                        key={next}
                        className={next === 'cancelled' ? 'link-btn' : 'btn-small'}
                        onClick={() => changeStatus(o, next)}
                      >
                        {next === 'cancelled' ? 'Cancel' : `Mark ${next}`}
                      </button>
                    ))}
                  </td>
                </tr>
              ))}
              {result.data.length === 0 && <tr><td colSpan={6} className="empty">No orders.</td></tr>}
            </tbody>
          </table>
          <Pagination page={result.page} totalPages={result.totalPages} onPage={setPage} />
        </>
      )}
    </section>
  );
}
