import { useEffect, useState } from 'react';
import { api } from '../api.js';

/**
 * Search box + genre + sort controls.
 * `values` comes from the URL; `onChange(key, value)` writes back to the URL.
 */
export default function Filters({ values, onChange }) {
  const [genres, setGenres] = useState([]);
  const [search, setSearch] = useState(values.search);

  useEffect(() => {
    api.getGenres().then(setGenres).catch(() => setGenres([]));
  }, []);

  // Keep the box in sync if the URL changes (e.g. browser back button)
  useEffect(() => setSearch(values.search), [values.search]);

  // Debounce: only search 300 ms after the user stops typing
  useEffect(() => {
    if (search === values.search) return;
    const t = setTimeout(() => onChange('search', search), 300);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="filters" role="search">
      <input
        type="search"
        placeholder="Search by title or author…"
        aria-label="Search books"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select aria-label="Genre" value={values.genre} onChange={(e) => onChange('genre', e.target.value)}>
        <option value="">All genres</option>
        {genres.map((g) => <option key={g} value={g}>{g}</option>)}
      </select>
      <select aria-label="Sort" value={values.sort} onChange={(e) => onChange('sort', e.target.value)}>
        <option value="-createdAt">Newest</option>
        <option value="price">Price: low to high</option>
        <option value="-price">Price: high to low</option>
        <option value="title">Title A–Z</option>
      </select>
    </div>
  );
}
