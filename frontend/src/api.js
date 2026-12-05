// All calls to the backend live here, so components never build URLs themselves.
const BASE = (import.meta.env.VITE_API_URL || '') + '/api';

// The auth layer registers how to get the current token and what to do on a 401.
let getToken = () => null;
let onUnauthorized = () => {};
export function configureAuth({ tokenGetter, unauthorizedHandler }) {
  getToken = tokenGetter;
  onUnauthorized = unauthorizedHandler;
}

async function request(path, { body, method = body ? 'POST' : 'GET', signal } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(BASE + path, {
    method,
    headers,
    signal,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    // Token expired/invalid while logged in → log out everywhere
    if (res.status === 401 && token) onUnauthorized();
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.fields = data?.errors; // per-field validation messages, if any
    err.problems = data?.problems; // e.g. out-of-stock items at checkout
    throw err;
  }
  return data;
}

export const api = {
  // Books (public)
  /** params: { search, genre, minPrice, maxPrice, sort, page, limit } */
  getBooks: (params = {}, signal) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
    return request(`/books?${qs}`, { signal });
  },
  getBook: (id, signal) => request(`/books/${id}`, { signal }),
  getGenres: () => request('/books/genres'),

  // Books (admin)
  createBook: (book) => request('/books', { body: book }),
  updateBook: (id, book) => request(`/books/${id}`, { method: 'PUT', body: book }),
  deleteBook: (id) => request(`/books/${id}`, { method: 'DELETE' }),

  // Orders
  /** items: [{ bookId, qty }] — the server looks up prices itself */
  createOrder: (items, shippingAddress) => request('/orders', { body: { items, shippingAddress } }),
  myOrders: (signal) => request('/orders/mine', { signal }),
  getOrder: (id, signal) => request(`/orders/${id}`, { signal }),
  cancelOrder: (id) => request(`/orders/${id}/cancel`, { method: 'PATCH' }),
  allOrders: (params = {}, signal) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
    return request(`/orders?${qs}`, { signal });
  },
  setOrderStatus: (id, status) => request(`/orders/${id}/status`, { method: 'PATCH', body: { status } }),

  // Auth
  register: (data) => request('/auth/register', { body: data }),
  login: (data) => request('/auth/login', { body: data }),
  me: (signal) => request('/auth/me', { signal }),
};
