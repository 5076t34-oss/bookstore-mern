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

---

## Step 3 — Shopping cart  · 2026-12-04

**Built**
- Cart page (`/cart`) with quantity controls, remove, empty cart, line totals and order summary
- "Add to cart" with a quantity picker on the book page, plus a live item count in the header
- Cart is saved in `localStorage` (survives refresh and closing the browser) and stays in sync across open tabs
- 9 unit tests for the cart logic with Vitest

**Decisions**
- **`useReducer` + Context instead of a library (Redux):** the cart is one piece of state with a few
  actions, so built-in React tools are enough and keep dependencies low.
- **All cart rules live in a pure reducer** (`cart/cartReducer.js`) with no React or browser code,
  so they can be unit tested in milliseconds. The Context is just a thin wrapper around it.
- **Quantities can never exceed stock**, enforced in the reducer, not just by disabling buttons.
- **Money is added up in cents** (`1499` not `14.99`) to avoid floating-point errors like `0.1 + 0.2 = 0.30000000000000004`.
- **Saved carts are validated when loaded**: `localStorage` can hold old or hand-edited data, so invalid items are dropped instead of crashing the app.
- **The cart stores a snapshot of price and stock.** These can go stale, so in Step 5 the server will
  re-check prices and stock at checkout. The client is never trusted for the final total.

**What I learned**
- _Your words here: e.g. why reducers make state changes predictable, or what goes wrong with floats and money._

**Next:** Step 4 — user accounts and authentication.

---

## Step 4 — Accounts, login and admin role  · 2026-12-04

**Built**
- `User` model, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `protect` and `requireAdmin` middleware; creating, editing and deleting books is now admin-only
- Login and register pages, "Hi, name / Log out" in the header, login remembered across visits
- Admin area: book table with search, add/edit form with per-field errors, delete with confirmation
- Admin account created at startup from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`
- 7 new API tests (14 total), including permission checks (401 vs 403)

**Security decisions**
- **Passwords hashed with bcrypt** (cost 12). The plain password is never stored, and the hash is
  excluded from queries by default (`select: false`) and stripped from every JSON response.
- **Role is never read from the request** on sign-up, so nobody can register themselves as an admin (there's a test for this).
- **Same error for wrong email and wrong password**, so the login form can't be used to discover which emails have accounts.
- **Rate limiting** on login and register (20 per 15 min per IP) to slow down password guessing.
- **The server enforces permissions on every request.** Hiding admin pages in React is only for
  convenience. I verified a normal user calling `DELETE /api/books/:id` directly gets `403`.
- **The user is reloaded from the database on each request**, so a deleted account or removed admin role
  takes effect immediately, not when the token expires.
- **No secrets in code**: JWT secret and admin credentials come from `.env` (git-ignored); the server
  refuses to start in production without `JWT_SECRET`.

**Trade-off: where to keep the token**
I store the JWT in `localStorage` and send it as a `Bearer` header. It's simple and works when frontend and
API are on different domains (Vercel + Render). The downside: if an attacker managed to run JavaScript
on the page (XSS), they could read it. The alternative is an `httpOnly` cookie, which JavaScript can't read
but needs CSRF protection and cross-site cookie settings. React escapes output by default and the app
never injects raw HTML, which keeps XSS risk low. For a bigger production app I'd move to `httpOnly` cookies.

**What I learned**
- _Your words here: e.g. the difference between authentication (who are you?) and authorization (what may you do?), or 401 vs 403._

**Next:** Step 5 — orders and checkout.

---

## Step 5 — Orders and checkout  · 2026-12-04

**Built**
- `Order` model and 6 endpoints: place order, my orders, order details, cancel, admin list, admin status change
- Checkout page (login required) with shipping address and order summary
- Order confirmation, "My orders" list, order details with a progress bar (processing → shipped → delivered)
- Customers can cancel while an order is still processing; stock is returned
- Admin orders page: filter by status, "Mark shipped / delivered", cancel
- 10 new API tests (24 total), including two customers racing for the last copies

**Decisions**
- **Never trust the client for money.** The browser only sends book ids and quantities. Prices and the
  total are computed on the server from the database (a test sends a fake price of $0.01 and checks it's ignored).
- **Atomic stock reservation.** `updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })` checks and
  decrements in one step, so the last copy can't be sold twice. If any line fails, stock already taken is put back.
  No transaction was used because they need a replica set (see ARCHITECTURE.md).
- **Orders keep a copy of title and price.** Changing a book's price later must not change what someone paid.
- **Status changes follow fixed rules** (`STATUS_TRANSITIONS`): an order can't go from delivered back to
  processing. The update is conditional on the current status, so two admins clicking at once can't both apply.
- **Other people's orders return 404, not 403**, so nobody can tell whether an order id exists.
- **Friendly recovery when stock changes during checkout:** the server returns which items are short;
  the frontend lowers those quantities in the cart and explains what changed, keeping the typed address.
- **No real payment.** Orders are "pay on delivery". Stripe test mode is on the stretch list.

**Bug found while testing in the browser**
The checkout route showed "Page not found" even though the code was correct: the Vite dev server had missed one
of several quick file saves on Windows and was serving an old copy. Re-saving the file fixed it. Lesson: when
the code looks right but the app disagrees, check what the server is actually serving.

**What I learned**
- _Your words here: e.g. what a race condition is and how the conditional update prevents it._

**Next:** Step 6 — deployment.

---

## Step 6 — Deployment  · 2026-12-05

**Live:** <https://bookstore-mern-ochre.vercel.app>  (API: `https://bookstore-mern-24bo.onrender.com/api`)

