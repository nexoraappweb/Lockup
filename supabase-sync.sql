-- LOKUP : à exécuter dans Supabase > SQL Editor (n'efface aucune table existante)
create table if not exists public.lk_content (id text primary key check (id in ('public','admin')), data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.lk_admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.lk_content enable row level security;
alter table public.lk_admins enable row level security;
grant select on public.lk_content to anon, authenticated;
grant insert, update on public.lk_content to authenticated;
grant select on public.lk_admins to authenticated;

drop policy if exists lk_admin_self on public.lk_admins;
create policy lk_admin_self on public.lk_admins for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists lk_read_public on public.lk_content;
create policy lk_read_public on public.lk_content for select using (id = 'public');
drop policy if exists lk_admin_all on public.lk_content;
create policy lk_admin_all on public.lk_content for all to authenticated
  using (exists (select 1 from public.lk_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.lk_admins where user_id = (select auth.uid())));

insert into storage.buckets (id, name, public) values ('lk-media', 'lk-media', true) on conflict (id) do nothing;
drop policy if exists lk_media_admin on storage.objects;
create policy lk_media_admin on storage.objects for all to authenticated
  using (bucket_id = 'lk-media' and exists (select 1 from public.lk_admins where user_id = (select auth.uid())))
  with check (bucket_id = 'lk-media' and exists (select 1 from public.lk_admins where user_id = (select auth.uid())));

do $$ begin alter publication supabase_realtime add table public.lk_content; exception when duplicate_object then null; end $$;

-- Créez d'abord votre compte dans Authentication > Users, puis mettez son e-mail ici :
insert into public.lk_admins select id from auth.users where email = 'VOTRE_EMAIL' on conflict do nothing;
