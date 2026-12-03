import { Router } from 'express';
import { sendDbError } from '../lib/validation.js';
import { getAuth, requireAuth, requireStaff } from '../middleware/auth.js';
import type { DashboardSummary, DataResponse } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
router.use(requireAuth, requireStaff);

// Totals are computed in Postgres by dashboard_summary(); donation totals are null for staff.
router.get('/summary', async (req, res: ApiResponse<DataResponse<DashboardSummary>>) => {
  const { db } = getAuth(req);
  const { data, error } = await db.rpc('dashboard_summary');

  if (error) return sendDbError(res, error);
  // dashboard_summary() returns json, so Postgres cannot type it; the shape is fixed in the migration.
  res.json({ data: data as unknown as DashboardSummary });
});

export default router;
