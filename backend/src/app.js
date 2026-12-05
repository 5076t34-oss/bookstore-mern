import express from 'express';
import cors from 'cors';
import bookRoutes from './routes/bookRoutes.js';
import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// The app is built separately from server.js so tests can import it
// without opening a network port.
const app = express();

// Hosts like Render put a proxy in front of the app. Trusting one hop lets
// req.ip be the real visitor's IP, which the login rate limiter relies on.
app.set('trust proxy', 1);
app.disable('x-powered-by'); // don't advertise the framework

// CLIENT_URL may list several origins separated by commas
// (e.g. the Vercel production URL and http://localhost:5173)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/books', bookRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
