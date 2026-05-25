-- CrewClock v1 schema. Run in the Supabase SQL editor.
-- Focus: job + cost-code time tracking for construction crews.

create extension if not exists "pgcrypto";

-- One row per authenticated user. role drives admin-only writes.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'worker' check (role in ('worker', 'admin')),
  created_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- cost_code.job_id null = code available on every job.
create table public.cost_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  description text not null default '',
  job_id uuid references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  job_id uuid not null references public.jobs(id),
  cost_code_id uuid not null references public.cost_codes(id),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

-- A worker can only have one open (un-clocked-out) entry at a time.
create unique index one_open_entry_per_user
  on public.time_entries (user_id)
  where ended_at is null;

create index time_entries_user_started_idx
  on public.time_entries (user_id, started_at desc);

-- Auto-create a profile when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Row-level security ------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.cost_codes enable row level security;
alter table public.time_entries enable row level security;

-- profiles: a user sees/edits own row; admins see all.
create policy "read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles
  for update using (id = auth.uid());

-- jobs & cost_codes: any signed-in user reads; only admins write.
create policy "read jobs" on public.jobs
  for select using (auth.role() = 'authenticated');
create policy "admin writes jobs" on public.jobs
  for all using (public.is_admin()) with check (public.is_admin());

create policy "read cost codes" on public.cost_codes
  for select using (auth.role() = 'authenticated');
create policy "admin writes cost codes" on public.cost_codes
  for all using (public.is_admin()) with check (public.is_admin());

-- time_entries: a worker manages own rows; admins read all (for payroll later).
create policy "read own entries or admin" on public.time_entries
  for select using (user_id = auth.uid() or public.is_admin());
create policy "insert own entries" on public.time_entries
  for insert with check (user_id = auth.uid());
create policy "update own entries" on public.time_entries
  for update using (user_id = auth.uid());
