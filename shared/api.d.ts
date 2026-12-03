// API contract shared by the Express backend and the React frontend.
// Row shapes come from the generated database types, so a schema change that
// breaks the contract fails the build in both apps.
import type { Database } from './database.types.js';

type PublicSchema = Database['public'];
type Row<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];

// ---------------------------------------------------------------- enums
export type AppRole = PublicSchema['Enums']['app_role'];
export type MembershipTier = PublicSchema['Enums']['membership_tier'];
export type ResourceType = PublicSchema['Enums']['resource_type'];
export type BookingStatus = PublicSchema['Enums']['booking_status'];
/** Computed from membership_expires_at: expiring_soon means within 30 days. */
export type MembershipStatus = PublicSchema['Enums']['membership_status'];
/** Statuses staff can move a booking to. */
export type StaffBookingStatus = Exclude<BookingStatus, 'pending'>;

// ---------------------------------------------------------------- entities
export type Profile = Row<'profiles'>;
export type Resource = Row<'resources'>;
export type Campaign = Row<'campaigns'>;
export type Notification = Row<'notifications'>;
export type Booking = Row<'bookings'>;
/** A programme row plus the public URL of its image (null when it has none). */
export type Programme = Row<'programmes'> & { image_url: string | null };

/** A booking with its resource and the member who made it (staff see all members). */
export type BookingWithResource = Booking & {
  resources: Pick<Resource, 'name' | 'type'> | null;
  profiles: Pick<Profile, 'full_name' | 'contact_email'> | null;
};

/** A taken time slot. Deliberately has no member id. */
export type BusySlot = PublicSchema['Functions']['resource_busy_slots']['Returns'][number];

export type MemberListItem = Pick<
  Profile,
  | 'id'
  | 'full_name'
  | 'contact_email'
  | 'phone'
  | 'role'
  | 'membership_tier'
  | 'joined_at'
  | 'membership_expires_at'
  | 'membership_status'
  | 'id_document_uploaded_at'
>;

export type DonationRecord = Pick<
  Row<'donations'>,
  'id' | 'amount' | 'recurring_pledge' | 'created_at' | 'donor_id'
> & {
  campaigns: Pick<Campaign, 'title'> | null;
  profiles: Pick<Profile, 'full_name'> | null;
};

export interface DashboardSummary {
  /** Members whose membership has not expired. */
  activeMembers: number;
  /** Members whose membership expires within 30 days. */
  expiringSoon: number;
  pendingBookings: number;
  bookingsThisMonth: number;
  /** Pending + approved bookings this month, per active resource. */
  bookingsByResource: { name: string; count: number }[];
  /** null unless the caller is an admin. */
  totalDonations: number | null;
  /** null unless the caller is an admin. */
  donationCount: number | null;
}

// ---------------------------------------------------------------- envelopes
export interface ApiError {
  error: string;
}

export interface DataResponse<T> {
  data: T;
}

export interface PagedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface AvailabilityResponse extends DataResponse<BusySlot[]> {
  from: string;
  to: string;
}

export interface NotificationsResponse extends DataResponse<Notification[]> {
  /** Unread notifications in total, not just in this page. */
  unread: number;
}

export interface MarkAllReadResponse {
  updated: number;
}

/** A short-lived link to a private file (member ID documents). */
export interface SignedUrlResponse {
  url: string;
  /** Seconds until the link stops working. */
  expiresIn: number;
}

export interface HealthResponse {
  status: 'ok';
  service: string;
}

// ---------------------------------------------------------------- requests
export interface CreateBookingRequest {
  resourceId: number;
  /** ISO 8601 timestamp. */
  startTime: string;
  /** ISO 8601 timestamp. */
  endTime: string;
}

export interface UpdateBookingStatusRequest {
  status: StaffBookingStatus;
}

export interface CreateDonationRequest {
  amount: number;
  campaignId: number;
  recurringPledge?: boolean;
}

export interface CreateDonationResponse {
  amount: number;
  campaignId: number;
  recurringPledge: boolean;
}

export interface RenewMembershipRequest {
  tier: MembershipTier;
  /** 1 to 36. Extends from today if lapsed, otherwise from the current expiry. */
  months: number;
}

export interface CreateResourceRequest {
  name: string;
  type: ResourceType;
  capacity: number;
  description?: string;
}

export type UpdateResourceRequest = Partial<Omit<CreateResourceRequest, 'type'>> & { active?: boolean };

export interface CreateProgrammeRequest {
  title: string;
  description?: string;
  schedule?: string;
}

export type UpdateProgrammeRequest = Partial<CreateProgrammeRequest> & { active?: boolean };

export interface UpdateRoleRequest {
  role: AppRole;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone?: string | null;
}
