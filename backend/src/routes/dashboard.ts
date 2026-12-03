import { Router } from 'express';
import { sendDbError } from '../lib/validation.js';
import { getAuth, requireAuth, requireStaff } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireStaff);

// Totals are computed in Postgres by dashboard_summary(); donation totals are null for staff.
router.get('/summary', async (req, res) => {
  const { db } = getAuth(req);
  const { data, error } = await db.rpc('dashboard_summary');

  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
