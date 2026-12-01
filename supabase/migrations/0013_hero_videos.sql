-- Video hero slides. Staff can upload a video (an iPhone .mov, an .mp4, …)
-- as a Home page hero slide. The admin page converts it in the browser to
-- a web-friendly MP4 (H.264, no audio, at most 1080p and 30 seconds) and
-- grabs a WebP poster from its first frame, then uploads both straight to
-- Storage, so large files never pass through the app's own server.
--
-- hero_slides.image_url keeps holding the slide's media URL (the MP4 for a
-- video slide); media_type says which it is, and poster_url holds the
-- still shown while the video loads and to visitors who prefer reduced
-- motion.

alter table public.hero_slides
  add column if not exists media_type text not null default 'image'
    check (media_type in ('image', 'video')),
  add column if not exists poster_url text;

-- Let the site-images bucket hold the converted videos. 50 MB is the
-- largest single upload Supabase's free plan accepts; images are still
-- capped at 5 MB by the app (src/lib/storage.ts).
update storage.buckets
set
  file_size_limit = 52428800, -- 50 MB
  allowed_mime_types = array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm'
  ]
where id = 'site-images';
