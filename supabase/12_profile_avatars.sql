-- PromoTutor — Photos de profil (Supabase Storage bucket 'avatars' + avatar_url)
-- Exécuté en une seule transaction, sans casser l'application en ligne.

begin;

-- ============================================================================
-- 1. Ajouter avatar_url sur public.profiles et public.tutor_profiles
-- ============================================================================
alter table public.profiles
  add column if not exists avatar_url text;

alter table public.tutor_profiles
  add column if not exists avatar_url text;

-- Autoriser un utilisateur connecté à modifier sa propre colonne avatar_url
grant update (avatar_url) on table public.profiles to authenticated;

-- ============================================================================
-- 2. Synchroniser avatar_url vers public.tutor_profiles automatiquement
-- ============================================================================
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
        avatar_url = new.avatar_url,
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

drop trigger if exists trg_sync_profile_to_tutor_profile on public.profiles;
create trigger trg_sync_profile_to_tutor_profile
  after update of prenom, nom, annee, avatar_url on public.profiles
  for each row
  execute function private.sync_profile_to_tutor_profile();

-- Copier aussi avatar_url lors de la validation d'une candidature tuteur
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
      select id, prenom, nom, annee, role, avatar_url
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

      insert into public.tutor_profiles (id, prenom, nom_initiale, annee, bio, campus_room, avatar_url, is_active)
      values (
        v_profile.id,
        v_profile.prenom,
        case when length(trim(v_profile.nom)) > 0 then upper(left(trim(v_profile.nom), 1)) || '.' else '' end,
        v_profile.annee,
        new.bio,
        new.campus_room,
        v_profile.avatar_url,
        true
      )
      on conflict (id) do update
      set
        prenom = excluded.prenom,
        nom_initiale = excluded.nom_initiale,
        annee = excluded.annee,
        bio = excluded.bio,
        campus_room = excluded.campus_room,
        avatar_url = excluded.avatar_url,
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

-- ============================================================================
-- 3. Bucket Supabase Storage 'avatars' (2 Mo max, JPG/PNG/WebP) + RLS
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Lecture publique des avatars" on storage.objects;
create policy "Lecture publique des avatars"
  on storage.objects
  for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Un utilisateur envoie son propre avatar" on storage.objects;
create policy "Un utilisateur envoie son propre avatar"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Un utilisateur remplace son propre avatar" on storage.objects;
create policy "Un utilisateur remplace son propre avatar"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Un utilisateur supprime son propre avatar" on storage.objects;
create policy "Un utilisateur supprime son propre avatar"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
