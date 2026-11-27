-- Check-in photos: people can add one photo when they check in. The newest one becomes the cafe's
-- cover unless the cafe already has a photo from another source (Google or an owner).
-- Run once in the Supabase SQL editor after 0001.

alter table checkins add column if not exists photo_path text;

-- Public read bucket. Only the server uploads (service role), so no storage policies are needed.
-- 2 MB per file; the browser shrinks photos to about 1280 px WebP before upload, usually 100 to 300 KB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('checkin-photos', 'checkin-photos', true, 2097152, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- To take down a photo: delete it in Storage > checkin-photos, then
--   update checkins set photo_path = null where photo_path = '<path>';
--   update cafes set photo_name = null where photo_name = 'sb:<path>';
