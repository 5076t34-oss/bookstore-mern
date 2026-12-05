import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import BookCard from '../components/BookCard.jsx';
import Filters from '../components/Filters.jsx';
import Pagination from '../components/Pagination.jsx';

const PAGE_SIZE = 8;

export default function BookList() {
  // Filters live in the URL (?search=…&genre=…) so results are shareable and survive refresh
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get('search') ?? '',
    genre: params.get('genre') ?? '',
    sort: params.get('sort') ?? '-createdAt',
    page: Number(params.get('page')) || 1,
  };

  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ok' | 'error'
  const [error, setError] = useState('');
  const [slow, setSlow] = useState(false);

  // The free hosting plan puts the API to sleep when idle; the first request can take ~1 minute.
  // Tell the visitor instead of leaving them staring at "Loading…".
  useEffect(() => {
    if (result) return;
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [result]);

  const key = params.toString();
  useEffect(() => {
    const controller = new AbortController(); // cancel stale requests when filters change fast
    setStatus('loading');
    api
      .getBooks({ ...filters, limit: PAGE_SIZE }, controller.signal)
      .then((data) => { setResult(data); setStatus('ok'); })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setStatus('error');
      });
    return () => controller.abort();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  function updateParam(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value); else next.delete(name);
    if (name !== 'page') next.delete('page'); // new filter → back to page 1
    setParams(next);
  }

  return (
    <section>
      <h1>Browse books</h1>
      <Filters values={filters} onChange={updateParam} />

      {status === 'error' && (
        <p className="alert">Couldn't load books: {error}. Is the backend running?</p>
      )}

      {status !== 'error' && result && (
        <>
          <p className="muted result-count">
            {result.total} {result.total === 1 ? 'book' : 'books'} found
          </p>
          {result.data.length === 0 ? (
            <p className="empty">No books match your search.</p>
          ) : (
            <div className={`book-grid ${status === 'loading' ? 'is-loading' : ''}`}>
              {result.data.map((b) => <BookCard key={b._id} book={b} />)}
            </div>
          )}
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            onPage={(p) => updateParam('page', String(p))}
          />
        </>
      )}

      {status === 'loading' && !result && (
        <p className="muted">
          Loading…
          {slow && ' The server is waking up (free hosting sleeps when idle). This can take up to a minute.'}
        </p>
      )}
    </section>
  );
}
