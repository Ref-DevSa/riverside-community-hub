import { Router } from 'express';
import { publicDb } from '../lib/supabase.js';
import { IMAGE_TYPES, MB, rawFile, readUpload } from '../lib/uploads.js';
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
import type { Database } from '../../../shared/database.types.js';
import type { ApiResponse } from '../types.js';

const router = Router();
const BUCKET = 'programme-images';

type ProgrammeRow = Database['public']['Tables']['programmes']['Row'];

/** Adds the public image URL. The bucket is public, so the URL needs no token. */
function withImage(row: ProgrammeRow): Programme {
  return {
    ...row,
    image_url: row.image_path ? publicDb.storage.from(BUCKET).getPublicUrl(row.image_path).data.publicUrl : null
  };
}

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
  res.json({ data: data.map(withImage) });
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
  res.status(201).json({ data: withImage(data) });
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
  res.json({ data: withImage(data) });
});

// ---------------------------------------------------------------- images (admin)

// Body: the image file itself (JPG, PNG or WebP, up to 2 MB), with its type in
// Content-Type. Each upload gets a new file name so browsers never show a stale
// cached image; the previous file is removed afterwards.
router.put('/:id/image', requireAuth, requireAdmin, rawFile(2 * MB), async (req, res: ApiResponse<DataResponse<Programme>>) => {
  const { db } = getAuth(req);

  let id: number;
  let upload: ReturnType<typeof readUpload<typeof IMAGE_TYPES>>;
  try {
    id = positiveInt(req.params.id, 'programme id');
    upload = readUpload(req.body, req.headers['content-type'], IMAGE_TYPES, 'Programme image');
  } catch (error) {
    return sendValidationError(res, error);
  }

  const current = await db.from('programmes').select('image_path').eq('id', id).single();
  if (current.error) return sendDbError(res, current.error);

  const path = `${id}/${Date.now()}.${upload.extension}`;
  const stored = await db.storage.from(BUCKET).upload(path, upload.bytes, { contentType: upload.type });
  if (stored.error) return res.status(400).json({ error: stored.error.message });

  const { data, error } = await db.from('programmes').update({ image_path: path }).eq('id', id).select('*').single();
  if (error) {
    await db.storage.from(BUCKET).remove([path]);
    return sendDbError(res, error);
  }
  if (current.data.image_path) await db.storage.from(BUCKET).remove([current.data.image_path]);

  res.json({ data: withImage(data) });
});

router.delete('/:id/image', requireAuth, requireAdmin, async (req, res: ApiResponse<DataResponse<Programme>>) => {
  const { db } = getAuth(req);

  let id: number;
  try {
    id = positiveInt(req.params.id, 'programme id');
  } catch (error) {
    return sendValidationError(res, error);
  }

  const current = await db.from('programmes').select('image_path').eq('id', id).single();
  if (current.error) return sendDbError(res, current.error);

  const { data, error } = await db.from('programmes').update({ image_path: null }).eq('id', id).select('*').single();
  if (error) return sendDbError(res, error);
  if (current.data.image_path) await db.storage.from(BUCKET).remove([current.data.image_path]);

  res.json({ data: withImage(data) });
});

export default router;
