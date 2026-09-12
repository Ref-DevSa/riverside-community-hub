import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { requireAuth, requireStaff } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireStaff);

router.get('/summary', async (_req, res) => {
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [members, bookings, donations] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).gte('created_at', monthStart.toISOString()),
    supabase.from('donations').select('amount')
  ]);

  if (members.error || bookings.error || donations.error) {
    return res.status(500).json({ error: 'Could not build dashboard summary' });
  }

  const totalDonations = (donations.data ?? []).reduce((sum, item) => sum + Number(item.amount), 0);

  res.json({
    data: {
      activeMembers: members.count ?? 0,
      bookingsThisMonth: bookings.count ?? 0,
      totalDonations
    }
  });
});

export default router;
