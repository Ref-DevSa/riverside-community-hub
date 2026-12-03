-- Row Level Security and workflow guard tests.
-- Run with: npx supabase test db   (from the repo root, local stack running)
begin;
create extension if not exists pgtap with schema extensions;

select plan(26);

-- Start from empty activity tables so counts are exact even on a database that
-- has been used. Everything here is rolled back at the end of the file.
truncate public.notifications, public.bookings, public.donations;
update public.campaigns set current_amount = 0;

-- Test users (the auth trigger creates their profiles as members).
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'member1@test.local', 'authenticated', 'authenticated', '{"full_name":"Member One"}'),
  ('22222222-2222-2222-2222-222222222222', 'member2@test.local', 'authenticated', 'authenticated', '{"full_name":"Member Two"}'),
  ('33333333-3333-3333-3333-333333333333', 'staff@test.local',   'authenticated', 'authenticated', '{"full_name":"Staff User"}'),
  ('44444444-4444-4444-4444-444444444444', 'admin@test.local',   'authenticated', 'authenticated', '{"full_name":"Admin User"}');

update public.profiles set role = 'staff' where id = '33333333-3333-3333-3333-333333333333';
update public.profiles set role = 'admin' where id = '44444444-4444-4444-4444-444444444444';

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

create function pg_temp.login_anon() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
$$;

-- ---------------------------------------------------------------- profiles
select pg_temp.login('11111111-1111-1111-1111-111111111111');

select throws_ok(
  $$ update public.profiles set role = 'admin' where id = auth.uid() $$,
  '42501', null, 'member cannot promote themselves to admin'
);
select throws_ok(
  $$ update public.profiles set membership_tier = 'family' where id = auth.uid() $$,
  '42501', null, 'member cannot change their own membership tier'
);
select lives_ok(
  $$ update public.profiles set full_name = 'Member Uno', phone = '0820000000' where id = auth.uid() $$,
  'member can update their own name and phone'
);
select is(
  (select count(*)::int from public.profiles),
  1, 'member can only read their own profile'
);

-- ---------------------------------------------------------------- bookings
select lives_ok(
  $$ insert into public.bookings (resource_id, member_id, start_time, end_time)
     select id, auth.uid(), now() + interval '2 days', now() + interval '2 days 2 hours'
     from public.resources where name = 'Meeting Room' $$,
  'member can request a booking'
);
select throws_ok(
  $$ insert into public.bookings (resource_id, member_id, start_time, end_time, status)
     select id, auth.uid(), now() + interval '3 days', now() + interval '3 days 1 hour', 'approved'
     from public.resources where name = 'Meeting Room' $$,
  '42501', null, 'member cannot create an already-approved booking'
);
select throws_ok(
  $$ insert into public.bookings (resource_id, member_id, start_time, end_time)
     select id, '22222222-2222-2222-2222-222222222222', now() + interval '4 days', now() + interval '4 days 1 hour'
     from public.resources where name = 'Meeting Room' $$,
  '42501', null, 'member cannot book on behalf of someone else'
);
select throws_ok(
  $$ update public.bookings set status = 'approved' where member_id = auth.uid() $$,
  '42501', null, 'member cannot approve their own booking'
);
select throws_ok(
  $$ update public.bookings set start_time = start_time + interval '1 hour' where member_id = auth.uid() $$,
  '42501', null, 'member cannot move a booking after requesting it'
);

select pg_temp.login('22222222-2222-2222-2222-222222222222');

select is(
  (select count(*)::int from public.bookings),
  0, 'member cannot see another member''s bookings'
);
select throws_ok(
  $$ insert into public.bookings (resource_id, member_id, start_time, end_time)
     select id, auth.uid(), now() + interval '2 days 1 hour', now() + interval '2 days 3 hours'
     from public.resources where name = 'Meeting Room' $$,
  '23P01', null, 'overlapping booking for the same resource is rejected by the database'
);

-- staff approval workflow
select pg_temp.login('33333333-3333-3333-3333-333333333333');

select is(
  (select count(*)::int from public.bookings),
  1, 'staff can see all bookings'
);
select lives_ok(
  $$ update public.bookings set status = 'approved' where status = 'pending' $$,
  'staff can approve a pending booking'
);
select throws_ok(
  $$ update public.bookings set status = 'pending' where status = 'approved' $$,
  '22023', null, 'approved booking cannot go back to pending'
);
select throws_ok(
  $$ update public.bookings set end_time = end_time + interval '1 hour' $$,
  '42501', null, 'staff cannot change booking times'
);
select is(
  (select count(*)::int from public.notifications),
  0, 'staff cannot read members'' notifications'
);

select pg_temp.login('11111111-1111-1111-1111-111111111111');

select is(
  (select count(*)::int from public.notifications where message like '%is now approved.'),
  1, 'member is notified when staff approve their booking'
);
select lives_ok(
  $$ update public.bookings set status = 'cancelled' where member_id = auth.uid() $$,
  'member can cancel their own upcoming booking'
);
select throws_ok(
  $$ insert into public.notifications (user_id, message) values (auth.uid(), 'fake') $$,
  '42501', null, 'users cannot write notifications directly'
);

-- ---------------------------------------------------------------- donations
select pg_temp.login_anon();

select lives_ok(
  $$ insert into public.donations (amount, campaign_id)
     select 250, id from public.campaigns where title = 'Winter Food Parcels' $$,
  'anonymous visitor can donate'
);
select throws_ok(
  $$ insert into public.donations (amount, campaign_id, donor_id)
     select 100, id, '11111111-1111-1111-1111-111111111111' from public.campaigns where title = 'Winter Food Parcels' $$,
  '42501', null, 'anonymous visitor cannot attribute a donation to a member'
);
select is(
  (select current_amount from public.campaigns where title = 'Winter Food Parcels'),
  250.00::numeric, 'campaign progress increases with each donation'
);

select pg_temp.login('33333333-3333-3333-3333-333333333333');
select is(
  (select count(*)::int from public.donations),
  0, 'staff cannot read individual donations'
);

select pg_temp.login('44444444-4444-4444-4444-444444444444');
select is(
  (select count(*)::int from public.donations),
  1, 'admin can read donations'
);

-- ---------------------------------------------------------------- admin
select throws_ok(
  $$ update public.profiles set role = 'member' where id = auth.uid() $$,
  '42501', null, 'admin cannot remove their own admin role'
);

-- ---------------------------------------------------------------- availability
select pg_temp.login_anon();
select is(
  (select count(*)::int from public.resource_busy_slots(
     (select id from public.resources where name = 'Meeting Room'), now(), now() + interval '30 days')),
  0, 'cancelled bookings do not appear as busy slots'
);

select * from finish();
rollback;
