-- Membership expiry, status flag and admin renewal tests.
begin;
create extension if not exists pgtap with schema extensions;

select plan(24);

-- Exact member counts below: start without any existing profiles (rolled back at the end).
truncate public.notifications;
delete from public.profiles;

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'm1@test.local', 'authenticated', 'authenticated', '{"full_name":"Member One","phone":"082 555 0101"}'),
  ('22222222-2222-2222-2222-222222222222', 'm2@test.local', 'authenticated', 'authenticated', '{"full_name":"Member Two","phone":"not a phone"}'),
  ('33333333-3333-3333-3333-333333333333', 'm3@test.local', 'authenticated', 'authenticated', '{"full_name":"Member Three"}'),
  ('44444444-4444-4444-4444-444444444444', 'admin@test.local', 'authenticated', 'authenticated', '{"full_name":"Admin User"}'),
  ('55555555-5555-5555-5555-555555555555', 'staff@test.local', 'authenticated', 'authenticated', '{"full_name":"Staff User"}');

update public.profiles set role = 'admin' where id = '44444444-4444-4444-4444-444444444444';
update public.profiles set role = 'staff' where id = '55555555-5555-5555-5555-555555555555';

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- ---------------------------------------------------------------- signup defaults
select ok(
  (select membership_expires_at between now() + interval '364 days' and now() + interval '366 days'
   from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'new members get a one-year membership'
);
select is(
  (select phone from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  '082 555 0101', 'phone given at signup is saved'
);
select is(
  (select phone from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  null, 'invalid phone at signup is ignored'
);

-- ---------------------------------------------------------------- status flag
update public.profiles set membership_expires_at = now() - interval '1 day'   where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set membership_expires_at = now() + interval '10 days' where id = '22222222-2222-2222-2222-222222222222';
update public.profiles set membership_expires_at = now() + interval '90 days' where id = '33333333-3333-3333-3333-333333333333';

select is(
  (select public.membership_status(p) from public.profiles p where id = '11111111-1111-1111-1111-111111111111'),
  'expired'::public.membership_status, 'past expiry date is expired'
);
select is(
  (select public.membership_status(p) from public.profiles p where id = '22222222-2222-2222-2222-222222222222'),
  'expiring_soon'::public.membership_status, 'expiry within 30 days is expiring soon'
);
select is(
  (select public.membership_status(p) from public.profiles p where id = '33333333-3333-3333-3333-333333333333'),
  'active'::public.membership_status, 'expiry more than 30 days away is active'
);

-- ---------------------------------------------------------------- member restrictions
select pg_temp.login('11111111-1111-1111-1111-111111111111');

select throws_ok(
  $$ update public.profiles set membership_expires_at = now() + interval '5 years' where id = auth.uid() $$,
  '42501', null, 'member cannot extend their own membership'
);
select throws_ok(
  $$ select public.renew_membership(auth.uid(), 'family', 12) $$,
  '42501', null, 'member cannot call renew_membership'
);
select throws_ok(
  $$ insert into public.bookings (resource_id, member_id, start_time, end_time)
     select id, auth.uid(), now() + interval '2 days', now() + interval '2 days 1 hour'
     from public.resources where name = 'Meeting Room' $$,
  '42501', 'Your membership has expired. Please renew it at the front desk before booking.',
  'expired member cannot request a booking'
);

select pg_temp.login('22222222-2222-2222-2222-222222222222');
select lives_ok(
  $$ insert into public.bookings (resource_id, member_id, start_time, end_time)
     select id, auth.uid(), now() + interval '3 days', now() + interval '3 days 1 hour'
     from public.resources where name = 'Meeting Room' $$,
  'member expiring soon can still book'
);

select pg_temp.login('55555555-5555-5555-5555-555555555555');
select throws_ok(
  $$ select public.renew_membership('11111111-1111-1111-1111-111111111111', 'standard', 12) $$,
  '42501', null, 'staff cannot renew memberships'
);
select is(
  ((public.dashboard_summary())->>'activeMembers')::int,
  2, 'active members excludes the expired member'
);
select is(
  ((public.dashboard_summary())->>'expiringSoon')::int,
  1, 'dashboard counts members expiring soon'
);

-- ---------------------------------------------------------------- admin renewal
select pg_temp.login('44444444-4444-4444-4444-444444444444');

select lives_ok(
  $$ select public.renew_membership('11111111-1111-1111-1111-111111111111', 'standard', 12) $$,
  'admin can renew a membership'
);
select ok(
  (select membership_expires_at between now() + interval '11 months 28 days' and now() + interval '12 months 1 day'
   from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'lapsed membership is renewed from today'
);
select is(
  (select membership_tier from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'standard'::public.membership_tier, 'renewal sets the tier'
);
select is(
  (select public.membership_status(p) from public.profiles p where id = '11111111-1111-1111-1111-111111111111'),
  'active'::public.membership_status, 'renewed membership is active again'
);

select pg_temp.login('11111111-1111-1111-1111-111111111111');
select lives_ok(
  $$ insert into public.bookings (resource_id, member_id, start_time, end_time)
     select id, auth.uid(), now() + interval '4 days', now() + interval '4 days 1 hour'
     from public.resources where name = 'Meeting Room' $$,
  'renewed member can book again'
);

-- Test setup as the database owner (not an end user).
reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set membership_expires_at = now() - interval '1 day' where id = '55555555-5555-5555-5555-555555555555';
select pg_temp.login('55555555-5555-5555-5555-555555555555');
select lives_ok(
  $$ insert into public.bookings (resource_id, member_id, start_time, end_time)
     select id, auth.uid(), now() + interval '5 days', now() + interval '5 days 1 hour'
     from public.resources where name = 'Meeting Room' $$,
  'staff accounts are not blocked by their own expiry date'
);
select pg_temp.login('44444444-4444-4444-4444-444444444444');

select lives_ok(
  $$ select public.renew_membership('22222222-2222-2222-2222-222222222222', 'family', 6) $$,
  'admin can renew a membership that has not lapsed'
);
select ok(
  (select membership_expires_at between now() + interval '10 days' + interval '6 months' - interval '1 minute'
                                    and now() + interval '10 days' + interval '6 months' + interval '1 minute'
   from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'active membership is extended from its current expiry date'
);

select throws_ok(
  $$ select public.renew_membership('33333333-3333-3333-3333-333333333333', 'standard', 0) $$,
  '22023', null, 'renewal length must be at least one month'
);
select throws_ok(
  $$ select public.renew_membership('99999999-9999-9999-9999-999999999999', 'standard', 12) $$,
  'P0002', null, 'renewing an unknown member fails'
);

select pg_temp.login('11111111-1111-1111-1111-111111111111');
select is(
  (select count(*)::int from public.notifications where message like 'Your Standard membership has been renewed until %'),
  1, 'member is notified of the renewal'
);

select * from finish();
rollback;
