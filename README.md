# 📚 Online Bookstore (MERN)

A full-stack online bookstore built with **MongoDB, Express, React and Node.js**.
Users can browse and search books, add them to a cart, and place orders; admins manage the catalogue.

> **Status:** 🚧 In progress — Step 3 of 6 complete (API, React catalogue, shopping cart). See the [Roadmap](docs/ROADMAP.md).

<!-- When deployed, add: **Live demo:** https://...  |  **Screenshots:** docs/screenshots/ -->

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
| User accounts (JWT auth) & admin role | ⏳ Step 4 |
| Orders & checkout | ⏳ Step 5 |
| Deployment (Render + Vercel + MongoDB Atlas) | ⏳ Step 6 |

## 🛠 Tech Stack

- **Backend:** Node.js, Express 5, Mongoose (MongoDB ODM)
- **Database:** MongoDB (Atlas in production, in-memory for local dev/tests)
- **Testing:** Node's built-in test runner + Supertest (API), Vitest (frontend logic)
- **Frontend:** React 19 + Vite, React Router, plain CSS (no UI library)

## 📁 Project Structure

```
bookstore-mern/
├── backend/
│   ├── src/
│   │   ├── config/db.js            # MongoDB connection
│   │   ├── models/Book.js          # Mongoose schema + validation
│   │   ├── controllers/            # Request handling logic
│   │   ├── routes/                 # URL → controller mapping
│   │   ├── middleware/             # 404 + central error handler
│   │   ├── app.js                  # Express app (imported by tests)
│   │   ├── server.js               # Starts the server
│   │   └── seed.js                 # Sample data
│   └── tests/                      # API tests
├── frontend/
│   └── src/
│       ├── api.js                  # All backend calls in one place
│       ├── App.jsx                 # Layout + routes
│       ├── cart/                   # Cart reducer (pure logic + tests) and React Context
│       ├── pages/                  # BookList, BookDetails, CartPage, NotFound
│       ├── components/             # BookCard, BookCover, Filters, Pagination, QuantityInput
│       └── index.css               # Styles
└── docs/                           # Architecture, API reference, dev log
```

## 🚀 Getting Started

**Prerequisites:** [Node.js](https://nodejs.org) 20+. MongoDB is optional for local development.

```bash
cd backend
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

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
cd backend && npm test     # 7 API tests
cd frontend && npm test    # 9 cart logic tests
```

## 📖 Documentation

- [API Reference](docs/API.md) — every endpoint with examples
- [Architecture](docs/ARCHITECTURE.md) — how the pieces fit and why
- [Development Log](docs/DEVLOG.md) — decisions and lessons learned, step by step
- [Roadmap](docs/ROADMAP.md)

## 👤 Author

**Your Name** — [GitHub](https://github.com/your-username) · [LinkedIn](https://linkedin.com/in/your-profile)

## 📄 License

MIT
