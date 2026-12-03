-- Supabase Storage (brief section 3): programme images and member ID documents.
--
--   programme-images  public bucket. Anyone can view; only admins upload or remove.
--   member-documents  private bucket. Each member uploads into their own folder
--                     ("<user id>/..."); only that member and staff/admin can read it.
--
-- Buckets limit file size and type, and the access rules below are Row Level
-- Security on storage.objects, so they hold even if the API is bypassed.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('programme-images', 'programme-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('member-documents', 'member-documents', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Where each file lives. A path must sit in the row's own folder, so a row can
-- never point at somebody else's file.
-- ---------------------------------------------------------------------------
alter table public.programmes
  add column image_path text
  constraint programmes_image_path_own_folder check (image_path is null or image_path like id::text || '/%');

alter table public.profiles
  add column id_document_path text
  constraint profiles_id_document_own_folder check (id_document_path is null or id_document_path like id::text || '/%'),
  add column id_document_uploaded_at timestamptz;

-- ---------------------------------------------------------------------------
-- programme-images
-- ---------------------------------------------------------------------------
create policy programme_images_read
on storage.objects for select
to anon, authenticated
using (bucket_id = 'programme-images');

create policy programme_images_admin_insert
on storage.objects for insert
to authenticated
with check (bucket_id = 'programme-images' and public.is_admin());

create policy programme_images_admin_update
on storage.objects for update
to authenticated
using (bucket_id = 'programme-images' and public.is_admin())
with check (bucket_id = 'programme-images' and public.is_admin());

create policy programme_images_admin_delete
on storage.objects for delete
to authenticated
using (bucket_id = 'programme-images' and public.is_admin());

-- ---------------------------------------------------------------------------
-- member-documents
-- ---------------------------------------------------------------------------
create policy member_documents_read
on storage.objects for select
to authenticated
using (
  bucket_id = 'member-documents'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff_or_admin())
);

create policy member_documents_own_insert
on storage.objects for insert
to authenticated
with check (bucket_id = 'member-documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy member_documents_own_update
on storage.objects for update
to authenticated
using (bucket_id = 'member-documents' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'member-documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy member_documents_own_delete
on storage.objects for delete
to authenticated
using (bucket_id = 'member-documents' and (storage.foldername(name))[1] = auth.uid()::text);
