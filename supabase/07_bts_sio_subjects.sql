-- PromoTutor — Migration vers les 19 matières BTS SIO & Bachelor (5 catégories)
-- Exécuté en une seule transaction (tout réussit ou rien n'est modifié).
-- Ne touche ni à auth.users ni à la colonne role de public.profiles.

begin;

-- ============================================================================
-- 1. Nettoyage des données de test liées aux anciennes matières
-- ============================================================================
delete from public.reviews;
delete from public.bookings;
delete from public.tutor_slots;
delete from public.tutor_subjects;
delete from public.tutor_applications;
delete from public.tutor_profiles;

-- Remet uniquement tuteur_valide à false (conserve tous les comptes et tous les rôles)
update public.profiles
set tuteur_valide = false
where tuteur_valide = true;

delete from public.subjects;

-- ============================================================================
-- 2. Mettre à jour le schéma de public.subjects (5 catégories + min_tutor_year)
-- ============================================================================
alter table public.subjects
  drop constraint if exists subjects_category_check;

alter table public.subjects
  add constraint subjects_category_check
  check (category in ('general', 'tronc_commun', 'slam', 'sisr', 'annee3'));

alter table public.subjects
  add column if not exists min_tutor_year smallint not null default 2
  check (min_tutor_year in (2, 3));

-- ============================================================================
-- 3. Insérer les 19 matières BTS SIO + Bachelor (3e année)
-- ============================================================================
insert into public.subjects (category, name, min_tutor_year) values
  -- Général (2e et 3e année)
  ('general', 'Culture générale et expression', 2),
  ('general', 'Anglais', 2),
  ('general', 'Mathématiques et algorithmique', 2),
  ('general', 'CEJM', 2),

  -- Tronc commun (2e et 3e année)
  ('tronc_commun', 'Support et services informatiques', 2),
  ('tronc_commun', 'Cybersécurité', 2),
  ('tronc_commun', 'Ateliers de professionnalisation', 2),

  -- SLAM (2e et 3e année)
  ('slam', 'Développement d''applications', 2),
  ('slam', 'Programmation orientée objet', 2),
  ('slam', 'Développement web', 2),
  ('slam', 'Bases de données et SQL', 2),

  -- SISR (2e et 3e année)
  ('sisr', 'Administration Windows et Linux', 2),
  ('sisr', 'Réseaux', 2),
  ('sisr', 'Virtualisation', 2),
  ('sisr', 'Sécurité des infrastructures', 2),

  -- 3e année (réservé aux tuteurs de 3e année uniquement)
  ('annee3', 'Cybersécurité et réseaux', 3),
  ('annee3', 'DevOps et cloud', 3),
  ('annee3', 'Architecture et développement web avancé', 3),
  ('annee3', 'No-code et Low-code', 3);

-- ============================================================================
-- 4. Bloquer les matières de 3e année pour un tuteur de 2e année (RLS + triggers)
-- ============================================================================

-- 4a. À la candidature (public.tutor_applications INSERT)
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
            and s.min_tutor_year > p.annee
        )
    )
  );

-- 4b. À la validation admin (trigger private.handle_tutor_application_review)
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

      if exists (
        select 1
        from public.subjects s
        where s.id = any(new.subject_ids)
          and s.min_tutor_year > v_profile.annee
      ) then
        raise exception 'Un tuteur de 2e année ne peut pas proposer les matières de 3e année.';
      end if;

      update public.profiles
      set
        tuteur_valide = true,
        role = case when role = 'admin' then 'admin' else 'tuteur' end
      where id = new.user_id;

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

-- 4c. Si un admin corrige un tuteur de 3e année en 2e année, retire ses matières de 3e année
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

      if new.annee = 2 then
        delete from public.tutor_subjects ts
        using public.subjects s
        where ts.tutor_id = new.id
          and ts.subject_id = s.id
          and s.min_tutor_year > 2;
      end if;
    else
      update public.tutor_profiles
      set is_active = false, updated_at = now()
      where id = new.id;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.sync_profile_to_tutor_profile() from public, anon, authenticated;

-- 4d. À la création / modification d'un créneau (public.tutor_slots INSERT & UPDATE)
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
        and p.annee >= s.min_tutor_year
    )
  );

commit;
