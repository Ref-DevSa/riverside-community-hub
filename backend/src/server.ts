import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';

import resourcesRouter from './routes/resources.js';
import bookingsRouter from './routes/bookings.js';
import membersRouter from './routes/members.js';
import donationsRouter from './routes/donations.js';
import campaignsRouter from './routes/campaigns.js';
import profileRouter from './routes/profile.js';
import notificationsRouter from './routes/notifications.js';
import dashboardRouter from './routes/dashboard.js';
import programmesRouter from './routes/programmes.js';
import type { HealthResponse } from '../../shared/api.js';

const app = express();
const port = Number(process.env.PORT) || 4000;

// FRONTEND_URL may hold several comma-separated origins (e.g. production + preview URLs).
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Expose Content-Disposition so the browser can read the CSV export's file name.
app.use(cors({ origin: allowedOrigins, exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res: Response<HealthResponse>) => {
  res.json({ status: 'ok', service: 'riverside-community-hub-api' });
});

app.use('/api/resources', resourcesRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/members', membersRouter);
app.use('/api/donations', donationsRouter);
app.use('/api/campaigns', campaignsRouter);
app.use('/api/profile', profileRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/programmes', programmesRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Last-resort error handler: malformed JSON bodies and unexpected throws
// return a JSON error instead of Express's default HTML page.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }
  // Upload bigger than the route's limit (express.raw / express.json).
  if (typeof err === 'object' && err !== null && (err as { type?: string }).type === 'entity.too.large') {
    return res.status(413).json({ error: 'That file is too large.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

app.listen(port, () => {
  console.log(`Riverside API running on http://localhost:${port}`);
});
