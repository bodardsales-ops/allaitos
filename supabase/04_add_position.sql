-- À exécuter dans Supabase : Project > SQL Editor > New query

alter table public.sessions
  add column if not exists position text check (position in ('vertical', 'horizontal'));
