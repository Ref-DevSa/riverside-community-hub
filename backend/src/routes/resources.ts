import { Router } from 'express';
import { publicDb } from '../lib/supabase.js';
import { isoDate, positiveInt, sendDbError, sendValidationError, ValidationError } from '../lib/validation.js';
import type { AvailabilityResponse, DataResponse, Resource } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
const MAX_RANGE_DAYS = 62;

router.get('/', async (_req, res: ApiResponse<DataResponse<Resource[]>>) => {
  const { data, error } = await publicDb
    .from('resources')
    .select('*')
    .order('type')
    .order('name');

  if (error) return sendDbError(res, error);
  res.json({ data });
});

router.get('/:id', async (req, res: ApiResponse<DataResponse<Resource>>) => {
  let id: number;
  try {
    id = positiveInt(req.params.id, 'resource id');
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await publicDb.from('resources').select('*').eq('id', id).single();
  if (error) return sendDbError(res, error);
  res.json({ data });
});

// Busy slots for one resource between ?from and ?to (default: next 14 days).
// Uses a database function that returns times and status only, never who booked.
router.get('/:id/availability', async (req, res: ApiResponse<AvailabilityResponse>) => {
  let id: number;
  let from: string;
  let to: string;
  try {
    id = positiveInt(req.params.id, 'resource id');
    from = req.query.from ? isoDate(req.query.from, 'from') : new Date().toISOString();
    to = req.query.to
      ? isoDate(req.query.to, 'to')
      : new Date(new Date(from).getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();

    const days = (new Date(to).getTime() - new Date(from).getTime()) / (24 * 60 * 60 * 1000);
    if (days <= 0) throw new ValidationError('to must be after from');
    if (days > MAX_RANGE_DAYS) throw new ValidationError(`Range can be at most ${MAX_RANGE_DAYS} days`);
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await publicDb.rpc('resource_busy_slots', {
    p_resource_id: id,
    p_from: from,
    p_to: to
  });

  if (error) return sendDbError(res, error);
  res.json({ data, from, to });
});

export default router;
