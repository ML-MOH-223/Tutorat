-- PromoTutor — Étape 2b : Autoriser uniquement les matières validées du tuteur sur tutor_slots

-- 1. Supprimer les éventuels créneaux déjà créés sur une matière non validée
--    (et afficher ceux qui ont été supprimés)
delete from public.tutor_slots s
where not exists (
  select 1
  from public.tutor_subjects ts
  where ts.tutor_id = s.tutor_id
    and ts.subject_id = s.subject_id
);

-- 2. Contrainte d'intégrité en base : le couple (tutor_id, subject_id) doit exister dans tutor_subjects
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tutor_slots_subject_must_be_validated'
  ) then
    alter table public.tutor_slots
      add constraint tutor_slots_subject_must_be_validated
      foreign key (tutor_id, subject_id)
      references public.tutor_subjects (tutor_id, subject_id)
      on delete cascade;
  end if;
end;
$$;

-- 3. Renforcer les politiques RLS INSERT et UPDATE sur public.tutor_slots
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
  );

drop policy if exists "Un tuteur modifie uniquement ses créneaux libres" on public.tutor_slots;
create policy "Un tuteur modifie uniquement ses créneaux libres"
  on public.tutor_slots
  for update
  to authenticated
  using (tutor_id = (select auth.uid()) and is_booked = false)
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
