import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import type { AuthenticatedRequest } from '../types.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const authReq = req as typeof req & AuthenticatedRequest;

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', authReq.userId!)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

router.patch('/:id/read', async (req, res) => {
  const authReq = req as typeof req & AuthenticatedRequest;
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid notification id' });
  }

  const { data, error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', id)
    .eq('user_id', authReq.userId!)
    .select('*')
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.json({ data });
});

export default router;
