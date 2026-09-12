import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth, requireStaff } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireStaff);

router.get('/', async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from('profiles')
    .select('id,full_name,contact_email,phone,role,membership_tier,joined_at', { count: 'exact' })
    .order('joined_at', { ascending: false })
    .range(from, to);

  if (search) query = query.ilike('full_name', `%${search}%`);

  const { data, error, count } = await query;
  if (error) return res.status(500).json({ error: error.message });

  res.json({ data, page, limit, total: count ?? 0 });
});

export default router;
