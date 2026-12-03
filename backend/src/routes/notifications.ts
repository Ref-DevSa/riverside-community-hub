import { Router } from 'express';
import { positiveInt, sendDbError, sendValidationError } from '../lib/validation.js';
import { getAuth, requireAuth } from '../middleware/auth.js';
import type { DataResponse, MarkAllReadResponse, Notification, NotificationsResponse } from '../../../shared/api.js';
import type { ApiResponse } from '../types.js';

const router = Router();
router.use(requireAuth);

// RLS limits rows to the caller's own notifications.
router.get('/', async (req, res: ApiResponse<NotificationsResponse>) => {
  const { db } = getAuth(req);

  const [list, unread] = await Promise.all([
    db.from('notifications').select('*').order('created_at', { ascending: false }).limit(20),
    db.from('notifications').select('id', { count: 'exact', head: true }).eq('read', false)
  ]);

  if (list.error) return sendDbError(res, list.error);
  if (unread.error) return sendDbError(res, unread.error);
  res.json({ data: list.data, unread: unread.count ?? 0 });
});

router.patch('/read-all', async (req, res: ApiResponse<DataResponse<MarkAllReadResponse>>) => {
  const { db, userId } = getAuth(req);

  const { data, error } = await db
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false)
    .select('id');

  if (error) return sendDbError(res, error);
  res.json({ data: { updated: data.length } });
});

router.patch('/:id/read', async (req, res: ApiResponse<DataResponse<Notification>>) => {
  const { db } = getAuth(req);

  let id: number;
  try {
    id = positiveInt(req.params.id, 'notification id');
  } catch (error) {
    return sendValidationError(res, error);
  }

  const { data, error } = await db
    .from('notifications')
    .update({ read: true })
    .eq('id', id)
    .select('*')
    .single();

  if (error) return sendDbError(res, error);
  res.json({ data });
});

export default router;
