-- PromoTutor Admin — Étape 4 : Gestion des matières (ajout, renommage, activation/désactivation)
-- Désactiver une matière NE SUPPRIME RIEN : les séances, réservations et avis sont 100 % conservés.
-- Exécuté en une seule transaction, sans casser l'application étudiante en ligne.

begin;

-- ============================================================================
-- 1. Ajouter is_active sur public.subjects (toutes actives par défaut)
-- ============================================================================
alter table public.subjects
  add column if not exists is_active boolean not null default true;

-- ============================================================================
-- 2. Fonctions RPC admin : ajouter, renommer, activer / désactiver une matière
-- ============================================================================
create or replace function public.admin_create_subject(
  p_category text,
  p_name text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_min_year smallint;
  v_id uuid;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  if p_category not in ('general', 'tronc_commun', 'slam', 'sisr', 'annee3') then
    raise exception 'Catégorie invalide.';
  end if;

  v_name := trim(coalesce(p_name, ''));
  if length(v_name) < 2 then
    raise exception 'Le nom de la matière est trop court.';
  end if;

  v_min_year := case when p_category = 'annee3' then 3 else 2 end;

  insert into public.subjects (category, name, min_tutor_year, is_active)
  values (p_category, v_name, v_min_year, true)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.admin_create_subject(text, text) from public, anon;
grant execute on function public.admin_create_subject(text, text) to authenticated;

create or replace function public.admin_rename_subject(
  p_subject_id uuid,
  p_new_name text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  v_name := trim(coalesce(p_new_name, ''));
  if length(v_name) < 2 then
    raise exception 'Le nom de la matière est trop court.';
  end if;

  update public.subjects
  set name = v_name
  where id = p_subject_id;

  if not found then
    raise exception 'Matière introuvable.';
  end if;
end;
$$;

revoke all on function public.admin_rename_subject(uuid, text) from public, anon;
grant execute on function public.admin_rename_subject(uuid, text) to authenticated;

create or replace function public.admin_set_subject_active(
  p_subject_id uuid,
  p_active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  -- Ne supprime rien : change uniquement is_active (historique et avis 100 % conservés)
  update public.subjects
  set is_active = p_active
  where id = p_subject_id;

  if not found then
    raise exception 'Matière introuvable.';
  end if;
end;
$$;

revoke all on function public.admin_set_subject_active(uuid, boolean) from public, anon;
grant execute on function public.admin_set_subject_active(uuid, boolean) to authenticated;

-- ============================================================================
-- 3. Contrôles RLS & RPC : bloquer nouvelles candidatures, créneaux et
--    réservations sur une matière désactivée (sans toucher à l'existant)
-- ============================================================================

-- 3a. Candidature tuteur : uniquement des matières actives et autorisées pour l'année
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
        and not exists (
          select 1
          from public.subjects s
          where s.id = any(subject_ids)
            and (s.min_tutor_year > p.annee or s.is_active = false)
        )
    )
  );

-- 3b. Lecture des créneaux disponibles : masque les créneaux sur matière désactivée aux étudiants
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
      and exists (
        select 1
        from public.subjects s
        where s.id = subject_id
          and s.is_active = true
      )
    )
  );

-- 3c. Création et modification d'un créneau : exige matière active + tuteur validé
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
    and exists (
      select 1
      from public.tutor_subjects ts
      where ts.tutor_id = (select auth.uid())
        and ts.subject_id = subject_id
    )
    and exists (
      select 1
      from public.subjects s
      join public.profiles p on p.id = (select auth.uid())
      where s.id = subject_id
        and s.is_active = true
        and p.annee >= s.min_tutor_year
    )
  );

drop policy if exists "Un tuteur modifie uniquement ses créneaux libres" on public.tutor_slots;
create policy "Un tuteur modifie uniquement ses créneaux libres"
  on public.tutor_slots
  for update
  to authenticated
  using (
    tutor_id = (select auth.uid())
    and is_booked = false
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.tuteur_valide = true
    )
    and not exists (
      select 1
      from public.bookings b
      where b.slot_id = id
        and b.status in ('pending', 'confirmed')
    )
  )
  with check (
    tutor_id = (select auth.uid())
    and is_booked = false
    and exists (
      select 1
      from public.tutor_subjects ts
      where ts.tutor_id = (select auth.uid())
        and ts.subject_id = subject_id
    )
    and exists (
      select 1
      from public.subjects s
      join public.profiles p on p.id = (select auth.uid())
      where s.id = subject_id
        and s.is_active = true
        and p.annee >= s.min_tutor_year
    )
  );

-- 3d. Réservation : refuse de réserver un créneau sur une matière désactivée
create or replace function public.book_tutor_slot(
  p_slot_id uuid,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_slot record;
  v_student record;
  v_booking_id uuid;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Connexion requise.';
  end if;

  select
    s.id,
    s.tutor_id,
    s.subject_id,
    s.starts_at,
    s.ends_at,
    s.mode,
    s.location,
    s.is_booked,
    tp.is_active as tutor_active,
    sub.is_active as subject_active
  into v_slot
  from public.tutor_slots s
  join public.tutor_profiles tp on tp.id = s.tutor_id
  join public.subjects sub on sub.id = s.subject_id
  where s.id = p_slot_id
  for update of s;

  if not found or not v_slot.tutor_active or not v_slot.subject_active then
    raise exception 'Ce créneau est introuvable ou n''est plus disponible.';
  end if;

  if v_slot.tutor_id = v_uid then
    raise exception 'Impossible de réserver ton propre créneau.';
  end if;

  if v_slot.starts_at <= now() then
    raise exception 'Impossible de réserver un créneau déjà passé.';
  end if;

  if v_slot.is_booked then
    raise exception 'Ce créneau vient déjà d''être réservé.';
  end if;

  select prenom, nom, annee
  into v_student
  from public.profiles
  where id = v_uid;

  if not found then
    raise exception 'Profil étudiant introuvable.';
  end if;

  insert into public.bookings (
    slot_id,
    student_id,
    tutor_id,
    subject_id,
    starts_at,
    ends_at,
    mode,
    location,
    student_prenom,
    student_nom_initiale,
    student_annee,
    note,
    status
  )
  values (
    v_slot.id,
    v_uid,
    v_slot.tutor_id,
    v_slot.subject_id,
    v_slot.starts_at,
    v_slot.ends_at,
    v_slot.mode,
    v_slot.location,
    v_student.prenom,
    case when length(trim(v_student.nom)) > 0 then upper(left(trim(v_student.nom), 1)) || '.' else '' end,
    v_student.annee,
    left(trim(coalesce(p_note, '')), 500),
    'pending'
  )
  returning id into v_booking_id;

  update public.tutor_slots
  set is_booked = true
  where id = v_slot.id;

  return v_booking_id;
end;
$$;

revoke all on function public.book_tutor_slot(uuid, text) from public, anon;
grant execute on function public.book_tutor_slot(uuid, text) to authenticated;

commit;
