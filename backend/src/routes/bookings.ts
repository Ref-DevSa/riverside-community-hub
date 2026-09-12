import { Router } from 'express';
import { supabase } from '../lib/supabase.js';
import { isoDate } from '../lib/validation.js';
import { requireAuth, requireStaff } from '../middleware/auth.js';
import type { AuthenticatedRequest } from '../types.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  const authReq = req as typeof req & AuthenticatedRequest;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from('bookings')
    .select('*,resources(name,type)', { count: 'exact' })
    .order('start_time', { ascending: false })
    .range(from, to);

  if (authReq.role === 'member') {
    query = query.eq('member_id', authReq.userId!);
  }

  const { data, error, count } = await query;
  if (error) return res.status(500).json({ error: error.message });

  res.json({ data, page, limit, total: count ?? 0 });
});

router.post('/', async (req, res) => {
  const authReq = req as typeof req & AuthenticatedRequest;
  try {
    const resourceId = Number(req.body.resourceId);
    if (!Number.isInteger(resourceId) || resourceId <= 0) {
      throw new Error('resourceId must be a valid number');
    }

    const startTime = isoDate(req.body.startTime, 'startTime');
    const endTime = isoDate(req.body.endTime, 'endTime');

    if (new Date(endTime) <= new Date(startTime)) {
      throw new Error('endTime must be after startTime');
    }

    const { data, error } = await supabase
      .from('bookings')
      .insert({
        resource_id: resourceId,
        member_id: authReq.userId,
        start_time: startTime,
        end_time: endTime,
        status: 'pending'
      })
      .select('*,resources(name,type)')
      .single();

    if (error) {
      if (error.code === '23P01') {
        return res.status(409).json({ error: 'That resource is already booked for the selected time.' });
      }
      return res.status(400).json({ error: error.message });
    }

    res.status(201).json({ data });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Invalid booking data' });
  }
});

router.patch('/:id/status', requireStaff, async (req, res) => {
  const id = Number(req.params.id);
  const status = req.body.status;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid booking id' });
  }

  if (!['approved', 'rejected', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid booking status' });
  }

  const { data: booking, error: bookingError } = await supabase
    .from('bookings')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();

  if (bookingError) return res.status(400).json({ error: bookingError.message });

  const { error: notificationError } = await supabase
    .from('notifications')
    .insert({
      user_id: booking.member_id,
      message: `Your booking #${booking.id} is now ${status}.`
    });

  if (notificationError) {
    return res.status(500).json({ error: notificationError.message });
  }

  res.json({ data: booking });
});

export default router;
