import { Router } from 'express';
import { publicDb } from '../lib/supabase.js';
import {
  isoDate,
  optionalBoolean,
  optionalText,
  positiveInt,
  requiredString,
  sendDbError,
  sendValidationError,
  ValidationError
} from '../lib/validation.js';
import { getAuth, optionalAuth, requireAuth, requireStaff } from '../middleware/auth.js';
import type {
  AvailabilityResponse,
  DataResponse,
  Resource,
  ResourceType,
  UpdateResourceRequest
} from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
const MAX_RANGE_DAYS = 62;
const TYPES: readonly ResourceType[] = ['room', 'equipment'];

function capacity(value: unknown): number {
  const number = positiveInt(value, 'capacity');
  if (number > 1000) throw new ValidationError('capacity must be at most 1000');
  return number;
}

// Public catalogue: active resources only. Staff can pass ?all=true to include
// inactive ones (RLS only shows those to staff).
router.get('/', optionalAuth, async (req, res: ApiResponse<DataResponse<Resource[]>>) => {
  const includeInactive = req.query.all === 'true';
  const role = req.auth?.role;
  if (includeInactive && role !== 'staff' && role !== 'admin') {
    return res.status(403).json({ error: 'Staff access required' });
  }

  const db = includeInactive ? req.auth!.db : publicDb;
  const { data, error } = await db.from('resources').select('*').order('type').order('name');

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

// ---------------------------------------------------------------- inventory (staff)

router.post('/', requireAuth, requireStaff, async (req, res: ApiResponse<DataResponse<Resource>>) => {
  const { db } = getAuth(req);

  let row: { name: string; type: ResourceType; capacity: number; description: string };
  try {
    const type = req.body?.type;
    if (!TYPES.includes(type)) throw new ValidationError('type must be room or equipment');
    row = {
      name: requiredString(req.body?.name, 'name', 120),
      type,
      capacity: capacity(req.body?.capacity),
      description: optionalText(req.body?.description, 'description', 1000) ?? ''
    };
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await db.from('resources').insert(row).select('*').single();
  if (error) return sendDbError(res, error);
  res.status(201).json({ data });
});

// Partial update. Resources are never deleted: set active=false to retire one
// while keeping its booking history.
router.patch('/:id', requireAuth, requireStaff, async (req, res: ApiResponse<DataResponse<Resource>>) => {
  const { db } = getAuth(req);

  let id: number;
  const changes: UpdateResourceRequest = {};
  try {
    id = positiveInt(req.params.id, 'resource id');
    if (req.body?.name !== undefined) changes.name = requiredString(req.body.name, 'name', 120);
    if (req.body?.capacity !== undefined) changes.capacity = capacity(req.body.capacity);
    changes.description = optionalText(req.body?.description, 'description', 1000);
    changes.active = optionalBoolean(req.body?.active, 'active');
    if (Object.values(changes).every((v) => v === undefined)) throw new ValidationError('Nothing to update');
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await db.from('resources').update(changes).eq('id', id).select('*').single();
  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
