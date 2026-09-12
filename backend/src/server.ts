import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import resourcesRouter from './routes/resources.js';
import bookingsRouter from './routes/bookings.js';
import membersRouter from './routes/members.js';
import donationsRouter from './routes/donations.js';
import campaignsRouter from './routes/campaigns.js';
import profileRouter from './routes/profile.js';
import notificationsRouter from './routes/notifications.js';
import dashboardRouter from './routes/dashboard.js';

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173'
}));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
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

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(port, () => {
  console.log(`Riverside API running on http://localhost:${port}`);
});
