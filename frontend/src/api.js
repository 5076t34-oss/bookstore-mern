// All calls to the backend live here, so components never build URLs themselves.
const BASE = (import.meta.env.VITE_API_URL || '') + '/api';

async function request(path, options) {
  const res = await fetch(BASE + path, options);
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(body?.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return body;
}

export const api = {
  /** params: { search, genre, minPrice, maxPrice, sort, page, limit } */
  getBooks: (params = {}, signal) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
    return request(`/books?${qs}`, { signal });
  },
  getBook: (id, signal) => request(`/books/${id}`, { signal }),
  getGenres: () => request('/books/genres'),
};
