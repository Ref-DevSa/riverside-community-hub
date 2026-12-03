import { Router } from 'express';
import { publicDb } from '../lib/supabase.js';
import {
  optionalBoolean,
  optionalText,
  positiveInt,
  requiredString,
  sendDbError,
  sendValidationError,
  ValidationError
} from '../lib/validation.js';
import { getAuth, optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js';
import type { DataResponse, Programme, UpdateProgrammeRequest } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();

// Public list of active programmes (landing page). Admins pass ?all=true to
// include inactive ones when configuring.
router.get('/', optionalAuth, async (req, res: ApiResponse<DataResponse<Programme[]>>) => {
  const includeInactive = req.query.all === 'true';
  if (includeInactive && req.auth?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  const db = includeInactive ? req.auth!.db : publicDb;
  const { data, error } = await db.from('programmes').select('*').order('active', { ascending: false }).order('title');

  if (error) return sendDbError(res, error);
  res.json({ data });
});

router.post('/', requireAuth, requireAdmin, async (req, res: ApiResponse<DataResponse<Programme>>) => {
  const { db } = getAuth(req);

  let row: { title: string; description: string; schedule: string };
  try {
    row = {
      title: requiredString(req.body?.title, 'title', 120),
      description: optionalText(req.body?.description, 'description', 1000) ?? '',
      schedule: optionalText(req.body?.schedule, 'schedule', 120) ?? ''
    };
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await db.from('programmes').insert(row).select('*').single();
  if (error) return sendDbError(res, error);
  res.status(201).json({ data });
});

router.patch('/:id', requireAuth, requireAdmin, async (req, res: ApiResponse<DataResponse<Programme>>) => {
  const { db } = getAuth(req);

  let id: number;
  const changes: UpdateProgrammeRequest = {};
  try {
    id = positiveInt(req.params.id, 'programme id');
    if (req.body?.title !== undefined) changes.title = requiredString(req.body.title, 'title', 120);
    changes.description = optionalText(req.body?.description, 'description', 1000);
    changes.schedule = optionalText(req.body?.schedule, 'schedule', 120);
    changes.active = optionalBoolean(req.body?.active, 'active');
    if (Object.values(changes).every((v) => v === undefined)) throw new ValidationError('Nothing to update');
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await db.from('programmes').update(changes).eq('id', id).select('*').single();
  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
