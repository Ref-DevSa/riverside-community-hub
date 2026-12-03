import { Router } from 'express';
import { DOCUMENT_TYPES, MB, rawFile, readUpload } from '../lib/uploads.js';
import { requiredString, sendDbError, sendValidationError, ValidationError } from '../lib/validation.js';
import { getAuth, requireAuth } from '../middleware/auth.js';
import type { DataResponse, Profile, SignedUrlResponse } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
router.use(requireAuth);

const ID_BUCKET = 'member-documents';
const SIGNED_URL_SECONDS = 60;

router.get('/me', async (req, res: ApiResponse<DataResponse<Profile>>) => {
  const { db, userId } = getAuth(req);

  const { data, error } = await db
    .from('profiles')
    .select('*,membership_status')
    .eq('id', userId)
    .single();

  if (error) return sendDbError(res, error);
  res.json({ data });
});

// Members may change their name and phone only; role and tier changes are
// rejected by the profiles_guard_update trigger.
router.patch('/me', async (req, res: ApiResponse<DataResponse<Profile>>) => {
  const { db, userId } = getAuth(req);

  let fullName: string;
  let phone: string | null;
  try {
    fullName = requiredString(req.body?.fullName, 'fullName', 120);
    const rawPhone = req.body?.phone;
    if (rawPhone !== undefined && rawPhone !== null && typeof rawPhone !== 'string') {
      throw new ValidationError('phone must be text');
    }
    phone = rawPhone?.trim() || null;
    if (phone && !/^[+0-9 ()-]{7,30}$/.test(phone)) {
      throw new ValidationError('phone must be a valid phone number');
    }
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await db
    .from('profiles')
    .update({ full_name: fullName, phone })
    .eq('id', userId)
    .select('*,membership_status')
    .single();

  if (error) return sendDbError(res, error);
  res.json({ data });
});

// ---------------------------------------------------------------- ID document

// Body: the file itself (JPG, PNG or PDF, up to 5 MB) with its type in
// Content-Type. Stored privately at "<member id>/id-document.<ext>"; uploading
// again replaces it.
router.put('/me/id-document', rawFile(5 * MB), async (req, res: ApiResponse<DataResponse<Profile>>) => {
  const { db, userId } = getAuth(req);

  let upload: ReturnType<typeof readUpload<typeof DOCUMENT_TYPES>>;
  try {
    upload = readUpload(req.body, req.headers['content-type'], DOCUMENT_TYPES, 'ID document');
  } catch (error) {
    return sendValidationError(res, error);
  }

  const current = await db.from('profiles').select('id_document_path').eq('id', userId).single();
  if (current.error) return sendDbError(res, current.error);

  const path = `${userId}/id-document.${upload.extension}`;
  const stored = await db.storage.from(ID_BUCKET).upload(path, upload.bytes, { contentType: upload.type, upsert: true });
  if (stored.error) return res.status(400).json({ error: stored.error.message });

  const { data, error } = await db
    .from('profiles')
    .update({ id_document_path: path, id_document_uploaded_at: new Date().toISOString() })
    .eq('id', userId)
    .select('*,membership_status')
    .single();
  if (error) return sendDbError(res, error);

  // A previous upload with another file type (e.g. PDF replaced by JPG).
  if (current.data.id_document_path && current.data.id_document_path !== path) {
    await db.storage.from(ID_BUCKET).remove([current.data.id_document_path]);
  }
  res.json({ data });
});

router.get('/me/id-document', async (req, res: ApiResponse<DataResponse<SignedUrlResponse>>) => {
  const { db, userId } = getAuth(req);

  const { data: profile, error } = await db.from('profiles').select('id_document_path').eq('id', userId).single();
  if (error) return sendDbError(res, error);
  if (!profile.id_document_path) return res.status(404).json({ error: 'You have not uploaded an ID document' });

  const signed = await db.storage.from(ID_BUCKET).createSignedUrl(profile.id_document_path, SIGNED_URL_SECONDS);
  if (signed.error) return res.status(404).json({ error: 'ID document not found' });
  res.json({ data: { url: signed.data.signedUrl, expiresIn: SIGNED_URL_SECONDS } });
});

router.delete('/me/id-document', async (req, res: ApiResponse<DataResponse<Profile>>) => {
  const { db, userId } = getAuth(req);

  const current = await db.from('profiles').select('id_document_path').eq('id', userId).single();
  if (current.error) return sendDbError(res, current.error);
  if (current.data.id_document_path) {
    const removed = await db.storage.from(ID_BUCKET).remove([current.data.id_document_path]);
    if (removed.error) return res.status(400).json({ error: removed.error.message });
  }

  const { data, error } = await db
    .from('profiles')
    .update({ id_document_path: null, id_document_uploaded_at: null })
    .eq('id', userId)
    .select('*,membership_status')
    .single();
  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
