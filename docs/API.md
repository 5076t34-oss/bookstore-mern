# API Reference

Base URL (local): `http://localhost:5000/api`
All requests and responses use JSON.

## Authentication

Protected endpoints need a token in the header:
```
Authorization: Bearer <token>
```
Get a token from `register` or `login`. Tokens expire after 7 days (configurable with `JWT_EXPIRES_IN`).

| Badge | Meaning |
|---|---|
| 🔓 | public |
| 🔑 | any logged-in user |
| 🛡️ | admin only |

### `POST /auth/register` 🔓
```json
{ "name": "Alice", "email": "alice@example.com", "password": "at-least-8-chars" }
```
`201`:
```json
{ "token": "eyJhbGciOi...", "user": { "_id": "...", "name": "Alice", "email": "alice@example.com", "role": "user" } }
```
`400` validation error · `409` email already registered. New accounts are always `role: "user"`: a `role` field in the body is ignored.

### `POST /auth/login` 🔓
```json
{ "email": "alice@example.com", "password": "..." }
```
`200` same shape as register · `401` "Invalid email or password" (same message whether the email or password is wrong).

Register and login are rate-limited to 20 requests per 15 minutes per IP (`429` when exceeded).

### `GET /auth/me` 🔑
`200` the current user · `401` missing, invalid or expired token.

## Health

### `GET /health`
```json
{ "status": "ok" }
```

## Books

### Book object
```json
{
  "_id": "665f1c...",
  "title": "Dune",
  "author": "Frank Herbert",
  "description": "Politics, religion and ecology on the desert planet Arrakis.",
  "genre": "Fiction",
  "price": 14.99,
  "stock": 10,
  "publishedYear": 1965,
  "coverImage": "",
  "createdAt": "2026-12-04T10:00:00.000Z",
  "updatedAt": "2026-12-04T10:00:00.000Z"
}
```

| Field | Type | Rules |
|---|---|---|
| title | string | **required**, max 200 chars |
| author | string | **required**, max 120 chars |
| price | number | **required**, ≥ 0 |
| genre | string | one of: Fiction, Non-Fiction, Science, Technology, History, Biography, Fantasy, Mystery, Romance, Self-Help, Children |
| stock | number | ≥ 0, default 0 |
| description | string | max 2000 chars |
| publishedYear | number | 0 – next year |
| coverImage | string | image URL |

### `GET /books` 🔓 — list books

| Query param | Example | Description |
|---|---|---|
| search | `?search=martin` | case-insensitive match on title or author |
| genre | `?genre=Technology` | exact genre |
| minPrice / maxPrice | `?minPrice=10&maxPrice=20` | price range |
| sort | `?sort=price` | `price`, `-price`, `title`, `-createdAt` (default, newest first) |
| page | `?page=2` | default 1 |
| limit | `?limit=12` | default 12, max 50 |

Response `200`:
```json
{ "data": [ /* books */ ], "page": 1, "limit": 12, "total": 8, "totalPages": 1 }
```

### `GET /books/genres` 🔓 — list of valid genres
```json
["Fiction", "Non-Fiction", "Science", "..."]
```

### `GET /books/:id` 🔓 — one book
`200` book · `400` invalid id · `404` not found

### `POST /books` 🛡️ — create a book
```bash
curl -X POST http://localhost:5000/api/books \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin token>" \
  -d '{"title":"Dune","author":"Frank Herbert","price":14.99}'
```
`201` created book · `400` validation error · `401` not logged in · `403` not an admin

### `PUT /books/:id` 🛡️ — update a book
Send only the fields to change: `{ "price": 9.99 }`
`200` updated book · `400` validation error / invalid id · `404` not found

### `DELETE /books/:id` 🛡️
`204` no content · `404` not found


## Orders

### Order object
```json
{
  "_id": "6b13...",
  "user": "6b12...",
  "items": [{ "book": "6b11...", "title": "Dune", "author": "Frank Herbert", "price": 14.99, "qty": 2 }],
  "total": 29.98,
  "shippingAddress": { "fullName": "Alice Doe", "address": "1 Main St", "city": "Springfield", "postalCode": "12345", "country": "USA" },
  "status": "processing",
  "createdAt": "...", "updatedAt": "..."
}
```
`items[].title/author/price` are a copy taken when the order was placed, so editing a book later doesn't change past orders.

Statuses: `processing` → `shipped` → `delivered`; `processing` or `shipped` → `cancelled`. Delivered and cancelled are final.

### `POST /orders` 🔑 — place an order
```json
{ "items": [{ "bookId": "6b11...", "qty": 2 }], "shippingAddress": { "fullName": "...", "address": "...", "city": "...", "postalCode": "...", "country": "..." } }
```
Only book ids and quantities are read from the client; **prices come from the database**.
`201` order · `400` empty cart, bad quantity (whole numbers 1–100) or missing address fields · `409` not enough stock:
```json
{ "message": "Some items are no longer available in that quantity",
  "problems": [{ "bookId": "6b11...", "title": "Dune", "message": "Only 1 left", "available": 1 }] }
```

### `GET /orders/mine` 🔑 — the current user's orders, newest first

### `GET /orders/:id` 🔑 — one order
Owner or admin only. Other users get `404` (not `403`) so order ids can't be probed.

### `PATCH /orders/:id/cancel` 🔑 — cancel your own order
Only while `processing`. Stock is returned. `409` if it has already shipped or been cancelled.

### `GET /orders` 🛡️ — all orders
Query: `status`, `page`, `limit` (max 50). Response is paginated like `GET /books`; `user` is populated with `name` and `email`.

### `PATCH /orders/:id/status` 🛡️ — change status
`{ "status": "shipped" }`. `409` for a transition that isn't allowed (e.g. delivered → processing). Cancelling returns stock.

## Errors

All errors share one shape:
```json
{ "message": "Validation failed", "errors": { "price": "Price cannot be negative" } }
```
`errors` appears only for validation failures.
