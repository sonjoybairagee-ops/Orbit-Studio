-- ============================================================
-- CompX Orbit — Careers / Video Editor Job Applications
-- ============================================================
begin;

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  role_title text not null default 'Roblox & Fortnite Shorts Editor',
  status text not null default 'pending' check (status in ('pending', 'shortlisted', 'rejected', 'hired')),

  -- 1. Basic Info
  full_name text not null,
  country text not null,
  city text not null,
  timezone text not null,
  discord_username text not null,
  email text not null,
  is_18_plus boolean not null default false,

  -- 2. Work Proof
  sample_links jsonb not null default '[]'::jsonb,
  worked_gaming_channel boolean not null default false,
  previous_channel_link text,
  plays_roblox_fortnite text not null,
  gaming_duration text not null,

  -- 3. Skills
  software jsonb not null default '[]'::jsonb,
  can_record_gameplay boolean not null default false,
  can_write_hooks boolean not null default false,
  can_do_voiceover boolean not null default false,

  -- 4. Availability
  shorts_per_day text not null,
  turnaround_time text not null,
  days_per_week text not null,
  start_availability text not null,

  -- 5. Pay
  rate_per_short text not null,
  monthly_package_rate text,
  payment_method text not null,
  open_to_paid_test boolean not null default true,
  extra_notes text,

  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists job_applications_created_at_idx on public.job_applications (created_at desc);
create index if not exists job_applications_status_idx on public.job_applications (status);

alter table public.job_applications enable row level security;

commit;
