export type AppRole = 'member' | 'staff' | 'admin';
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface AuthenticatedRequest {
  userId?: string;
  role?: AppRole;
}
