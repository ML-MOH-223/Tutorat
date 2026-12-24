-- PromoTutor — Étape 3 : Réservations de créneaux (bookings), RLS stricte
-- et fonctions SQL atomiques (anti double-réservation, anti créneau passé).

-- ============================================================================
-- 1. Table public.bookings
-- ============================================================================
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.tutor_slots (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  tutor_id uuid not null references public.tutor_profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  mode text not null check (mode in ('campus', 'visio')),
  location text not null default '',
  student_prenom text not null default '',
  student_nom_initiale text not null default '',
  student_annee smallint not null default 1 check (student_annee in (1, 2, 3)),
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected', 'cancelled')),
  cancelled_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_no_self_booking check (student_id <> tutor_id)
);

-- Un seul créneau actif (en attente ou confirmé) par slot_id :
-- empêche toute double réservation même si deux étudiants cliquent en même temps.
create unique index if not exists idx_bookings_one_active_per_slot
  on public.bookings (slot_id)
  where status in ('pending', 'confirmed');

create index if not exists idx_bookings_student_start
  on public.bookings (student_id, starts_at);

create index if not exists idx_bookings_tutor_start
  on public.bookings (tutor_id, starts_at);

-- ============================================================================
-- 2. RLS stricte sur public.bookings (aucune écriture directe autorisée)
-- ============================================================================
alter table public.bookings enable row level security;

revoke all on table public.bookings from public, anon, authenticated;
grant select on table public.bookings to authenticated;

drop policy if exists "Lire uniquement ses propres réservations ou demandes reçues" on public.bookings;
create policy "Lire uniquement ses propres réservations ou demandes reçues"
  on public.bookings
  for select
  to authenticated
  using (
    (select auth.uid()) = student_id
    or (select auth.uid()) = tutor_id
  );

-- ============================================================================
-- 3. Renforcer public.tutor_slots : impossible de modifier/supprimer un créneau
--    qui a une réservation active (double verrou is_booked + bookings)
-- ============================================================================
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
  );

drop policy if exists "Un tuteur supprime uniquement ses créneaux libres" on public.tutor_slots;
create policy "Un tuteur supprime uniquement ses créneaux libres"
  on public.tutor_slots
  for delete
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
  );

-- ============================================================================
-- 4. Fonction RPC : Réserver un créneau (atomique + verrou FOR UPDATE)
-- ============================================================================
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

  -- Verrouille la ligne du créneau pour empêcher toute course concurrente
  select
    s.id,
    s.tutor_id,
    s.subject_id,
    s.starts_at,
    s.ends_at,
    s.mode,
    s.location,
    s.is_booked,
    tp.is_active as tutor_active
  into v_slot
  from public.tutor_slots s
  join public.tutor_profiles tp on tp.id = s.tutor_id
  where s.id = p_slot_id
  for update of s;

  if not found or not v_slot.tutor_active then
    raise exception 'Ce créneau est introuvable ou le tuteur n''est plus disponible.';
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

-- ============================================================================
-- 5. Fonction RPC : Le tuteur accepte ou refuse une demande en attente
-- ============================================================================
create or replace function public.tutor_respond_booking(
  p_booking_id uuid,
  p_decision text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_booking record;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Connexion requise.';
  end if;

  if p_decision not in ('confirmed', 'rejected') then
    raise exception 'Décision invalide.';
  end if;

  select id, slot_id, tutor_id, starts_at, status
  into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Réservation introuvable.';
  end if;

  if v_booking.tutor_id <> v_uid then
    raise exception 'Seul le tuteur concerné peut répondre à cette demande.';
  end if;

  if v_booking.status <> 'pending' then
    raise exception 'Cette demande a déjà été traitée.';
  end if;

  if v_booking.starts_at <= now() then
    raise exception 'Impossible d''accepter ou de modifier une séance déjà passée.';
  end if;

  update public.bookings
  set
    status = p_decision,
    updated_at = now()
  where id = v_booking.id;

  if p_decision = 'rejected' then
    update public.tutor_slots
    set is_booked = false
    where id = v_booking.slot_id;
  end if;
end;
$$;

revoke all on function public.tutor_respond_booking(uuid, text) from public, anon;
grant execute on function public.tutor_respond_booking(uuid, text) to authenticated;

-- ============================================================================
-- 6. Fonction RPC : L'étudiant ou le tuteur annule une séance à venir
-- ============================================================================
create or replace function public.cancel_booking(
  p_booking_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_booking record;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Connexion requise.';
  end if;

  select id, slot_id, student_id, tutor_id, starts_at, status
  into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Réservation introuvable.';
  end if;

  if v_uid <> v_booking.student_id and v_uid <> v_booking.tutor_id then
    raise exception 'Vous ne pouvez pas annuler cette séance.';
  end if;

  if v_booking.status not in ('pending', 'confirmed') then
    raise exception 'Cette séance ne peut plus être annulée.';
  end if;

  if v_booking.starts_at <= now() then
    raise exception 'Impossible d''annuler une séance déjà passée.';
  end if;

  update public.bookings
  set
    status = 'cancelled',
    cancelled_by = v_uid,
    updated_at = now()
  where id = v_booking.id;

  update public.tutor_slots
  set is_booked = false
  where id = v_booking.slot_id;
end;
$$;

revoke all on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;
