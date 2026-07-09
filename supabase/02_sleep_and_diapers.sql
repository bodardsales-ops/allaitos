-- À exécuter dans Supabase : Project > SQL Editor > New query
-- (à lancer en plus du schema.sql déjà exécuté, ne pas relancer schema.sql)

create table if not exists public.sleep_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  milk_needed boolean not null default false,
  had_poop boolean not null default false,
  poop_time timestamptz,
  had_pee boolean not null default false,
  pee_time timestamptz,
  created_at timestamptz not null default now(),
  constraint sleep_end_after_start check (end_time >= start_time)
);

create index if not exists sleep_sessions_start_time_idx on public.sleep_sessions (start_time desc);

alter table public.sleep_sessions enable row level security;

create policy "authenticated_select_sleep" on public.sleep_sessions
  for select using (auth.role() = 'authenticated');

create policy "authenticated_insert_sleep" on public.sleep_sessions
  for insert with check (auth.role() = 'authenticated');

create policy "authenticated_delete_sleep" on public.sleep_sessions
  for delete using (auth.role() = 'authenticated');

alter publication supabase_realtime add table public.sleep_sessions;


create table if not exists public.diapers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  type text not null check (type in ('pipi', 'caca', 'les_deux')),
  time timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists diapers_time_idx on public.diapers (time desc);

alter table public.diapers enable row level security;

create policy "authenticated_select_diapers" on public.diapers
  for select using (auth.role() = 'authenticated');

create policy "authenticated_insert_diapers" on public.diapers
  for insert with check (auth.role() = 'authenticated');

create policy "authenticated_delete_diapers" on public.diapers
  for delete using (auth.role() = 'authenticated');

alter publication supabase_realtime add table public.diapers;
