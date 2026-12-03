-- Security hardening for Riverside Community Hub.
--
-- Fixes found in review:
--   1. Members could promote themselves to admin (profiles update policy had no column guard).
--   2. Members could approve their own bookings (bookings update policy had no column guard).
--   3. Donations could be attributed to any user, staff could read individual donations,
--      and campaign progress never changed.
--   4. Availability needed a public view of busy slots that hides member ids.
--   5. Staff could insert notifications for anyone; notifications are now system-generated.
--   6. Dashboard totals were computed by downloading every donation row.
--
-- Rules for "who is calling" inside triggers:
--   is_end_user() is true for requests made with a user/anon JWT through the API.
--   The SQL editor, migrations and the service role are trusted and skip the guards.

create or replace function public.is_end_user()
returns boolean
language sql
stable
as $$
  select coalesce(auth.role(), '') in ('anon', 'authenticated');
$$;

-- ---------------------------------------------------------------------------
-- 1. Profiles: only admins change role, tier, join date or account email.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add constraint profiles_full_name_length check (char_length(full_name) <= 120),
  add constraint profiles_phone_length check (phone is null or char_length(phone) <= 30);

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_end_user() then
    return new;
  end if;

  if new.id <> old.id then
    raise exception 'Profile id cannot change' using errcode = '42501';
  end if;

  if public.is_admin() then
    if new.id = auth.uid() and new.role <> old.role then
      raise exception 'Admins cannot change their own role' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.role <> old.role
     or new.membership_tier <> old.membership_tier
     or new.joined_at <> old.joined_at
     or new.contact_email is distinct from old.contact_email then
    raise exception 'Only an admin can change role, membership tier, join date or account email'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger profiles_guard_update
before update on public.profiles
for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- 2. Bookings: members create pending requests and may only cancel their own
--    upcoming bookings; staff move bookings through the approval workflow.
-- ---------------------------------------------------------------------------

drop policy bookings_member_insert on public.bookings;

create policy bookings_member_insert
on public.bookings for insert
to authenticated
with check (
  member_id = auth.uid()
  and status = 'pending'
  and exists (
    select 1 from public.resources r
    where r.id = resource_id and r.active
  )
);

create or replace function public.guard_booking_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_end_user() then
    return new;
  end if;

  if new.id <> old.id
     or new.resource_id <> old.resource_id
     or new.member_id <> old.member_id
     or new.start_time <> old.start_time
     or new.end_time <> old.end_time
     or new.created_at <> old.created_at then
    raise exception 'Only the booking status can be changed' using errcode = '42501';
  end if;

  if new.status = old.status then
    return new;
  end if;

  if public.is_staff_or_admin() then
    if not (
      (old.status = 'pending' and new.status in ('approved', 'rejected', 'cancelled'))
      or (old.status = 'approved' and new.status = 'cancelled')
    ) then
      raise exception 'A % booking cannot be changed to %', old.status, new.status
        using errcode = '22023';
    end if;
    return new;
  end if;

  if not (
    new.status = 'cancelled'
    and old.status in ('pending', 'approved')
    and old.start_time > now()
  ) then
    raise exception 'Members can only cancel their own upcoming bookings' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger bookings_guard_update
before update on public.bookings
for each row execute function public.guard_booking_update();

-- Notifications are written by the database when a booking's status changes,
-- so the member is told even if the API process fails after the update.
create or replace function public.notify_booking_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  resource_name text;
begin
  if new.status is distinct from old.status
     and auth.uid() is distinct from new.member_id then
    select name into resource_name from public.resources where id = new.resource_id;

    insert into public.notifications (user_id, message)
    values (
      new.member_id,
      format(
        'Your booking for %s on %s is now %s.',
        coalesce(resource_name, 'a resource'),
        to_char(new.start_time at time zone 'Africa/Johannesburg', 'DD Mon YYYY HH24:MI'),
        new.status
      )
    );
  end if;
  return null;
end;
$$;

create trigger bookings_notify_status
after update of status on public.bookings
for each row execute function public.notify_booking_status();

drop policy notifications_staff_insert on public.notifications;
drop policy notifications_own_read on public.notifications;

create policy notifications_own_read
on public.notifications for select
to authenticated
using (user_id = auth.uid());

