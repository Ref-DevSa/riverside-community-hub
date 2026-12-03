import { Router } from 'express';
import { requiredString, sendDbError, sendValidationError, ValidationError } from '../lib/validation.js';
import { getAuth, requireAuth } from '../middleware/auth.js';
import type { DataResponse, Profile } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
router.use(requireAuth);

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

export default router;
