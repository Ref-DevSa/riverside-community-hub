import { Router } from 'express';
import { supabase } from '../lib/supabase.js';

const router = Router();

router.get('/', async (_req, res) => {
  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .order('type')
    .order('name');

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

router.get('/:id/availability', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid resource id' });
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('id,start_time,end_time,status,member_id')
    .eq('resource_id', id)
    .in('status', ['pending', 'approved'])
    .order('start_time');

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

export default router;
