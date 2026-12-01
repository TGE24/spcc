-- A photo for each parish group or society, shown on its card in the About
-- page's "Be part of our community" section and on /organizations.
-- Uploaded from /admin/organizations into the site-images bucket (0007).
alter table public.organizations
  add column if not exists image_url text;
