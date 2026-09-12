import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { positiveNumber, requiredString } from '../lib/validation.js';
import { requireAuth, requireStaff } from '../middleware/auth.js';
import type { AuthenticatedRequest } from '../types.js';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const amount = positiveNumber(req.body.amount, 'amount');
    const campaign = requiredString(req.body.campaign, 'campaign');
    const recurringPledge = Boolean(req.body.recurringPledge);

    const { data, error } = await supabase
      .from('donations')
      .insert({
        donor_id: null,
        amount,
        campaign,
        recurring_pledge: recurringPledge
      })
      .select('*')
      .single();

    if (error) return res.status(400).json({ error: error.message });

    res.status(201).json({ data });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid donation data' });
  }
});

router.get('/', requireAuth, requireStaff, async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await supabase
    .from('donations')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data, page, limit, total: count ?? 0 });
});

router.get('/export.csv', requireAuth, requireStaff, async (_req, res) => {
  const { data, error } = await supabase
    .from('donations')
    .select('id,amount,campaign,recurring_pledge,created_at')
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });

  const header = 'id,amount,campaign,recurring_pledge,created_at';
  const rows = (data ?? []).map((item) =>
    [item.id, item.amount, `"${String(item.campaign).replaceAll('"', '""')}"`, item.recurring_pledge, item.created_at].join(',')
  );

  res.type('text/csv').send([header, ...rows].join('\n'));
});

export default router;
