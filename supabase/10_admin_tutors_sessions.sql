-- PromoTutor Admin — Étape 3 : Suspension et réactivation sécurisée d'un tuteur
-- Exécuté en une seule transaction, sans casser l'application étudiante en ligne.

begin;

create or replace function public.admin_set_tutor_active(
  p_tutor_id uuid,
  p_active boolean,
  p_cancel_confirmed boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_profile record;
  v_cancelled_slot_ids uuid[];
begin
  v_uid := (select auth.uid());
  if v_uid is null or not private.is_admin() then
    raise exception 'Accès réservé aux administrateurs.';
  end if;

  if not exists (
    select 1
    from public.tutor_profiles
    where id = p_tutor_id
    for update
  ) then
    raise exception 'Tuteur introuvable.';
  end if;

  select id, annee, role
  into v_profile
  from public.profiles
  where id = p_tutor_id
  for update;

  if p_active then
    if v_profile.annee not in (2, 3) then
      raise exception 'Impossible de réactiver un tuteur qui n''est plus en 2e ou 3e année.';
    end if;

    update public.tutor_profiles
    set is_active = true, updated_at = now()
    where id = p_tutor_id;

    update public.profiles
    set
      tuteur_valide = true,
      role = case when role = 'admin' then 'admin' else 'tuteur' end
    where id = p_tutor_id;
  else
    -- 1. Suspend la fiche publique (masque le tuteur et ses créneaux libres aux étudiants)
    update public.tutor_profiles
    set is_active = false, updated_at = now()
    where id = p_tutor_id;

    -- 2. Retire le droit de créer des créneaux (conserve role = 'admin' si c'est un admin)
    update public.profiles
    set
      tuteur_valide = false,
      role = case when role = 'admin' then 'admin' else 'etudiant' end
    where id = p_tutor_id;

    -- 3. Annule automatiquement les demandes en attente futures (+ optionnellement les confirmées futures)
    with cancelled as (
      update public.bookings
      set
        status = 'cancelled',
        cancelled_by = v_uid,
        updated_at = now()
      where tutor_id = p_tutor_id
        and starts_at > now()
        and (
          status = 'pending'
          or (p_cancel_confirmed and status = 'confirmed')
        )
      returning slot_id
    )
    select array_agg(slot_id)
    into v_cancelled_slot_ids
    from cancelled;

    -- 4. Libère les créneaux des réservations annulées
    if v_cancelled_slot_ids is not null then
      update public.tutor_slots
      set is_booked = false
      where id = any(v_cancelled_slot_ids);
    end if;
  end if;
end;
$$;

revoke all on function public.admin_set_tutor_active(uuid, boolean, boolean) from public, anon;
grant execute on function public.admin_set_tutor_active(uuid, boolean, boolean) to authenticated;

commit;
