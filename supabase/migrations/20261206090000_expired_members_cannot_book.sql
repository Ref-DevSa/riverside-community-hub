-- Members whose membership has expired cannot request new bookings.
-- Their existing bookings are kept, and they can book again as soon as an admin
-- renews the membership. Staff and admin accounts are not affected.
-- Checked in the database so the rule holds however the request arrives.

create or replace function public.guard_booking_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_end_user() then
    return new;
  end if;

  if exists (
    select 1 from public.profiles p
    where p.id = new.member_id
      and p.role = 'member'
      and p.membership_expires_at <= now()
  ) then
    raise exception 'Your membership has expired. Please renew it at the front desk before booking.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger bookings_guard_membership
before insert on public.bookings
for each row execute function public.guard_booking_membership();
