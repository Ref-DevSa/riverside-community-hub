import { supabase } from './supabase';
import type {
  ApiError,
  AvailabilityResponse,
  BookingStatus,
  BookingWithResource,
  Campaign,
  CreateBookingRequest,
  CreateDonationRequest,
  CreateDonationResponse,
  DashboardSummary,
  DataResponse,
  MarkAllReadResponse,
  MemberListItem,
  Notification,
  NotificationsResponse,
  PagedResponse,
  Profile,
  RenewMembershipRequest,
  Resource,
  StaffBookingStatus,
  UpdateBookingStatusRequest,
  UpdateProfileRequest
} from '../types';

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

  const body: unknown = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error((body as Partial<ApiError>).error || 'Request failed');
  }

  return body as T;
}

/** JSON body typed against the shared request contract. */
function json<T>(method: 'POST' | 'PATCH', payload: T): RequestInit {
  return { method, body: JSON.stringify(payload) };
}

export const api = {
  resources: () => request<DataResponse<Resource[]>>('/resources'),
  resource: (id: number) => request<DataResponse<Resource>>(`/resources/${id}`),
  availability: (resourceId: number, from?: string, to?: string) => {
    const query = new URLSearchParams();
    if (from) query.set('from', from);
    if (to) query.set('to', to);
    return request<AvailabilityResponse>(`/resources/${resourceId}/availability?${query}`);
  },
  campaigns: () => request<DataResponse<Campaign[]>>('/campaigns'),
  bookings: (options: { page?: number; limit?: number; mine?: boolean; status?: BookingStatus } = {}) => {
    const query = new URLSearchParams({ page: String(options.page ?? 1) });
    if (options.limit) query.set('limit', String(options.limit));
    if (options.mine) query.set('mine', 'true');
    if (options.status) query.set('status', options.status);
    return request<PagedResponse<BookingWithResource>>(`/bookings?${query}`);
  },
  cancelBooking: (id: number) =>
    request<DataResponse<BookingWithResource>>(`/bookings/${id}/cancel`, { method: 'PATCH' }),
  createBooking: (payload: CreateBookingRequest) =>
    request<DataResponse<BookingWithResource>>('/bookings', json('POST', payload)),
  updateBookingStatus: (id: number, status: StaffBookingStatus) =>
    request<DataResponse<BookingWithResource>>(
      `/bookings/${id}/status`,
      json<UpdateBookingStatusRequest>('PATCH', { status })
    ),
  members: (search = '') =>
    request<PagedResponse<MemberListItem>>(`/members?search=${encodeURIComponent(search)}`),
  donation: (payload: CreateDonationRequest) =>
    request<DataResponse<CreateDonationResponse>>('/donations', json('POST', payload)),
  notifications: () => request<NotificationsResponse>('/notifications'),
  markNotificationRead: (id: number) =>
    request<DataResponse<Notification>>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    request<DataResponse<MarkAllReadResponse>>('/notifications/read-all', { method: 'PATCH' }),
  profile: () => request<DataResponse<Profile>>('/profile/me'),
  updateProfile: (payload: UpdateProfileRequest) =>
    request<DataResponse<Profile>>('/profile/me', json('PATCH', payload)),
  renewMembership: (memberId: string, payload: RenewMembershipRequest) =>
    request<DataResponse<MemberListItem>>(`/members/${memberId}/renew`, json('POST', payload)),
  dashboard: () => request<DataResponse<DashboardSummary>>('/dashboard/summary')
};
