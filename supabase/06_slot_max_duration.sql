-- PromoTutor — Limite la durée d'un créneau à 2 heures maximum

-- 1. Ajuster d'éventuels créneaux existants de plus de 2 h avant d'ajouter la contrainte
update public.tutor_slots
set ends_at = starts_at + interval '2 hours'
where ends_at > starts_at + interval '2 hours';

-- 2. Ajouter la contrainte CHECK côté Supabase (impossible à contourner)
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tutor_slots_max_duration'
  ) then
    alter table public.tutor_slots
      add constraint tutor_slots_max_duration
      check (ends_at <= starts_at + interval '2 hours');
  end if;
end;
$$;
