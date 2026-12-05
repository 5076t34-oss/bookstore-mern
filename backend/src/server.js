import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedIfEmpty } from './seed.js';

const PORT = process.env.PORT || 5000;

await connectDB();
await seedIfEmpty(); // gives you sample books on first run

app.listen(PORT, () => {
  console.log(`✔  API running at http://localhost:${PORT}/api`);
});
