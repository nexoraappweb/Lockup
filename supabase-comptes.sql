-- LOKUP : comptes, compteur et vitrines. À exécuter APRÈS supabase-sync.sql. N'efface aucune table.
create table if not exists public.lk_profiles (user_id uuid primary key references auth.users on delete cascade, role text not null check (role in ('client','merchant')), created_at timestamptz not null default now());
alter table public.lk_profiles enable row level security;

create or replace function public.lk_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data->>'lk_role' in ('client','merchant') then
    insert into public.lk_profiles (user_id, role) values (new.id, new.raw_user_meta_data->>'lk_role') on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists lk_new_user on auth.users;
create trigger lk_new_user after insert on auth.users for each row execute function public.lk_new_user();

-- Seuls des totaux sortent, et seulement les e-mails confirmés sont comptés.
create or replace function public.lk_counts() returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('clients', count(*) filter (where p.role = 'client'), 'merchants', count(*) filter (where p.role = 'merchant'))
  from public.lk_profiles p join auth.users u on u.id = p.user_id where u.email_confirmed_at is not null
$$;
grant execute on function public.lk_counts() to anon, authenticated;

create table if not exists public.lk_owners (shop_id text primary key, user_id uuid not null references auth.users on delete cascade);
alter table public.lk_owners enable row level security;
grant select on public.lk_owners to authenticated;
drop policy if exists lk_owner_self on public.lk_owners;
create policy lk_owner_self on public.lk_owners for select to authenticated using (user_id = (select auth.uid()));

create table if not exists public.lk_vitrines (shop_id text primary key, data jsonb not null check (pg_column_size(data) < 200000), updated_at timestamptz not null default now());
alter table public.lk_vitrines enable row level security;
grant select on public.lk_vitrines to anon, authenticated;
grant insert, update on public.lk_vitrines to authenticated;
drop policy if exists lk_vit_read on public.lk_vitrines;
create policy lk_vit_read on public.lk_vitrines for select using (true);
drop policy if exists lk_vit_owner on public.lk_vitrines;
create policy lk_vit_owner on public.lk_vitrines for all to authenticated
  using (exists (select 1 from public.lk_owners o where o.shop_id = lk_vitrines.shop_id and o.user_id = (select auth.uid())))
  with check (exists (select 1 from public.lk_owners o where o.shop_id = lk_vitrines.shop_id and o.user_id = (select auth.uid())));

-- Pour confier une fiche à un commerçant inscrit (remplacez les deux valeurs) :
-- insert into public.lk_owners select 'ID_DE_LA_FICHE', id from auth.users where email = 'EMAIL_DU_COMMERCANT';

-- Durcissement (réexécutable)
alter table public.lk_vitrines drop constraint if exists lk_vit_objet;
alter table public.lk_vitrines add constraint lk_vit_objet check (jsonb_typeof(data) = 'object') not valid;

create or replace function public.lk_vit_date() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists lk_vit_date on public.lk_vitrines;
create trigger lk_vit_date before insert or update on public.lk_vitrines for each row execute function public.lk_vit_date();

-- L'administrateur peut corriger ou supprimer une vitrine.
grant delete on public.lk_vitrines to authenticated;
drop policy if exists lk_vit_admin on public.lk_vitrines;
create policy lk_vit_admin on public.lk_vitrines for all to authenticated
  using (exists (select 1 from public.lk_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.lk_admins where user_id = (select auth.uid())));
