-- PromoTutor — Étape 4 : Avis sur les séances terminées (reviews),
-- moyenne automatique sur tutor_profiles, RLS stricte et modération admin.

-- ============================================================================
-- 1. Ajouter rating_avg et reviews_count sur public.tutor_profiles
-- ============================================================================
alter table public.tutor_profiles
  add column if not exists rating_avg numeric(2,1) not null default 0.0,
  add column if not exists reviews_count integer not null default 0;

-- ============================================================================
-- 2. Table public.reviews (sans e-mail ni nom complet de l'étudiant)
-- ============================================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  tutor_id uuid not null references public.tutor_profiles (id) on delete cascade,
  subject_name text not null default '',
  author_prenom text not null default '',
  author_annee smallint not null default 1 check (author_annee in (1, 2, 3)),
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  constraint reviews_no_self_review check (student_id <> tutor_id)
);

create index if not exists idx_reviews_tutor_created
  on public.reviews (tutor_id, created_at desc);

create index if not exists idx_reviews_student_created
  on public.reviews (student_id, created_at desc);

-- ============================================================================
-- 3. RLS stricte sur public.reviews (aucune écriture directe autorisée)
-- ============================================================================
alter table public.reviews enable row level security;

revoke all on table public.reviews from public, anon, authenticated;
grant select on table public.reviews to authenticated;

drop policy if exists "Lecture des avis pour utilisateurs connectés" on public.reviews;
create policy "Lecture des avis pour utilisateurs connectés"
  on public.reviews
  for select
  to authenticated
  using (true);

-- ============================================================================
-- 4. Trigger de recalcul automatique de rating_avg et reviews_count
--    (à l'insertion ET à la suppression par un administrateur)
-- ============================================================================
create or replace function private.refresh_tutor_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tutor_id uuid;
  v_avg numeric(2,1);
  v_count integer;
begin
  v_tutor_id := coalesce(new.tutor_id, old.tutor_id);

  select
    coalesce(round(avg(rating)::numeric, 1), 0.0),
    count(*)::integer
  into v_avg, v_count
  from public.reviews
  where tutor_id = v_tutor_id;

  update public.tutor_profiles
  set
    rating_avg = v_avg,
    reviews_count = v_count,
    updated_at = now()
  where id = v_tutor_id;

  return coalesce(new, old);
end;
$$;

revoke all on function private.refresh_tutor_rating() from public, anon, authenticated;

drop trigger if exists trg_reviews_refresh_tutor_rating on public.reviews;
create trigger trg_reviews_refresh_tutor_rating
  after insert or delete on public.reviews
  for each row
  execute function private.refresh_tutor_rating();

-- ============================================================================
-- 5. Fonction RPC : Publier un avis sur une séance confirmée et terminée
-- ============================================================================
create or replace function public.create_booking_review(
  p_booking_id uuid,
  p_rating smallint,
  p_comment text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_booking record;
  v_subject_name text;
  v_review_id uuid;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Connexion requise.';
  end if;

  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'La note doit être comprise entre 1 et 5.';
  end if;

  select
    b.id,
    b.student_id,
    b.tutor_id,
    b.subject_id,
    b.ends_at,
    b.status,
    b.student_prenom,
    b.student_annee
  into v_booking
  from public.bookings b
  where b.id = p_booking_id;

  if not found then
    raise exception 'Séance introuvable.';
  end if;

  if v_booking.student_id <> v_uid then
    raise exception 'Seul l''étudiant ayant suivi cette séance peut laisser un avis.';
  end if;

  if v_booking.tutor_id = v_uid then
    raise exception 'Impossible de te noter toi-même.';
  end if;

  if v_booking.status <> 'confirmed' then
    raise exception 'Seule une séance confirmée peut recevoir un avis.';
  end if;

  if v_booking.ends_at > now() then
    raise exception 'Tu pourras laisser un avis une fois la séance terminée.';
  end if;

  if exists (select 1 from public.reviews where booking_id = p_booking_id) then
    raise exception 'Un avis a déjà été publié pour cette séance.';
  end if;

  select name
  into v_subject_name
  from public.subjects
  where id = v_booking.subject_id;

  insert into public.reviews (
    booking_id,
    student_id,
    tutor_id,
    subject_name,
    author_prenom,
    author_annee,
    rating,
    comment
  )
  values (
    v_booking.id,
    v_uid,
    v_booking.tutor_id,
    coalesce(v_subject_name, 'Séance'),
    v_booking.student_prenom,
    v_booking.student_annee,
    p_rating,
    left(trim(coalesce(p_comment, '')), 500)
  )
  returning id into v_review_id;

  return v_review_id;
end;
$$;

revoke all on function public.create_booking_review(uuid, smallint, text) from public, anon;
grant execute on function public.create_booking_review(uuid, smallint, text) to authenticated;

-- ============================================================================
-- 6. Fonction RPC Admin : Supprimer un avis abusif (recalcule la moyenne auto)
-- ============================================================================
create or replace function public.admin_delete_review(
  p_review_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Connexion requise.';
  end if;

  if not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  delete from public.reviews
  where id = p_review_id;

  if not found then
    raise exception 'Avis introuvable.';
  end if;
end;
$$;

revoke all on function public.admin_delete_review(uuid) from public, anon;
grant execute on function public.admin_delete_review(uuid) to authenticated;
