# Architecture

## Overview

```
 ┌──────────────┐   HTTP/JSON   ┌──────────────────────────┐   Mongoose   ┌──────────┐
 │ React (Vite) │ ────────────▶ │ Express API              │ ───────────▶ │ MongoDB  │
 │  frontend    │ ◀──────────── │ routes → controllers →   │ ◀─────────── │          │
 └──────────────┘               │ models, error middleware │              └──────────┘
                                └──────────────────────────┘
```

## Backend request flow

1. **`app.js`** applies global middleware: CORS (only the frontend origin) and JSON body parsing (100 kb limit).
2. **Routes** (`routes/bookRoutes.js`) map a URL + HTTP method to a controller function.
3. **Controllers** (`controllers/bookController.js`) read the request, query the database through the model, and send the response.
4. **Models** (`models/Book.js`) define the data shape and validation rules in one place.
5. **Error middleware** (`middleware/errorHandler.js`) turns any thrown error into a consistent JSON response with the right status code.

## Key design decisions

| Decision | Why |
|---|---|
| Separate `app.js` and `server.js` | Tests import the app without opening a port or connecting to a real DB. |
| Express 5 | Async errors are forwarded to the error handler automatically — no `try/catch` in every controller. |
| Validation in the Mongoose schema | One source of truth; `runValidators: true` makes updates obey the same rules. |
| Field allow-list in controllers (`pick`) | Prevents clients from setting fields like `_id` or `createdAt` (mass-assignment protection). |
| Escaped regex for search | User input can't inject regex patterns or cause catastrophic backtracking. |
| Capped `limit` (max 50) | Prevents a single request from dumping the whole collection. |
| In-memory MongoDB when `MONGO_URI` is empty | Anyone can clone and run the project with no database setup; production refuses to start without a real DB. |

## Authentication flow

```
 register / login ──▶ server checks password (bcrypt) ──▶ returns { token, user }
                                                             │
 browser stores token (localStorage) ◀───────────────────────┘
 every API call ──▶ Authorization: Bearer <token>
                    ──▶ protect: verify JWT signature + expiry, load user from DB
                    ──▶ requireAdmin (book writes only): role === 'admin' or 403
```

- **401** = not logged in / bad token. **403** = logged in but not allowed.
- The frontend's `RequireAuth` only decides which pages to *show*; all real checks happen in the API.
- On page load the frontend calls `GET /auth/me` to confirm a saved token is still valid. Any `401` while logged in logs the user out.

## Checkout: how overselling is prevented

```
client sends [{ bookId, qty }]  ──▶  validate shape (ids, whole-number quantities, ≤ 50 lines)
                                ──▶  load books, check they exist and have enough stock   (fast fail → 409)
                                ──▶  for each line:  updateOne({ _id, stock ≥ qty }, { $inc: { stock: -qty } })
                                        └─ 0 documents modified?  → put back what was already taken → 409
                                ──▶  create Order with prices from the DB
                                        └─ fails (e.g. bad address)? → put the stock back → 400
```

The conditional `updateOne` is atomic in MongoDB: the "is there enough stock?" check and the decrement
happen in one step, so two customers can never both buy the last copy. A test fires two orders at the same time to prove it.

**Why not a MongoDB transaction?** Transactions need a replica set, which the free local/in-memory setup
doesn't have. The "reserve, and undo on failure" pattern gives the same result here. With Atlas (which is
a replica set) this could become a transaction, which would also cover a server crash halfway through.

## Frontend structure

- **`api.js`** — the only file that talks to the backend; throws an `Error` with the server's message and status code.
- **Pages** own data fetching (`useEffect` + `AbortController`); **components** only render props.
- **Catalogue state is stored in the URL** via `useSearchParams`, so the URL is the single source of truth for search, genre, sort and page.
- **Cart state** is global: `CartProvider` (React Context) wraps the app and delegates every change to a pure `cartReducer`. The provider saves to `localStorage` on each change and listens for the `storage` event to sync other tabs.
- In development, Vite proxies `/api` → `http://localhost:5000`. In production, `VITE_API_URL` points at the deployed API.

## Data model (current)

**Book** — title, author, description, genre (enum), price, stock, publishedYear, coverImage, timestamps.

**User** — name, email (unique, lowercase), password (bcrypt hash, never returned), role (`user` | `admin`), timestamps.

**Order**: user, items[] (book id + copied title, author, price, qty), total, shippingAddress, status, timestamps.
