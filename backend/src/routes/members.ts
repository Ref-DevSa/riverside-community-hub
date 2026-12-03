import { Router } from 'express';
import { pagination, sendDbError } from '../lib/validation.js';
import { getAuth, requireAuth, requireStaff } from '../middleware/auth.js';
import type { MemberListItem, PagedResponse } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
router.use(requireAuth, requireStaff);

router.get('/', async (req, res: ApiResponse<PagedResponse<MemberListItem>>) => {
  const { db } = getAuth(req);
  const { page, limit, from, to } = pagination(req);
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';

  let query = db
    .from('profiles')
    .select('id,full_name,contact_email,phone,role,membership_tier,joined_at', { count: 'exact' })
    .order('joined_at', { ascending: false })
    .range(from, to);

  if (search) {
    // Strip characters that have meaning in PostgREST filter syntax.
    const term = search.replace(/[%_,()*\\]/g, ' ');
    query = query.or(`full_name.ilike.%${term}%,contact_email.ilike.%${term}%`);
  }

  const { data, error, count } = await query;
  if (error) return sendDbError(res, error);

  res.json({ data, page, limit, total: count ?? 0 });
});

export default router;
