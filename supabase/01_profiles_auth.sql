-- PromoTutor : Table profiles, restriction @mediaschool.me, trigger auto et RLS

-- 1. Créer la table profiles liée aux utilisateurs Supabase Auth
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  prenom text not null default '',
  nom text not null default '',
  annee smallint not null default 1 check (annee in (1, 2, 3)),
  role text not null default 'etudiant' check (role in ('etudiant', 'tuteur', 'admin')),
  tuteur_valide boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Activer Row Level Security (RLS)
alter table public.profiles enable row level security;

-- 3. Limiter précisément les colonnes modifiables par un utilisateur connecté
--    (un utilisateur ne peut JAMAIS modifier son role ni tuteur_valide)
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (prenom, nom, annee) on table public.profiles to authenticated;

-- 4. Politiques RLS : chacun lit et modifie uniquement SON propre profil
drop policy if exists "Lire son propre profil" on public.profiles;
create policy "Lire son propre profil"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Modifier son propre profil" on public.profiles;
create policy "Modifier son propre profil"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 5. Mettre à jour automatiquement updated_at lors d'une modification
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profiles_updated_at();

-- 6. Fonction déclenchée automatiquement à l'inscription :
--    - Vérifie côté serveur que l'e-mail se termine bien par @mediaschool.me
--    - Crée automatiquement la ligne dans public.profiles
--    - Force role = 'etudiant' et tuteur_valide = false
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_prenom text;
  v_nom text;
  v_annee smallint;
begin
  v_email := lower(trim(coalesce(new.email, '')));

  -- Contrôle strict du domaine côté Supabase (impossible à contourner)
  if v_email !~ '^[^@\s]+@mediaschool\.me$' then
    raise exception 'Seules les adresses @mediaschool.me sont autorisées.';
  end if;

  v_prenom := trim(coalesce(new.raw_user_meta_data ->> 'prenom', ''));
  v_nom := trim(coalesce(new.raw_user_meta_data ->> 'nom', ''));

  -- Validation de l'année (1, 2 ou 3 uniquement, 1 par défaut)
  begin
    v_annee := (new.raw_user_meta_data ->> 'annee')::smallint;
    if v_annee not in (1, 2, 3) then
      v_annee := 1;
    end if;
  exception when others then
    v_annee := 1;
  end;

  insert into public.profiles (id, email, prenom, nom, annee, role, tuteur_valide)
  values (new.id, v_email, v_prenom, v_nom, v_annee, 'etudiant', false);

  return new;
end;
$$;

-- Empêcher l'appel direct de la fonction trigger via l'API
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 7. Brancher le trigger sur auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
