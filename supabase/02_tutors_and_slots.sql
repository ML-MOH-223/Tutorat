-- PromoTutor — Étape 2 : Matières, candidatures tuteurs, validation admin,
-- fiches publiques sans e-mail et créneaux sans chevauchement.

-- ============================================================================
-- 1. Schéma privé & helper admin (non exposé à l'API REST)
-- ============================================================================
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- ============================================================================
-- 2. Verrouiller la colonne annee sur public.profiles + accès admin
-- ============================================================================
-- Un étudiant ne peut plus changer son année lui-même (seulement prenom et nom)
revoke update (annee) on table public.profiles from authenticated;

-- Un administrateur peut voir tous les profils (nom, prénom, année, e-mail)
drop policy if exists "Admin lit tous les profils" on public.profiles;
create policy "Admin lit tous les profils"
  on public.profiles
  for select
  to authenticated
  using (private.is_admin());

-- ============================================================================
-- 3. Table public.subjects (matières officielles)
-- ============================================================================
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('maths', 'info', 'eco', 'langues')),
  name text not null unique
);

alter table public.subjects enable row level security;
revoke all on table public.subjects from anon, authenticated;
grant select on table public.subjects to authenticated;

drop policy if exists "Lecture des matières pour utilisateurs connectés" on public.subjects;
create policy "Lecture des matières pour utilisateurs connectés"
  on public.subjects
  for select
  to authenticated
  using (true);

insert into public.subjects (category, name) values
  ('maths', 'Analyse'),
  ('maths', 'Algèbre linéaire'),
  ('maths', 'Probabilités'),
  ('info', 'Python'),
  ('info', 'Algorithmique'),
  ('eco', 'Microéconomie'),
  ('eco', 'Statistiques'),
  ('langues', 'Anglais'),
  ('langues', 'Espagnol')
on conflict (name) do nothing;

-- ============================================================================
-- 4. Table public.tutor_profiles (fiche publique des tuteurs validés — SANS e-mail)
-- ============================================================================
create table if not exists public.tutor_profiles (
  id uuid primary key references public.profiles (id) on delete cascade,
  prenom text not null,
  nom_initiale text not null,
  annee smallint not null check (annee in (2, 3)),
  bio text not null default '',
  campus_room text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tutor_profiles enable row level security;
-- Aucun droit d'écriture direct pour les étudiants : uniquement SELECT
revoke all on table public.tutor_profiles from anon, authenticated;
grant select on table public.tutor_profiles to authenticated;

drop policy if exists "Lecture des tuteurs validés" on public.tutor_profiles;
create policy "Lecture des tuteurs validés"
  on public.tutor_profiles
  for select
  to authenticated
  using (is_active = true);

-- ============================================================================
-- 5. Table public.tutor_subjects (matières des tuteurs validés)
-- ============================================================================
create table if not exists public.tutor_subjects (
  tutor_id uuid not null references public.tutor_profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete restrict,
  primary key (tutor_id, subject_id)
);

create index if not exists idx_tutor_subjects_subject_id
  on public.tutor_subjects (subject_id);

alter table public.tutor_subjects enable row level security;
-- Aucun droit d'écriture direct pour les étudiants : uniquement SELECT
revoke all on table public.tutor_subjects from anon, authenticated;
grant select on table public.tutor_subjects to authenticated;

drop policy if exists "Lecture des matières des tuteurs validés" on public.tutor_subjects;
create policy "Lecture des matières des tuteurs validés"
  on public.tutor_subjects
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.tutor_profiles tp
      where tp.id = tutor_id
        and tp.is_active = true
    )
  );

-- ============================================================================
-- 6. Table public.tutor_applications (demandes pour devenir tuteur)
-- ============================================================================
create table if not exists public.tutor_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  bio text not null default '',
  campus_room text not null default '',
  subject_ids uuid[] not null check (coalesce(array_length(subject_ids, 1), 0) >= 1),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tutor_applications_status
  on public.tutor_applications (status);

alter table public.tutor_applications enable row level security;
revoke all on table public.tutor_applications from anon, authenticated;
-- Le candidat ne peut JAMAIS envoyer status / reviewed_by / reviewed_at à l'INSERT
grant select on table public.tutor_applications to authenticated;
grant insert (user_id, bio, campus_room, subject_ids) on table public.tutor_applications to authenticated;
grant update (status, rejection_reason) on table public.tutor_applications to authenticated;
grant delete on table public.tutor_applications to authenticated;

