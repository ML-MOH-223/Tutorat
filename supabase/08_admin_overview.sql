-- PromoTutor Admin — Étape 1 : Droits de lecture administrateur pour la Vue d'ensemble
-- Script purement additif : ne modifie aucune table ni politique existante de l'application étudiante.

begin;

-- 1. L'administrateur peut lire toutes les réservations (pour les KPI, graphiques et suivi)
drop policy if exists "Admin lit toutes les réservations" on public.bookings;
create policy "Admin lit toutes les réservations"
  on public.bookings
  for select
  to authenticated
  using (private.is_admin());

-- 2. L'administrateur peut lire tous les profils tuteurs (actifs et suspendus)
drop policy if exists "Admin lit tous les tuteurs" on public.tutor_profiles;
create policy "Admin lit tous les tuteurs"
  on public.tutor_profiles
  for select
  to authenticated
  using (private.is_admin());

-- 3. L'administrateur peut lire toutes les liaisons matières-tuteurs
drop policy if exists "Admin lit toutes les matières des tuteurs" on public.tutor_subjects;
create policy "Admin lit toutes les matières des tuteurs"
  on public.tutor_subjects
  for select
  to authenticated
  using (private.is_admin());

-- 4. L'administrateur peut lire tous les créneaux (passés, libres et réservés)
drop policy if exists "Admin lit tous les créneaux" on public.tutor_slots;
create policy "Admin lit tous les créneaux"
  on public.tutor_slots
  for select
  to authenticated
  using (private.is_admin());

commit;
