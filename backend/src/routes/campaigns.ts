import { Router } from 'express';
import { supabase } from '../lib/supabase.js';

const router = Router();

router.get('/', async (_req, res) => {
  const { data, error } = await supabase
    .from('campaigns')
    .select('*')
    .eq('active', true)
    .order('id');

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

export default router;
