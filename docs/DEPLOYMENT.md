# Deployment

The app runs on three free services:

```
 Visitor ──▶ Vercel (React frontend) ──HTTPS──▶ Render (Express API) ──▶ MongoDB Atlas (database)
```

| Part | Host | Free plan notes |
|---|---|---|
| Database | MongoDB Atlas (M0 cluster) | 512 MB storage |
| API | Render (Web Service) | Sleeps after 15 min idle; first request then takes ~1 min |
| Frontend | Vercel | Static site, global CDN |

Deploy in this order: **Atlas → Render → Vercel → back to Render** (to allow the Vercel URL in CORS).

---

## 1. Database: MongoDB Atlas

1. Sign up at <https://www.mongodb.com/cloud/atlas/register>.
2. Create a cluster and choose the **free M0** tier. Pick a region close to your Render region.
3. **Database Access** → *Add New Database User* → password authentication.
   Use *Autogenerate Secure Password* and save it somewhere safe (a password manager).
   Role: *Read and write to any database*.
4. **Network Access** → *Add IP Address* → *Allow access from anywhere* (`0.0.0.0/0`).
   Render's free plan has no fixed IP address, so this is needed. The database user's password still protects the data.
5. **Database** → *Connect* → *Drivers* → copy the connection string. It looks like
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`.
   Put your password in, and add the database name `bookstore` after `.net/`:
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/bookstore?retryWrites=true&w=majority`

## 2. API: Render

1. Sign up at <https://render.com> with your GitHub account.
2. **New → Web Service** → connect the `bookstore-mern` repository.
3. Settings:

   | Field | Value |
   |---|---|
   | Root Directory | `backend` |
   | Runtime | Node |
   | Build Command | `npm ci` |
   | Start Command | `npm start` |
   | Instance Type | Free |
   | Health Check Path (Advanced) | `/api/health` |

4. **Environment variables**:

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | the Atlas connection string from step 1 |
   | `JWT_SECRET` | a long random string. Generate one locally: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `CLIENT_URL` | `http://localhost:5173` for now (changed in step 4) |
   | `ADMIN_EMAIL` | the email you'll log in with as admin |
   | `ADMIN_PASSWORD` | a strong password (not the one from your local `.env`) |

5. **Create Web Service**. When it's live, open `https://<your-service>.onrender.com/api/books`.
   You should see the 8 sample books (they're added automatically the first time).

## 3. Frontend: Vercel

1. Sign up at <https://vercel.com> with your GitHub account.
2. **Add New → Project** → import `bookstore-mern`.
3. Settings:

   | Field | Value |
   |---|---|
   | Root Directory | `frontend` |
   | Framework Preset | Vite (detected automatically) |
   | Environment variable `VITE_API_URL` | `https://<your-service>.onrender.com` (no trailing slash, no `/api`) |

4. **Deploy**. `frontend/vercel.json` sends every URL to `index.html`, so links like `/books/123` work when opened directly.

## 4. Connect them (CORS)

Back in Render → your service → **Environment** → set `CLIENT_URL` to your Vercel URL, e.g.
`https://bookstore-mern-xyz.vercel.app` (several URLs can be separated by commas). Save; Render redeploys.

## 5. Check it

- [ ] The catalogue loads on the Vercel URL (wait up to a minute if the API was asleep)
- [ ] Opening a book's URL directly (refresh on `/books/...`) works
- [ ] Register, add to cart, check out, see the order in *My orders*
- [ ] Log in as admin: *Orders admin* shows the order; *Books admin* can edit a book

## Updating

Every `git push` to `main` makes Render and Vercel redeploy automatically, and GitHub Actions runs the tests.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Frontend shows "Couldn't load books: Failed to fetch" | `CLIENT_URL` on Render doesn't exactly match the Vercel URL, or `VITE_API_URL` is wrong. Changing `VITE_API_URL` needs a Vercel redeploy |
| Render log: `MongoServerError: bad auth` | Wrong user/password in `MONGO_URI`. After changing a password in Atlas, click **Update User** or it isn't saved. Special characters in the password must be URL-encoded. Test the string locally with `npm run check-mongo` (in `backend/`) |
| Render log: connection timeout to Atlas | Network Access in Atlas doesn't allow `0.0.0.0/0` |
| Render log: `JWT_SECRET is required in production` | `JWT_SECRET` isn't set |
| Admin login fails | The admin is only created if the email doesn't exist yet. Check `ADMIN_EMAIL`/`ADMIN_PASSWORD` on Render |
