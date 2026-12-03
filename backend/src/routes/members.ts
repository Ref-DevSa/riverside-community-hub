import { Router } from 'express';
import { pagination, sendDbError } from '../lib/validation.js';
import { getAuth, requireAdmin, requireAuth, requireStaff } from '../middleware/auth.js';
import type {
  AppRole,
  DataResponse,
  MemberListItem,
  MembershipStatus,
  MembershipTier,
  PagedResponse,
  SignedUrlResponse
} from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
router.use(requireAuth, requireStaff);

const MEMBER_COLUMNS =
  'id,full_name,contact_email,phone,role,membership_tier,joined_at,membership_expires_at,membership_status,id_document_uploaded_at' as const;
const TIERS: readonly MembershipTier[] = ['free', 'standard', 'family'];
const ROLES: readonly AppRole[] = ['member', 'staff', 'admin'];
const STATUSES: readonly MembershipStatus[] = ['active', 'expiring_soon', 'expired'];
const ID_BUCKET = 'member-documents';
const SIGNED_URL_SECONDS = 60;
const UUID = /^[0-9a-f-]{36}$/i;

router.get('/', async (req, res: ApiResponse<PagedResponse<MemberListItem>>) => {
  const { db } = getAuth(req);
  const { page, limit, from, to } = pagination(req);
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  const { tier, role, status } = req.query;

  if (tier !== undefined && !TIERS.includes(tier as MembershipTier)) return res.status(400).json({ error: 'Invalid tier filter' });
  if (role !== undefined && !ROLES.includes(role as AppRole)) return res.status(400).json({ error: 'Invalid role filter' });
  if (status !== undefined && !STATUSES.includes(status as MembershipStatus)) {
    return res.status(400).json({ error: 'Invalid status filter' });
  }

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

  if (tier) query = query.eq('membership_tier', tier as MembershipTier);
  if (role) query = query.eq('role', role as AppRole);
  // membership_status is a computed column, so PostgREST can filter on it directly.
  if (status) query = query.eq('membership_status', status as MembershipStatus);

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

  if (!UUID.test(memberId)) return res.status(400).json({ error: 'Invalid member id' });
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

// Staff accounts (admin only): promote a signed-up member to staff, or remove access.
// RLS only lets admins update other profiles; the guard trigger stops an admin
// changing their own role.
router.patch('/:id/role', requireAdmin, async (req, res: ApiResponse<DataResponse<MemberListItem>>) => {
  const { db, userId } = getAuth(req);
  const memberId = String(req.params.id);
  const role = req.body?.role;

  if (!UUID.test(memberId)) return res.status(400).json({ error: 'Invalid member id' });
  if (!ROLES.includes(role)) return res.status(400).json({ error: `role must be one of: ${ROLES.join(', ')}` });
  if (memberId === userId) return res.status(400).json({ error: 'You cannot change your own role' });

  const { data, error } = await db.from('profiles').update({ role }).eq('id', memberId).select(MEMBER_COLUMNS).single();
  if (error) return sendDbError(res, error);
  res.json({ data });
});

// Staff open a member's ID document through a link that works for one minute.
// Storage RLS re-checks that the caller is staff before signing it.
router.get('/:id/id-document', async (req, res: ApiResponse<DataResponse<SignedUrlResponse>>) => {
  const { db } = getAuth(req);
  const memberId = String(req.params.id);
  if (!UUID.test(memberId)) return res.status(400).json({ error: 'Invalid member id' });

  const { data: profile, error } = await db.from('profiles').select('id_document_path').eq('id', memberId).single();
  if (error) return sendDbError(res, error);
  if (!profile.id_document_path) return res.status(404).json({ error: 'This member has not uploaded an ID document' });

  const signed = await db.storage.from(ID_BUCKET).createSignedUrl(profile.id_document_path, SIGNED_URL_SECONDS);
  if (signed.error) return res.status(404).json({ error: 'ID document not found' });
  res.json({ data: { url: signed.data.signedUrl, expiresIn: SIGNED_URL_SECONDS } });
});

export default router;
