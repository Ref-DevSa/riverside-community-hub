import { Router } from 'express';
import {
  isoDate,
  pagination,
  positiveInt,
  sendDbError,
  sendValidationError,
  ValidationError
} from '../lib/validation.js';
import { getAuth, requireAuth, requireStaff } from '../middleware/auth.js';
import type { BookingWithResource, DataResponse, PagedResponse, StaffBookingStatus } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
const MAX_BOOKING_HOURS = 24;
const STAFF_STATUSES: readonly StaffBookingStatus[] = ['approved', 'rejected', 'cancelled'];

router.use(requireAuth);

// Members see their own bookings (enforced by RLS); staff/admin see all.
router.get('/', async (req, res: ApiResponse<PagedResponse<BookingWithResource>>) => {
  const { db } = getAuth(req);
  const { page, limit, from, to } = pagination(req);

  const { data, error, count } = await db
    .from('bookings')
    .select('*,resources(name,type)', { count: 'exact' })
    .order('start_time', { ascending: false })
    .range(from, to);

  if (error) return sendDbError(res, error);
  res.json({ data, page, limit, total: count ?? 0 });
});

router.post('/', async (req, res: ApiResponse<DataResponse<BookingWithResource>>) => {
  const { db, userId } = getAuth(req);

  let resourceId: number;
  let startTime: string;
  let endTime: string;
  try {
    resourceId = positiveInt(req.body?.resourceId, 'resourceId');
    startTime = isoDate(req.body?.startTime, 'startTime');
    endTime = isoDate(req.body?.endTime, 'endTime');

    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    if (end <= start) throw new ValidationError('endTime must be after startTime');
    if (start <= Date.now()) throw new ValidationError('Bookings must start in the future');
    if (end - start > MAX_BOOKING_HOURS * 60 * 60 * 1000) {
      throw new ValidationError(`Bookings can be at most ${MAX_BOOKING_HOURS} hours long`);
    }
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await db
    .from('bookings')
    .insert({
      resource_id: resourceId,
      member_id: userId,
      start_time: startTime,
      end_time: endTime,
      status: 'pending'
    })
    .select('*,resources(name,type)')
    .single();

  if (error) return sendDbError(res, error);
  res.status(201).json({ data });
});

// Status transitions are validated again by the bookings_guard_update trigger,
// and the member notification is written by the bookings_notify_status trigger.
router.patch('/:id/status', requireStaff, async (req, res: ApiResponse<DataResponse<BookingWithResource>>) => {
  const { db } = getAuth(req);

  let id: number;
  try {
    id = positiveInt(req.params.id, 'booking id');
  } catch (error) {
    return sendValidationError(res, error);
  }

  const status = req.body?.status;
  if (!STAFF_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${STAFF_STATUSES.join(', ')}` });
  }

  const { data, error } = await db
    .from('bookings')
    .update({ status })
    .eq('id', id)
    .select('*,resources(name,type)')
    .single();

  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
