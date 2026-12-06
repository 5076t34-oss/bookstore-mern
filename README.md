# 📚 Online Bookstore (MERN)

[![CI](https://github.com/5076t34-oss/bookstore-mern/actions/workflows/ci.yml/badge.svg)](https://github.com/5076t34-oss/bookstore-mern/actions/workflows/ci.yml)

A full-stack online bookstore built with **MongoDB, Express, React and Node.js**.
Users can browse and search books, add them to a cart, and place orders; admins manage the catalogue.

### 🌐 Live demo: **[bookstore-mern-ochre.vercel.app](https://bookstore-mern-ochre.vercel.app)**

> The API runs on Render's free plan, which sleeps when idle: the first visit can take up to a minute to load the books.

![Project overview: the 6 build steps, tools used, and production architecture](docs/overview.png)

> **Status:** ✅ All 6 roadmap steps complete. See the [Roadmap](docs/ROADMAP.md) for stretch ideas.

---

## ✨ Features

| Feature | Status |
|---|---|
| Books REST API (create, read, update, delete) | ✅ Done |
| Search by title/author, filter by genre & price, sort, pagination | ✅ Done |
| Input validation & consistent JSON error responses | ✅ Done |
| Automated API tests | ✅ Done |
| React catalogue: debounced search, genre filter, sort, pagination (state kept in the URL) | ✅ Done |
| Book details page with stock status | ✅ Done |
| Loading, empty and error states | ✅ Done |
| Shopping cart: quantities limited by stock, saved across visits, synced between tabs | ✅ Done |
| Accounts: register/login with hashed passwords (bcrypt) and JWT | ✅ Done |
| Admin role: add, edit and delete books (enforced by the API, not just hidden in the UI) | ✅ Done |
| Login rate limiting, generic login errors, no self-promotion to admin | ✅ Done |
| Checkout: server re-checks prices and stock; stock reserved atomically so the last copy can't be sold twice | ✅ Done |
| "My orders" with status tracking; customers can cancel while processing (stock is returned) | ✅ Done |
| Admin order list: filter by status, move orders through processing → shipped → delivered | ✅ Done |
| Deployed: React on Vercel, API on Render, database on MongoDB Atlas | ✅ Done |
| Continuous integration: GitHub Actions runs all tests and the build on every push | ✅ Done |

## 🛠 Tech Stack

- **Backend:** Node.js, Express 5, Mongoose (MongoDB ODM), bcrypt, JSON Web Tokens, express-rate-limit
- **Database:** MongoDB (Atlas in production, in-memory for local dev/tests)
- **Testing:** Node's built-in test runner + Supertest (API), Vitest (frontend logic)
- **Frontend:** React 19 + Vite, React Router, plain CSS (no UI library)
- **Hosting & CI:** Vercel (frontend), Render (API), MongoDB Atlas (database), GitHub Actions

## 📁 Project Structure

```
bookstore-mern/
├── backend/
│   ├── src/
│   │   ├── config/db.js            # MongoDB connection
│   │   ├── models/                 # Book, User and Order schemas + validation
│   │   ├── controllers/            # Request handling logic
│   │   ├── routes/                 # URL → controller mapping
│   │   ├── middleware/             # auth (protect, requireAdmin), 404, error handler
│   │   ├── utils/token.js          # JWT sign/verify
│   │   ├── app.js                  # Express app (imported by tests)
│   │   ├── server.js               # Starts the server
│   │   └── seed.js                 # Sample data
│   ├── scripts/check-mongo.js      # Tests a MongoDB connection string (password stays hidden)
│   └── tests/                      # API tests
├── frontend/
│   └── src/
│       ├── api.js                  # All backend calls in one place
│       ├── App.jsx                 # Layout + routes
│       ├── auth/                   # AuthContext (login state) and RequireAuth (protected pages)
│       ├── cart/                   # Cart reducer (pure logic + tests) and React Context
│       ├── pages/                  # BookList, BookDetails, Cart, Checkout, MyOrders, OrderDetails, Auth
│       │   └── admin/              # AdminBooks, BookForm (add/edit), AdminOrders
│       ├── components/             # BookCard, BookCover, Filters, Pagination, QuantityInput
│       └── index.css               # Styles
└── docs/                           # Architecture, API reference, dev log
```

## 🚀 Getting Started

**Prerequisites:** [Node.js](https://nodejs.org) 22+. MongoDB is optional for local development.

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

To get an **admin account**, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before starting; it is created automatically on startup.

The API starts at `http://localhost:5000/api`. With `MONGO_URI` left empty it uses a temporary
in-memory database pre-filled with sample books, so it works with zero setup.

Then, in a **second terminal**, start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Vite forwards `/api` requests to the backend, so both must be running.

### Run the tests

```bash
cd backend && npm test     # 24 API tests (books, auth, orders)
cd frontend && npm test    # 9 cart logic tests
```

## 📖 Documentation

- [API Reference](docs/API.md) — every endpoint with examples
- [Architecture](docs/ARCHITECTURE.md) — how the pieces fit and why
- [Development Log](docs/DEVLOG.md) — decisions and lessons learned, step by step
- [Deployment](docs/DEPLOYMENT.md) — how it's hosted (Atlas + Render + Vercel), step by step
- [Roadmap](docs/ROADMAP.md)

## 👤 Author

**Rory** — AI Engineer · [GitHub](https://github.com/5076t34-oss)

## 📄 License

MIT
