-- Storage access rules: programme images and member ID documents.
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'm1@test.local', 'authenticated', 'authenticated', '{"full_name":"Member One"}'),
  ('22222222-2222-2222-2222-222222222222', 'm2@test.local', 'authenticated', 'authenticated', '{"full_name":"Member Two"}'),
  ('33333333-3333-3333-3333-333333333333', 'staff@test.local', 'authenticated', 'authenticated', '{"full_name":"Staff"}'),
  ('44444444-4444-4444-4444-444444444444', 'admin@test.local', 'authenticated', 'authenticated', '{"full_name":"Admin"}');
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

-- ---------------------------------------------------------------- buckets
select is((select public from storage.buckets where id = 'programme-images'), true, 'programme images are public');
select is((select public from storage.buckets where id = 'member-documents'), false, 'member documents are private');

-- ---------------------------------------------------------------- programme images
select pg_temp.login('33333333-3333-3333-3333-333333333333');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('programme-images', '1/staff.png') $$,
  '42501', null, 'staff cannot upload programme images'
);
select pg_temp.login('44444444-4444-4444-4444-444444444444');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('programme-images', '1/poster.png') $$,
  'admin can upload a programme image'
);
select pg_temp.login_anon();
select is((select count(*)::int from storage.objects where name = '1/poster.png'), 1, 'anyone can see programme images');

-- ---------------------------------------------------------------- member documents
select pg_temp.login('11111111-1111-1111-1111-111111111111');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('member-documents', '11111111-1111-1111-1111-111111111111/id-document.pdf') $$,
  'member can upload into their own folder'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('member-documents', '22222222-2222-2222-2222-222222222222/id-document.pdf') $$,
  '42501', null, 'member cannot upload into another member''s folder'
);
select is((select count(*)::int from storage.objects where bucket_id = 'member-documents'), 1, 'member sees their own document');

select pg_temp.login('22222222-2222-2222-2222-222222222222');
select is((select count(*)::int from storage.objects where bucket_id = 'member-documents'), 0, 'another member cannot see it');
-- Storage refuses direct SQL deletes (only its API may delete), so check the rule;
-- the API end-to-end tests delete through the Storage API.
reset role;
select ok(
  (select qual like '%foldername%' and qual like '%auth.uid()%' from pg_policies
   where schemaname = 'storage' and policyname = 'member_documents_own_delete'),
  'members can only delete files in their own folder'
);

select pg_temp.login_anon();
select is((select count(*)::int from storage.objects where bucket_id = 'member-documents'), 0, 'the public cannot see member documents');

select pg_temp.login('33333333-3333-3333-3333-333333333333');
select is((select count(*)::int from storage.objects where bucket_id = 'member-documents'), 1, 'staff can see member documents');

-- ---------------------------------------------------------------- paths stored on rows
select pg_temp.login('11111111-1111-1111-1111-111111111111');
select lives_ok(
  $$ update public.profiles set id_document_path = auth.uid()::text || '/id-document.pdf', id_document_uploaded_at = now() where id = auth.uid() $$,
  'member records their own document path'
);
select throws_ok(
  $$ update public.profiles set id_document_path = '22222222-2222-2222-2222-222222222222/id-document.pdf' where id = auth.uid() $$,
  '23514', null, 'a profile cannot point at another member''s folder'
);
select pg_temp.login('44444444-4444-4444-4444-444444444444');
select throws_ok(
  $$ update public.programmes set image_path = 'elsewhere/poster.png' where id = (select min(id) from public.programmes) $$,
  '23514', null, 'a programme image path must be in its own folder'
);
select lives_ok(
  $$ update public.programmes set image_path = id::text || '/poster.png' where id = (select min(id) from public.programmes) $$,
  'admin records a programme image path'
);

select * from finish();
rollback;
