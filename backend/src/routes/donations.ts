import { Router } from 'express';
import { publicDb } from '../lib/supabase.js';
import { pagination, positiveInt, positiveNumber, sendDbError, sendValidationError } from '../lib/validation.js';
import { getAuth, optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js';
import type { CreateDonationResponse, DataResponse, DonationRecord, PagedResponse } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
const MAX_DONATION = 1_000_000;
const EXPORT_PAGE_SIZE = 1000;

// Public: anyone can donate. Signed-in donors are linked to their profile;
// the database rejects a donor_id that is not the caller's own.
router.post('/', optionalAuth, async (req, res: ApiResponse<DataResponse<CreateDonationResponse>>) => {
  let amount: number;
  let campaignId: number;
  try {
    amount = Math.round(positiveNumber(req.body?.amount, 'amount', MAX_DONATION) * 100) / 100;
    campaignId = positiveInt(req.body?.campaignId, 'campaignId');
  } catch (error) {
    return sendValidationError(res, error);
  }
  const recurringPledge = req.body?.recurringPledge === true;

  const db = req.auth?.db ?? publicDb;
  // No .select() after insert: anonymous donors are not allowed to read donations back.
  const { error } = await db.from('donations').insert({
    donor_id: req.auth?.userId ?? null,
    amount,
    campaign_id: campaignId,
    recurring_pledge: recurringPledge
  });

  if (error) {
    // Inactive or unknown campaign fails the RLS check.
    if (error.code === '42501') return res.status(400).json({ error: 'That campaign is not accepting donations.' });
    return sendDbError(res, error);
  }

  res.status(201).json({ data: { amount, campaignId, recurringPledge } });
});

router.get('/', requireAuth, requireAdmin, async (req, res: ApiResponse<PagedResponse<DonationRecord>>) => {
  const { db } = getAuth(req);
  const { page, limit, from, to } = pagination(req);

  const { data, error, count } = await db
    .from('donations')
    .select('id,amount,recurring_pledge,created_at,donor_id,campaigns(title),profiles(full_name)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) return sendDbError(res, error);
  res.json({ data, page, limit, total: count ?? 0 });
});

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  // Quote everything; neutralise spreadsheet formula injection.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

router.get('/export.csv', requireAuth, requireAdmin, async (req, res) => {
  const { db } = getAuth(req);
  const lines = ['id,amount,campaign,donor,recurring_pledge,created_at'];

  // Page through in chunks so the export is never a single unbounded query.
  for (let from = 0; ; from += EXPORT_PAGE_SIZE) {
    const { data, error } = await db
      .from('donations')
      .select('id,amount,recurring_pledge,created_at,campaigns(title),profiles(full_name)')
      .order('created_at', { ascending: false })
      .range(from, from + EXPORT_PAGE_SIZE - 1);

    if (error) return sendDbError(res, error);

    for (const row of data ?? []) {
      const campaign = row.campaigns?.title;
      const donor = row.profiles?.full_name ?? 'Anonymous';
      lines.push(
        [row.id, row.amount, campaign, donor, row.recurring_pledge, row.created_at].map(csvCell).join(',')
      );
    }

    if (!data || data.length < EXPORT_PAGE_SIZE) break;
  }

  const date = new Date().toISOString().slice(0, 10);
  res
    .type('text/csv')
    .attachment(`riverside-donations-${date}.csv`)
    .send(lines.join('\n'));
});

export default router;