**Built**
- Database on MongoDB Atlas (free M0 cluster), API on Render, React app on Vercel ([DEPLOYMENT.md](DEPLOYMENT.md))
- GitHub Actions CI: every push runs the 24 API tests, the 9 frontend tests and the production build
- `vercel.json` rewrite so links like `/books/123` work when opened or refreshed directly
- "The server is waking up" message, because Render's free plan sleeps after 15 minutes idle
- `npm run check-mongo`: tests a connection string against Atlas without ever printing the password

**Decisions**
- **Configuration only through environment variables.** The same code runs locally (in-memory database)
  and in production (Atlas). Nothing secret is in the repository; the server refuses to start in production
  without `MONGO_URI` and `JWT_SECRET`.
- **CORS allow-list, not `*`.** The API only accepts browser requests from the Vercel address (`CLIENT_URL`).
- **`trust proxy`** is set because Render sits in front of the app; without it the rate limiter would see
  every visitor as the same IP address.
- **Free tiers on purpose.** Good enough for a portfolio; the cost is a slow first request after idle,
  which the UI explains instead of hiding.

**Problems I hit (and fixed)**
1. **`bad auth : authentication failed` on Render.** The connection string looked right. I wrote a small
   script that checks the string's format and tries to log in, hiding the password. It showed the format was
   fine, so the password itself was wrong: I had generated a new password in Atlas but never clicked
   **Update User**, so Atlas kept the old one.
2. **"Failed to fetch" on the live site** while the API worked when opened directly. That's CORS: the browser
   blocks calls from a site the API doesn't list. Setting `CLIENT_URL` on Render to the Vercel address fixed it.
3. **"Failed to fetch (api.render.com)" when creating the service**: a network hiccup in my browser, not my
   settings. The service had been created anyway.

**Lessons**
- Read the logs before changing anything: the exact error (`bad auth`) pointed straight at the cause.
- Test one piece at a time (database login → API → frontend) instead of debugging the whole chain at once.
- Never paste secrets into chats, screenshots or commits; rotate any that leak.

**What I learned**

*How the pieces fit together.* This was my first website, and I learned that an e-commerce site is made of several tools working together:
- **MongoDB Atlas** is the database. It runs in the cloud and stores all the information: books, prices, stock levels, users and orders.
- **Render** hosts the backend, my Express API. The backend contains the business logic: it checks logins, calculates prices and totals, and updates stock when someone buys a book.
- **Vercel** hosts the frontend, the React website people see in their browser.

The frontend talks to the backend through a **REST API** (requests like `GET /api/books`), and the backend talks to the database using a connection string. The browser never talks to the database directly.

*Never trust the browser.* The browser sends which books and how many, but anyone can change a request using developer tools. So the server ignores any price sent from the browser. It looks up the real price of each book in the database and calculates the total itself, so nobody can edit the order to pay less.

*The last copy problem.* If two people order the last copy at almost the same time, both could see "1 in stock" and both orders could go through. I solved this with an **atomic update**: the backend asks MongoDB to decrease the stock *only if* stock is at least the quantity ordered, and this check and the decrease happen in one single step. One order succeeds; the other gets an "out of stock" message. A test proves it by sending two orders at the same moment.

*Passwords are hashed, not encrypted.* I used bcrypt, a one-way hash: it can't be turned back into the password. Attackers could only guess passwords one at a time, and bcrypt is deliberately slow, which makes guessing very expensive. If the database were ever breached, there would be no readable passwords.

*401 vs 403.* 401 means you're not logged in. 403 means you're logged in but not allowed, for example a regular user trying to delete a book. The API checks this on every request; hiding admin buttons in React is only for convenience.

*Secrets stay out of the code.* The database password and the JWT secret are stored in Render's environment settings, never in the code or on GitHub. When a password was accidentally exposed, I changed it.

*Debugging the deployment.* I ran into several errors while testing and deploying. I learned that each service has to be correctly configured to trust the next one:
- the backend needs the right database username and password (my `bad auth` error, fixed by clicking **Update User** in Atlas after changing the password),
- the backend has to allow the frontend's address (the CORS error, fixed by setting `CLIENT_URL` on Render).

Reading the error logs carefully showed me exactly what was wrong each time, instead of guessing.
