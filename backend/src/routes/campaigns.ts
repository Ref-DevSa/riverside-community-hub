import { Router } from 'express';
import { publicDb } from '../lib/supabase.js';
import { sendDbError } from '../lib/validation.js';
import type { Campaign, DataResponse } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();

router.get('/', async (_req, res: ApiResponse<DataResponse<Campaign[]>>) => {
  const { data, error } = await publicDb
    .from('campaigns')
    .select('id,title,goal_amount,current_amount,active')
    .eq('active', true)
    .order('id');

  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
