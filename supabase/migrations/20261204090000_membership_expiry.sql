-- Membership expiry and manual admin renewal (brief 5.1).
--
-- Every membership runs for a fixed term. Its status is computed from the
-- expiry date on read, so "expiring soon" (30 days out) can never go stale.
-- There is no payment gateway: an admin renews a membership manually.

create type public.membership_status as enum ('active', 'expiring_soon', 'expired');

alter table public.profiles
  add column membership_expires_at timestamptz;

-- Existing members get one year from the day they joined.
update public.profiles
set membership_expires_at = joined_at + interval '1 year'
where membership_expires_at is null;

alter table public.profiles
  alter column membership_expires_at set not null,
  alter column membership_expires_at set default (now() + interval '1 year');

create index profiles_membership_expires_at_idx on public.profiles(membership_expires_at);

-- Computed field: PostgREST exposes it as profiles.membership_status, so the API
-- can select and filter on it like a column.
create or replace function public.membership_status(p public.profiles)
returns public.membership_status
language sql
stable
set search_path = public
as $$
  select case
    when p.membership_expires_at <= now() then 'expired'::public.membership_status
    when p.membership_expires_at <= now() + interval '30 days' then 'expiring_soon'::public.membership_status
    else 'active'::public.membership_status
  end;
$$;

-- Members still cannot change their own expiry date (or role, tier, join date, email).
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
     or new.membership_expires_at <> old.membership_expires_at
     or new.contact_email is distinct from old.contact_email then
    raise exception 'Only an admin can change role, membership tier, expiry, join date or account email'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

-- Optional phone number given at signup is stored on the profile.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  signup_phone text := nullif(trim(new.raw_user_meta_data->>'phone'), '');
begin
  insert into public.profiles (id, full_name, contact_email, phone)
  values (
    new.id,
    left(coalesce(trim(new.raw_user_meta_data->>'full_name'), ''), 120),
    new.email,
    case when signup_phone ~ '^[+0-9 ()-]{7,30}$' then signup_phone else null end
  );
  return new;
end;
$$;

-- Manual renewal by an admin. Extends from today if the membership has lapsed,
-- otherwise from the current expiry date, and tells the member.
create or replace function public.renew_membership(
  p_member_id uuid,
  p_tier public.membership_tier,
  p_months integer
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  renewed public.profiles;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if p_months is null or p_months < 1 or p_months > 36 then
    raise exception 'Renewal must be between 1 and 36 months' using errcode = '22023';
  end if;

  update public.profiles
  set membership_tier = p_tier,
      membership_expires_at = greatest(membership_expires_at, now()) + make_interval(months => p_months)
  where id = p_member_id
  returning * into renewed;

  if renewed.id is null then
    raise exception 'Member not found' using errcode = 'P0002';
  end if;

  insert into public.notifications (user_id, message)
  values (
    renewed.id,
    format(
      'Your %s membership has been renewed until %s.',
      initcap(renewed.membership_tier::text),
      to_char(renewed.membership_expires_at at time zone 'Africa/Johannesburg', 'DD Mon YYYY')
    )
  );

  return renewed;
end;
$$;

revoke all on function public.renew_membership(uuid, public.membership_tier, integer) from public;
grant execute on function public.renew_membership(uuid, public.membership_tier, integer) to authenticated;

-- Dashboard: "active members" now means members whose membership has not expired.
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
    'activeMembers', (
      select count(*) from public.profiles
      where role = 'member' and membership_expires_at > now()
    ),
    'expiringSoon', (
      select count(*) from public.profiles
      where role = 'member'
        and membership_expires_at > now()
        and membership_expires_at <= now() + interval '30 days'
    ),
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
