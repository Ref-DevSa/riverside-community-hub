import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { requiredString } from '../lib/validation.js';
import type { AuthenticatedRequest } from '../types.js';

const router = Router();
router.use(requireAuth);

router.get('/me', async (req, res) => {
  const authReq = req as typeof req & AuthenticatedRequest;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authReq.userId!)
    .single();

  if (error) return res.status(404).json({ error: error.message });
  res.json({ data });
});

router.patch('/me', async (req, res) => {
  const authReq = req as typeof req & AuthenticatedRequest;

  try {
    const fullName = requiredString(req.body.fullName, 'fullName');
    const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';

    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, phone })
      .eq('id', authReq.userId!)
      .select('*')
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json({ data });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid profile data' });
  }
});

export default router;
