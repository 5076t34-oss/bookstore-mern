# Development Log

A record of what I built at each step, the decisions I made, and what I learned.
(Employers read this to see *how* you think — keep adding to it in your own words.)

---

## Step 1 — Books REST API  · 2026-12-04

**Built**
- Express 5 server with a `/api/books` resource (list, get, create, update, delete)
- Mongoose `Book` model with validation (required fields, non-negative price/stock, genre enum)
- Search (title/author), genre and price filters, sorting, and pagination on the list endpoint
- Central error handler returning consistent JSON (400 validation, 400 bad id, 404, 500)
- 6 automated API tests using Node's test runner, Supertest and an in-memory MongoDB

**Decisions**
- Split `app.js` from `server.js` so tests can run the app without a network port.
- Used an in-memory MongoDB fallback so the project runs with zero setup.
- Allow-listed writable fields to block mass-assignment (e.g. a client sending `_id`).

**What I learned**
- _Write 2–3 sentences here in your own words, e.g. how Express middleware order matters,
  or why validation belongs in the model._

**Next:** Step 2 — React frontend.

---

## Step 2 — React frontend  · 2026-12-04

**Built**
- Vite + React 19 app with React Router: catalogue (`/`), book details (`/books/:id`), 404 page
- Search box (debounced 300 ms), genre filter, sort and pagination on the catalogue
- Generated coloured "covers" for books without an image
- Loading, empty-result and error states (e.g. backend not running)
- New backend endpoint `GET /api/books/genres` so the genre list has one source of truth (+1 test)

**Decisions**
- **Filters live in the URL** (`?search=…&genre=…&page=2`) instead of only React state:
  results survive refresh, can be shared as a link, and the back button works.
- **Debounced search** avoids firing a request on every keystroke.
- **AbortController** cancels the previous request when filters change quickly, so an old,
  slow response can never overwrite newer results.
- **One `api.js` module** for all fetch calls: components don't build URLs, and switching to the
  deployed API later is one environment variable (`VITE_API_URL`).
- **Vite dev proxy** for `/api`, so local development needs no CORS setup.

**What I learned**
- _Your words here: e.g. what useEffect cleanup does, or why URL state beats component state for filters._

**Next:** Step 3 — shopping cart.
