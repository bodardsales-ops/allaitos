-- À exécuter dans Supabase : Project > SQL Editor > New query
-- Retire l'obligation d'être connecté : l'app est accessible à quiconque
-- possède le lien, sans mot de passe.

-- sessions (allaitement)
drop policy if exists "authenticated_select" on public.sessions;
drop policy if exists "authenticated_insert" on public.sessions;
drop policy if exists "authenticated_delete" on public.sessions;

create policy "public_select" on public.sessions
  for select using (true);
create policy "public_insert" on public.sessions
  for insert with check (true);
create policy "public_delete" on public.sessions
  for delete using (true);

-- sleep_sessions (sommeil)
drop policy if exists "authenticated_select_sleep" on public.sleep_sessions;
drop policy if exists "authenticated_insert_sleep" on public.sleep_sessions;
drop policy if exists "authenticated_delete_sleep" on public.sleep_sessions;

create policy "public_select_sleep" on public.sleep_sessions
  for select using (true);
create policy "public_insert_sleep" on public.sleep_sessions
  for insert with check (true);
create policy "public_delete_sleep" on public.sleep_sessions
  for delete using (true);

-- diapers (couches)
drop policy if exists "authenticated_select_diapers" on public.diapers;
drop policy if exists "authenticated_insert_diapers" on public.diapers;
drop policy if exists "authenticated_delete_diapers" on public.diapers;

create policy "public_select_diapers" on public.diapers
  for select using (true);
create policy "public_insert_diapers" on public.diapers
  for insert with check (true);
create policy "public_delete_diapers" on public.diapers
  for delete using (true);
