-- Admin dashboard permissions: programmes, inventory, staff accounts, reporting.
begin;
create extension if not exists pgtap with schema extensions;

select plan(17);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'member@test.local', 'authenticated', 'authenticated', '{"full_name":"Member"}'),
  ('33333333-3333-3333-3333-333333333333', 'staff@test.local',  'authenticated', 'authenticated', '{"full_name":"Staff"}'),
  ('44444444-4444-4444-4444-444444444444', 'admin@test.local',  'authenticated', 'authenticated', '{"full_name":"Admin"}');

update public.profiles set role = 'staff' where id = '33333333-3333-3333-3333-333333333333';
update public.profiles set role = 'admin' where id = '44444444-4444-4444-4444-444444444444';

insert into public.programmes (title, active) values ('Hidden pilot programme', false);

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

create function pg_temp.login_anon() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
$$;

-- ---------------------------------------------------------------- programmes
select pg_temp.login_anon();
select is(
  (select count(*)::int from public.programmes where title = 'Hidden pilot programme'),
  0, 'public cannot see inactive programmes'
);
select ok(
  (select count(*) from public.programmes) > 0,
  'public can read active programmes'
);

select pg_temp.login('33333333-3333-3333-3333-333333333333');
select throws_ok(
  $$ insert into public.programmes (title) values ('Staff programme') $$,
  '42501', null, 'staff cannot create programmes'
);

select pg_temp.login('44444444-4444-4444-4444-444444444444');
select lives_ok(
  $$ insert into public.programmes (title, description, schedule) values ('Chess Club', 'Weekly chess', 'Fri 15:00') $$,
  'admin can create a programme'
);
select is(
  (select count(*)::int from public.programmes where title = 'Hidden pilot programme'),
  1, 'admin can see inactive programmes'
);

-- ---------------------------------------------------------------- inventory
select pg_temp.login('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$ insert into public.resources (name, type, capacity) values ('Member room', 'room', 5) $$,
  '42501', null, 'member cannot add resources'
);

select pg_temp.login('33333333-3333-3333-3333-333333333333');
select lives_ok(
  $$ insert into public.resources (name, type, capacity, description) values ('Craft Room', 'room', 12, 'Arts and crafts') $$,
  'staff can add a resource'
);
select lives_ok(
  $$ update public.resources set active = false where name = 'Craft Room' $$,
  'staff can deactivate a resource'
);
select is(
  (select count(*)::int from public.resources where name = 'Craft Room'),
  1, 'staff still see inactive resources'
);

-- A booking on Meeting Room, then try to delete the room.
reset role;
insert into public.bookings (resource_id, member_id, start_time, end_time)
select id, '11111111-1111-1111-1111-111111111111', now() + interval '3 days', now() + interval '3 days 1 hour'
from public.resources where name = 'Meeting Room';
select pg_temp.login('33333333-3333-3333-3333-333333333333');

delete from public.resources where name = 'Meeting Room';
reset role;
select is(
  (select count(*)::int from public.resources where name = 'Meeting Room'),
  1, 'resources cannot be deleted (booking history is kept)'
);

select pg_temp.login_anon();
select is(
  (select count(*)::int from public.resources where name = 'Craft Room'),
  0, 'public does not see inactive resources'
);

-- ---------------------------------------------------------------- staff accounts
select pg_temp.login('33333333-3333-3333-3333-333333333333');
update public.profiles set role = 'staff' where id = '11111111-1111-1111-1111-111111111111';
reset role;
select is(
  (select role from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'member'::public.app_role, 'staff cannot promote members (update matches no rows)'
);

select pg_temp.login('44444444-4444-4444-4444-444444444444');
select lives_ok(
  $$ update public.profiles set role = 'staff' where id = '11111111-1111-1111-1111-111111111111' $$,
  'admin can make a member staff'
);
select lives_ok(
  $$ update public.profiles set role = 'member' where id = '33333333-3333-3333-3333-333333333333' $$,
  'admin can remove staff access'
);

-- ---------------------------------------------------------------- reporting
select pg_temp.login('11111111-1111-1111-1111-111111111111');
select ok(
  json_array_length((public.dashboard_summary())->'bookingsByResource') >= 5,
  'reporting lists bookings for each active resource'
);
select is(
  (select (item->>'count')::int
   from json_array_elements((public.dashboard_summary())->'bookingsByResource') item
   where item->>'name' = 'Meeting Room'),
  case when date_trunc('month', now() + interval '3 days') = date_trunc('month', now()) then 1 else 0 end,
  'Meeting Room booking is counted in this month''s figures'
);
select pg_temp.login('33333333-3333-3333-3333-333333333333');
select throws_ok(
  $$ select public.dashboard_summary() $$,
  '42501', null, 'a demoted staff member loses dashboard access'
);

select * from finish();
rollback;
