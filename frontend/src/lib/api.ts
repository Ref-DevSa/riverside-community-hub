import { supabase } from './supabase';
import type {
  AppRole,
  ApiError,
  AvailabilityResponse,
  BookingStatus,
  BookingWithResource,
  Campaign,
  CreateBookingRequest,
  CreateProgrammeRequest,
  CreateResourceRequest,
  CreateDonationRequest,
  CreateDonationResponse,
  DashboardSummary,
  DataResponse,
  DonationRecord,
  MarkAllReadResponse,
  MemberListItem,
  MembershipStatus,
  MembershipTier,
  Notification,
  NotificationsResponse,
  PagedResponse,
  Profile,
  Programme,
  RenewMembershipRequest,
  Resource,
  SignedUrlResponse,
  StaffBookingStatus,
  UpdateBookingStatusRequest,
  UpdateProfileRequest,
  UpdateProgrammeRequest,
  UpdateResourceRequest,
  UpdateRoleRequest
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function authorisedFetch(path: string, options: RequestInit = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await authorisedFetch(path, options);
  const body: unknown = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error((body as Partial<ApiError>).error || 'Request failed');
  }

  return body as T;
}

/** Sends a file as the raw request body; the server reads its type from Content-Type. */
function upload<T>(path: string, file: File): Promise<T> {
  return request<T>(path, { method: 'PUT', body: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } });
}

/** JSON body typed against the shared request contract. */
function json<T>(method: 'POST' | 'PATCH', payload: T): RequestInit {
  return { method, body: JSON.stringify(payload) };
}

export const api = {
  resources: (options: { all?: boolean } = {}) =>
    request<DataResponse<Resource[]>>(options.all ? '/resources?all=true' : '/resources'),
  createResource: (payload: CreateResourceRequest) =>
    request<DataResponse<Resource>>('/resources', json('POST', payload)),
  updateResource: (id: number, payload: UpdateResourceRequest) =>
    request<DataResponse<Resource>>(`/resources/${id}`, json('PATCH', payload)),
  programmes: (options: { all?: boolean } = {}) =>
    request<DataResponse<Programme[]>>(options.all ? '/programmes?all=true' : '/programmes'),
  createProgramme: (payload: CreateProgrammeRequest) =>
    request<DataResponse<Programme>>('/programmes', json('POST', payload)),
  updateProgramme: (id: number, payload: UpdateProgrammeRequest) =>
    request<DataResponse<Programme>>(`/programmes/${id}`, json('PATCH', payload)),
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
  members: (
    filters: { search?: string; tier?: MembershipTier; status?: MembershipStatus; role?: AppRole; page?: number; limit?: number } = {}
  ) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== '') query.set(key, String(value));
    return request<PagedResponse<MemberListItem>>(`/members?${query}`);
  },
  updateRole: (memberId: string, role: AppRole) =>
    request<DataResponse<MemberListItem>>(`/members/${memberId}/role`, json<UpdateRoleRequest>('PATCH', { role })),
  donations: (page = 1, limit = 20) => request<PagedResponse<DonationRecord>>(`/donations?page=${page}&limit=${limit}`),
  /** Downloads the CSV with the user's token (a plain link could not send it). */
  downloadDonationsCsv: async () => {
    const response = await authorisedFetch('/donations/export.csv');
    if (!response.ok) throw new Error('Could not export donations');
    const blob = await response.blob();
    const name = response.headers.get('Content-Disposition')?.match(/filename="?([^"]+)"?/)?.[1] ?? 'donations.csv';
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    link.click();
    URL.revokeObjectURL(url);
  },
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
  dashboard: () => request<DataResponse<DashboardSummary>>('/dashboard/summary'),
  uploadProgrammeImage: (id: number, file: File) => upload<DataResponse<Programme>>(`/programmes/${id}/image`, file),
  removeProgrammeImage: (id: number) => request<DataResponse<Programme>>(`/programmes/${id}/image`, { method: 'DELETE' }),
  uploadIdDocument: (file: File) => upload<DataResponse<Profile>>('/profile/me/id-document', file),
  removeIdDocument: () => request<DataResponse<Profile>>('/profile/me/id-document', { method: 'DELETE' }),
  idDocumentLink: () => request<DataResponse<SignedUrlResponse>>('/profile/me/id-document'),
  memberIdDocumentLink: (memberId: string) => request<DataResponse<SignedUrlResponse>>(`/members/${memberId}/id-document`)
};
