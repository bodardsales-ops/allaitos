-- À exécuter dans Supabase : Project > SQL Editor > New query

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  side text not null check (side in ('left', 'right')),
  start_time timestamptz not null,
  duration_seconds integer not null check (duration_seconds >= 0),
  created_at timestamptz not null default now()
);

create index if not exists sessions_start_time_idx on public.sessions (start_time desc);

alter table public.sessions enable row level security;

-- Accès partagé : toute personne connectée (vous + la maman) peut lire,
-- ajouter et supprimer des sessions. Adaptez si vous ajoutez d'autres comptes.
create policy "authenticated_select" on public.sessions
  for select using (auth.role() = 'authenticated');

create policy "authenticated_insert" on public.sessions
  for insert with check (auth.role() = 'authenticated');

create policy "authenticated_delete" on public.sessions
  for delete using (auth.role() = 'authenticated');

-- Active le temps réel sur la table pour que les deux téléphones
-- se synchronisent automatiquement.
alter publication supabase_realtime add table public.sessions;