drop policy if exists "Lire sa demande ou toutes si admin" on public.tutor_applications;
create policy "Lire sa demande ou toutes si admin"
  on public.tutor_applications
  for select
  to authenticated
  using ((select auth.uid()) = user_id or private.is_admin());

drop policy if exists "Déposer une demande en 2e ou 3e année" on public.tutor_applications;
create policy "Déposer une demande en 2e ou 3e année"
  on public.tutor_applications
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.annee in (2, 3)
    )
  );

-- Seul un admin peut approuver ou refuser une demande
drop policy if exists "Admin valide ou refuse une demande" on public.tutor_applications;
create policy "Admin valide ou refuse une demande"
  on public.tutor_applications
  for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin() and status in ('approved', 'rejected'));

-- Un candidat refusé peut supprimer sa demande refusée pour en soumettre une nouvelle
drop policy if exists "Supprimer sa demande refusée" on public.tutor_applications;
create policy "Supprimer sa demande refusée"
  on public.tutor_applications
  for delete
  to authenticated
  using ((select auth.uid()) = user_id and status = 'rejected');

-- Trigger : renseigne reviewed_by / reviewed_at et synchronise tutor_profiles + tutor_subjects
create or replace function private.handle_tutor_application_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile record;
  v_subject_id uuid;
begin
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    new.reviewed_by := (select auth.uid());
    new.reviewed_at := now();
    new.updated_at := now();

    if new.status = 'approved' then
      select id, prenom, nom, annee, role
      into v_profile
      from public.profiles
      where id = new.user_id;

      if v_profile.annee not in (2, 3) then
        raise exception 'Seul un étudiant de 2e ou 3e année peut être validé comme tuteur.';
      end if;

      -- Met à jour le profil (conserve role = 'admin' si c'est un admin qui teste)
      update public.profiles
      set
        tuteur_valide = true,
        role = case when role = 'admin' then 'admin' else 'tuteur' end
      where id = new.user_id;

      -- Crée ou met à jour la fiche publique (sans e-mail)
      insert into public.tutor_profiles (id, prenom, nom_initiale, annee, bio, campus_room, is_active)
      values (
        v_profile.id,
        v_profile.prenom,
        case when length(trim(v_profile.nom)) > 0 then upper(left(trim(v_profile.nom), 1)) || '.' else '' end,
        v_profile.annee,
        new.bio,
        new.campus_room,
        true
      )
      on conflict (id) do update
      set
        prenom = excluded.prenom,
        nom_initiale = excluded.nom_initiale,
        annee = excluded.annee,
        bio = excluded.bio,
        campus_room = excluded.campus_room,
        is_active = true,
        updated_at = now();

      -- Synchronise les matières du tuteur validé
      delete from public.tutor_subjects where tutor_id = new.user_id;
      foreach v_subject_id in array new.subject_ids loop
        insert into public.tutor_subjects (tutor_id, subject_id)
        values (new.user_id, v_subject_id)
        on conflict do nothing;
      end loop;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.handle_tutor_application_review() from public, anon, authenticated;

drop trigger if exists trg_tutor_application_review on public.tutor_applications;
create trigger trg_tutor_application_review
  before update on public.tutor_applications
  for each row
  execute function private.handle_tutor_application_review();

-- Synchronise tutor_profiles si un tuteur modifie son prénom/nom ou si un admin corrige son année
create or replace function private.sync_profile_to_tutor_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.tutor_profiles where id = new.id) then
    if new.annee in (2, 3) then
      update public.tutor_profiles
      set
        prenom = new.prenom,
        nom_initiale = case when length(trim(new.nom)) > 0 then upper(left(trim(new.nom), 1)) || '.' else '' end,
        annee = new.annee,
        updated_at = now()
      where id = new.id;
    else
      -- Si un admin repasse le profil en 1re année, désactive la fiche tuteur
      update public.tutor_profiles
      set is_active = false, updated_at = now()
      where id = new.id;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.sync_profile_to_tutor_profile() from public, anon, authenticated;

