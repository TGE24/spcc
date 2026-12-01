-- Dated milestones in the parish's story, shown as the animated timeline on
-- /about and managed from /admin/history. Each is a year, a short title, an
-- optional paragraph, and an optional photo (an uploaded Storage URL, 0007).
-- Ordered by year, then by when it was added, so two events in the same
-- year keep the order staff entered them in.
--
-- Same access as parish_history: anyone can read; content_manager and up
-- can write.

create table public.parish_milestones (
  id uuid primary key default gen_random_uuid(),
  year integer not null check (year between 1800 and 2200),
  title text not null check (length(trim(title)) > 0),
  body text,
  image_url text,
  created_at timestamptz not null default now()
);

create index parish_milestones_year_idx on public.parish_milestones (year, created_at);

alter table public.parish_milestones enable row level security;

create policy "parish_milestones_public_read" on public.parish_milestones for select using (true);
create policy "parish_milestones_staff_write" on public.parish_milestones for all
  using (public.current_user_role() in ('super_admin','church_staff','content_manager'))
  with check (public.current_user_role() in ('super_admin','church_staff','content_manager'));