-- Public availability: busy slots for one resource, never who booked them.
create or replace function public.resource_busy_slots(
  p_resource_id bigint,
  p_from timestamptz,
  p_to timestamptz
)
returns table (start_time timestamptz, end_time timestamptz, status public.booking_status)
language sql
stable
security definer
set search_path = public
as $$
  select b.start_time, b.end_time, b.status
  from public.bookings b
  join public.resources r on r.id = b.resource_id and r.active
  where b.resource_id = p_resource_id
    and b.status in ('pending', 'approved')
    and b.start_time < p_to
    and b.end_time > p_from
    and p_to > p_from
    and p_to - p_from <= interval '62 days'
  order by b.start_time;
$$;

revoke all on function public.resource_busy_slots(bigint, timestamptz, timestamptz) from public;
grant execute on function public.resource_busy_slots(bigint, timestamptz, timestamptz) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Donations: linked to a campaign row, donor cannot be spoofed, only admins
--    see individual donations, and campaign totals stay in sync.
-- ---------------------------------------------------------------------------

alter table public.donations
  add column campaign_id bigint references public.campaigns(id) on delete restrict;

-- Existing free-text campaign names with no matching campaign become inactive campaigns.
insert into public.campaigns (title, goal_amount, current_amount, active)
select d.campaign, greatest(sum(d.amount), 1), 0, false
from public.donations d
where not exists (select 1 from public.campaigns c where c.title = d.campaign)
group by d.campaign;

update public.donations d
set campaign_id = c.id
from public.campaigns c
where c.title = d.campaign
  and d.campaign_id is null;

alter table public.donations
  alter column campaign_id set not null,
  drop column campaign,
  add constraint donations_amount_max check (amount <= 1000000);

create index donations_campaign_id_idx on public.donations(campaign_id);
create index donations_donor_id_idx on public.donations(donor_id);

drop policy donations_public_insert on public.donations;
drop policy donations_staff_read on public.donations;

create policy donations_public_insert
on public.donations for insert
to anon, authenticated
with check (
  amount > 0
  and (donor_id is null or donor_id = auth.uid())
  and exists (
    select 1 from public.campaigns c
    where c.id = campaign_id and c.active
  )
);

create policy donations_read
on public.donations for select
to authenticated
using (donor_id = auth.uid() or public.is_admin());

create or replace function public.apply_donation_to_campaign()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Incremental updates take a row lock on the campaign, so concurrent
  -- donations cannot overwrite each other's totals.
  if tg_op in ('UPDATE', 'DELETE') then
    update public.campaigns
    set current_amount = greatest(current_amount - old.amount, 0)
    where id = old.campaign_id;
  end if;

  if tg_op in ('INSERT', 'UPDATE') then
    update public.campaigns
    set current_amount = current_amount + new.amount
    where id = new.campaign_id;
  end if;

  return null;
end;
$$;

create trigger donations_apply_to_campaign
after insert or update of amount, campaign_id or delete on public.donations
for each row execute function public.apply_donation_to_campaign();

-- Bring stored totals in line with the donations already recorded.
update public.campaigns c
set current_amount = coalesce(
  (select sum(d.amount) from public.donations d where d.campaign_id = c.id),
  0
);

-- ---------------------------------------------------------------------------
-- 4. Dashboard summary computed in the database (no unbounded row downloads).
--    Staff see operational numbers; donation totals are admin-only.
-- ---------------------------------------------------------------------------

create or replace function public.dashboard_summary()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  month_start timestamptz := date_trunc('month', now() at time zone 'Africa/Johannesburg')
                             at time zone 'Africa/Johannesburg';
  month_end timestamptz := (date_trunc('month', now() at time zone 'Africa/Johannesburg')
                            + interval '1 month') at time zone 'Africa/Johannesburg';
  admin boolean := public.is_admin();
begin
  if not public.is_staff_or_admin() then
    raise exception 'Staff access required' using errcode = '42501';
  end if;

  return json_build_object(
    'activeMembers', (select count(*) from public.profiles where role = 'member'),
    'pendingBookings', (select count(*) from public.bookings where status = 'pending'),
    'bookingsThisMonth', (
      select count(*) from public.bookings
      where status in ('pending', 'approved')
        and start_time >= month_start
        and start_time < month_end
    ),
    'totalDonations', case when admin
      then (select coalesce(sum(amount), 0) from public.donations)
      else null end,
    'donationCount', case when admin
      then (select count(*) from public.donations)
      else null end
  );
end;
$$;

revoke all on function public.dashboard_summary() from public;
grant execute on function public.dashboard_summary() to authenticated;
