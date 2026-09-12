export type AppRole = 'member' | 'staff' | 'admin';
export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface Profile {
  id: string;
  full_name: string;
  contact_email: string | null;
  phone: string | null;
  role: AppRole;
  membership_tier: 'free' | 'standard' | 'family';
  joined_at: string;
}

export interface Resource {
  id: number;
  name: string;
  type: 'room' | 'equipment';
  capacity: number;
  description: string;
  active: boolean;
}

export interface Booking {
  id: number;
  resource_id: number;
  member_id: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  created_at: string;
  resources?: Pick<Resource, 'name' | 'type'>;
}

export interface Campaign {
  id: number;
  title: string;
  goal_amount: number;
  current_amount: number;
  active: boolean;
}