drop trigger if exists trg_sync_profile_to_tutor_profile on public.profiles;
create trigger trg_sync_profile_to_tutor_profile
  after update of prenom, nom, annee on public.profiles
  for each row
  execute function private.sync_profile_to_tutor_profile();

-- ============================================================================
-- 7. Fonction RPC admin pour corriger l'année d'un étudiant
-- ============================================================================
create or replace function public.admin_update_user_year(
  target_user_id uuid,
  new_year smallint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  if new_year not in (1, 2, 3) then
    raise exception 'L''année doit être 1, 2 ou 3.';
  end if;

  update public.profiles
  set annee = new_year
  where id = target_user_id;
end;
$$;

revoke all on function public.admin_update_user_year(uuid, smallint) from public, anon;
grant execute on function public.admin_update_user_year(uuid, smallint) to authenticated;

-- ============================================================================
-- 8. Table public.tutor_slots (créneaux des tuteurs validés, sans chevauchement)
-- ============================================================================
create table if not exists public.tutor_slots (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutor_profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  mode text not null check (mode in ('campus', 'visio')),
  location text not null default '',
  is_booked boolean not null default false,
  created_at timestamptz not null default now(),
  constraint tutor_slots_valid_range check (ends_at > starts_at)
);

create index if not exists idx_tutor_slots_tutor_start
  on public.tutor_slots (tutor_id, starts_at);

create index if not exists idx_tutor_slots_available
  on public.tutor_slots (starts_at)
  where is_booked = false;

alter table public.tutor_slots enable row level security;
revoke all on table public.tutor_slots from anon, authenticated;
grant select on table public.tutor_slots to authenticated;
grant insert (tutor_id, subject_id, starts_at, ends_at, mode, location) on table public.tutor_slots to authenticated;
grant update (subject_id, starts_at, ends_at, mode, location) on table public.tutor_slots to authenticated;
grant delete on table public.tutor_slots to authenticated;

drop policy if exists "Lire les créneaux disponibles des tuteurs validés" on public.tutor_slots;
create policy "Lire les créneaux disponibles des tuteurs validés"
  on public.tutor_slots
  for select
  to authenticated
  using (
    tutor_id = (select auth.uid())
    or (
      is_booked = false
      and starts_at > now()
      and exists (
        select 1
        from public.tutor_profiles tp
        where tp.id = tutor_id
          and tp.is_active = true
      )
    )
  );

drop policy if exists "Un tuteur validé crée ses propres créneaux" on public.tutor_slots;
create policy "Un tuteur validé crée ses propres créneaux"
  on public.tutor_slots
  for insert
  to authenticated
  with check (
    tutor_id = (select auth.uid())
    and is_booked = false
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.tuteur_valide = true
    )
  );

drop policy if exists "Un tuteur modifie uniquement ses créneaux libres" on public.tutor_slots;
create policy "Un tuteur modifie uniquement ses créneaux libres"
  on public.tutor_slots
  for update
  to authenticated
  using (tutor_id = (select auth.uid()) and is_booked = false)
  with check (tutor_id = (select auth.uid()) and is_booked = false);

drop policy if exists "Un tuteur supprime uniquement ses créneaux libres" on public.tutor_slots;
create policy "Un tuteur supprime uniquement ses créneaux libres"
  on public.tutor_slots
  for delete
  to authenticated
  using (tutor_id = (select auth.uid()) and is_booked = false);

-- Empêcher tout chevauchement de créneaux pour un même tuteur (protégé contre les doubles clics)
create or replace function private.prevent_overlapping_tutor_slots()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.tutor_id::text));

  if exists (
    select 1
    from public.tutor_slots s
    where s.tutor_id = new.tutor_id
      and s.id is distinct from new.id
      and s.starts_at < new.ends_at
      and s.ends_at > new.starts_at
  ) then
    raise exception 'Ce créneau chevauche un autre créneau déjà enregistré.';
  end if;

  return new;
end;
$$;

revoke all on function private.prevent_overlapping_tutor_slots() from public, anon, authenticated;

drop trigger if exists trg_tutor_slots_no_overlap on public.tutor_slots;
create trigger trg_tutor_slots_no_overlap
  before insert or update on public.tutor_slots
  for each row
  execute function private.prevent_overlapping_tutor_slots();
