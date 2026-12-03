import { Router } from 'express';
import { pagination, sendDbError } from '../lib/validation.js';
import { getAuth, requireAdmin, requireAuth, requireStaff } from '../middleware/auth.js';
import type { DataResponse, MemberListItem, MembershipTier, PagedResponse } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
router.use(requireAuth, requireStaff);

const MEMBER_COLUMNS =
  'id,full_name,contact_email,phone,role,membership_tier,joined_at,membership_expires_at,membership_status' as const;
const TIERS: readonly MembershipTier[] = ['free', 'standard', 'family'];

router.get('/', async (req, res: ApiResponse<PagedResponse<MemberListItem>>) => {
  const { db } = getAuth(req);
  const { page, limit, from, to } = pagination(req);
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';

  let query = db
    .from('profiles')
    .select(MEMBER_COLUMNS, { count: 'exact' })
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

// Manual renewal (no payment gateway): admin sets the tier and extends the term.
// renew_membership() re-checks the admin role and notifies the member.
router.post('/:id/renew', requireAdmin, async (req, res: ApiResponse<DataResponse<MemberListItem>>) => {
  const { db } = getAuth(req);
  const memberId = String(req.params.id);
  const tier = req.body?.tier;
  const months = req.body?.months;

  if (!/^[0-9a-f-]{36}$/i.test(memberId)) return res.status(400).json({ error: 'Invalid member id' });
  if (!TIERS.includes(tier)) return res.status(400).json({ error: `tier must be one of: ${TIERS.join(', ')}` });
  if (!Number.isInteger(months) || months < 1 || months > 36) {
    return res.status(400).json({ error: 'months must be a whole number from 1 to 36' });
  }

  const renewal = await db.rpc('renew_membership', { p_member_id: memberId, p_tier: tier, p_months: months });
  if (renewal.error) {
    if (renewal.error.code === 'P0002') return res.status(404).json({ error: 'Member not found' });
    return sendDbError(res, renewal.error);
  }

  const { data, error } = await db.from('profiles').select(MEMBER_COLUMNS).eq('id', memberId).single();
  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
