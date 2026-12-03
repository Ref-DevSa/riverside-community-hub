import { supabase } from './supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.error || 'Request failed');
  }

  return body as T;
}

export const api = {
  resources: () => request<{ data: import('../types').Resource[] }>('/resources'),
  campaigns: () => request<{ data: import('../types').Campaign[] }>('/campaigns'),
  bookings: (page = 1) => request<{ data: import('../types').Booking[]; total: number }>(`/bookings?page=${page}`),
  createBooking: (payload: { resourceId: number; startTime: string; endTime: string }) =>
    request('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  updateBookingStatus: (id: number, status: string) =>
    request(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  members: (search = '') =>
    request<{ data: import('../types').Profile[]; total: number }>(`/members?search=${encodeURIComponent(search)}`),
  donation: (payload: { amount: number; campaignId: number; recurringPledge: boolean }) =>
    request('/donations', { method: 'POST', body: JSON.stringify(payload) }),
  notifications: () => request<{ data: { id: number; message: string; read: boolean; created_at: string }[] }>('/notifications'),
  profile: () => request<{ data: import('../types').Profile }>('/profile/me'),
  dashboard: () => request<{ data: { activeMembers: number; pendingBookings: number; bookingsThisMonth: number; totalDonations: number | null; donationCount: number | null } }>('/dashboard/summary')
};
