# API Reference

Base URL (local): `http://localhost:5000/api`
All requests and responses use JSON.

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

### `GET /books` — list books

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

### `GET /books/genres` — list of valid genres
```json
["Fiction", "Non-Fiction", "Science", "..."]
```

### `GET /books/:id` — one book
`200` book · `400` invalid id · `404` not found

### `POST /books` — create a book
```bash
curl -X POST http://localhost:5000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Dune","author":"Frank Herbert","price":14.99}'
```
`201` created book · `400` validation error

### `PUT /books/:id` — update a book
Send only the fields to change: `{ "price": 9.99 }`
`200` updated book · `400` validation error / invalid id · `404` not found

### `DELETE /books/:id`
`204` no content · `404` not found

> 🔒 In Step 4, `POST`, `PUT` and `DELETE` will require an admin token.

## Errors

All errors share one shape:
```json
{ "message": "Validation failed", "errors": { "price": "Price cannot be negative" } }
```
`errors` appears only for validation failures.
