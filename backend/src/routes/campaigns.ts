import { Router } from 'express';
import { publicDb } from '../lib/supabase.js';
import { sendDbError } from '../lib/validation.js';

const router = Router();

router.get('/', async (_req, res) => {
  const { data, error } = await publicDb
    .from('campaigns')
    .select('id,title,goal_amount,current_amount,active')
    .eq('active', true)
    .order('id');

  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
