import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { formatPrice } from '../../utils/format.js';
import Pagination from '../../components/Pagination.jsx';

export default function AdminBooks() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(() => {
      api
        .getBooks({ search, page, limit: 20, sort: 'title' }, controller.signal)
        .then((data) => { setResult(data); setError(''); })
        .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    }, 250);
    return () => { clearTimeout(t); controller.abort(); };
  }, [search, page, reload]);

  async function handleDelete(book) {
    if (!window.confirm(`Delete "${book.title}"? This cannot be undone.`)) return;
    try {
      await api.deleteBook(book._id);
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="admin-header">
        <h1>Manage books</h1>
        <Link to="/admin/books/new" className="btn-primary">+ Add book</Link>
      </div>

      <div className="filters">
        <input
          type="search"
          placeholder="Search by title or author…"
          aria-label="Search books"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      {error && <p className="alert" role="alert">{error}</p>}

      {result && (
        <>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>Genre</th>
                <th className="num">Price</th>
                <th className="num">Stock</th>
                <th><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((b) => (
                <tr key={b._id}>
                  <td><Link to={`/books/${b._id}`}>{b.title}</Link></td>
                  <td>{b.author}</td>
                  <td>{b.genre}</td>
                  <td className="num">{formatPrice(b.price)}</td>
                  <td className={`num ${b.stock === 0 ? 'stock-out' : ''}`}>{b.stock}</td>
                  <td className="row-actions">
                    <Link to={`/admin/books/${b._id}/edit`}>Edit</Link>
                    <button className="link-btn" onClick={() => handleDelete(b)}>Delete</button>
                  </td>
                </tr>
              ))}
              {result.data.length === 0 && (
                <tr><td colSpan={6} className="empty">No books found.</td></tr>
              )}
            </tbody>
          </table>
          <Pagination page={result.page} totalPages={result.totalPages} onPage={setPage} />
        </>
      )}
    </section>
  );
}
