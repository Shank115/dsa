-- Kafio database schema (Supabase / Postgres)
-- Run once in Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Also enable: Authentication → Sign In / Providers → "Allow anonymous sign-ins" (guests can browse),
--   "Allow manual linking" (guest → Google account keeps their data), and the Google + Apple providers.
--
-- Cafes themselves are bundled in the app for v0.1 (app/src/data/cafes.json, from OpenStreetMap);
-- reviews reference them by cafe_id (e.g. "node-123456").

-- ───────────────────────── bans (admin) ─────────────────────────
-- Admin adds an abusive account here (Dashboard → Table editor → banned_users → Insert, paste the user_id
-- shown on their reviews/reports). Banned accounts can still browse but can't post anything.
create table if not exists public.banned_users (
  user_id uuid primary key,
  reason text not null default '',
  created_at timestamptz not null default now()
);
alter table public.banned_users enable row level security; -- no policies: only admins (dashboard) can read/write

create or replace function public.is_banned() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.banned_users where user_id = auth.uid());
$$;

-- Posting reviews / photos / reports needs a real (Google or Apple) account, not a guest session (D28).
create or replace function public.is_permanent_user() returns boolean
language sql stable as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false;
$$;

-- ───────────────────────── reviews ─────────────────────────
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  cafe_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  created_at timestamptz not null default now(),
  kind text not null default 'full' check (kind in ('quick', 'full')), -- quick = stars + "go again?" only
  overall smallint not null check (overall between 1 and 5),
  ambience text check (ambience in ('poor', 'okay', 'good', 'amazing')),
  staff text check (staff in ('unfriendly', 'okay', 'friendly')),
  worth text check (worth in ('no', 'meh', 'yes')),
  crowd text check (crowd in ('quiet', 'moderate', 'packed')),
  visit_again boolean not null,
  went_with text check (went_with in ('solo', 'friends', 'date', 'family', 'work')),
  good_for text[] not null default '{}',
  photos_match boolean,
  category_answers jsonb not null default '{}',
  text text not null default '' check (char_length(text) <= 2000),
  photos text[] not null default '{}' check (cardinality(photos) <= 3),
  hidden boolean not null default false, -- set automatically after 3 reports, or by admin
  unique (cafe_id, user_id)
);
create index if not exists reviews_cafe_idx on public.reviews (cafe_id);

alter table public.reviews enable row level security;

create policy "Anyone can read visible reviews" on public.reviews
  for select using (hidden = false or auth.uid() = user_id);
create policy "Users add their own reviews" on public.reviews
  for insert with check (auth.uid() = user_id and not public.is_banned() and public.is_permanent_user());
create policy "Users update their own reviews" on public.reviews
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id and hidden = false and not public.is_banned() and public.is_permanent_user());
create policy "Users delete their own reviews" on public.reviews
  for delete using (auth.uid() = user_id);

-- ───────────────────────── reports ─────────────────────────
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  unique (review_id, reporter_id)
);
alter table public.reports enable row level security;
create policy "Users file reports" on public.reports
  for insert with check (auth.uid() = reporter_id and not public.is_banned() and public.is_permanent_user());
-- (no select policy: only admins see reports, via the dashboard)

-- Auto-hide a review once 3 different users report it. Admin can un-hide in the dashboard.
create or replace function public.hide_reported_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.reports where review_id = new.review_id) >= 3 then
    update public.reviews set hidden = true where id = new.review_id;
  end if;
  return new;
end $$;
drop trigger if exists on_report_added on public.reports;
create trigger on_report_added after insert on public.reports
  for each row execute function public.hide_reported_review();

-- ───────────────────────── blocks ─────────────────────────
create table if not exists public.blocks (
  user_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id)
);
alter table public.blocks enable row level security;
create policy "Users manage their blocks" on public.blocks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ───────────────────────── feedback ─────────────────────────
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  message text not null check (char_length(message) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
create policy "Users send feedback" on public.feedback
  for insert with check (auth.uid() = user_id and not public.is_banned());

-- ───────────────────── cafe submissions (F8) ─────────────────────
create table if not exists public.cafe_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  area text not null default '',
  categories text[] not null default '{}',
  lat double precision,
  lon double precision,
  maps_link text not null default '',
  notes text not null default '' check (char_length(notes) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.cafe_submissions enable row level security;
create policy "Users submit cafes" on public.cafe_submissions
  for insert with check (auth.uid() = user_id and not public.is_banned());

-- ───────────────────── review photos (Supabase Storage) ─────────────────────
-- Public bucket; files live under <user_id>/<cafe_id>/<file>. Max 5 MB, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy "Anyone can view review photos" on storage.objects
  for select using (bucket_id = 'review-photos');
create policy "Users upload photos into their own folder" on storage.objects
  for insert with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text and not public.is_banned() and public.is_permanent_user());
create policy "Users delete their own photos" on storage.objects
  for delete using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────────────────── account deletion (store requirement) ─────────────────────
-- Deletes the calling user; reviews/reports/blocks cascade, feedback/submissions are anonymised.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from storage.objects where bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
