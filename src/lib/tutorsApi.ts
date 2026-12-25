import { supabase } from './supabase';
import type { SessionMode, SubjectCategoryId } from '../types';

export interface DbSubject {
  id: string;
  category: SubjectCategoryId;
  name: string;
  min_tutor_year: 2 | 3;
}

export interface DbTutorSlot {
  id: string;
  tutor_id: string;
  subject_id: string;
  starts_at: string;
  ends_at: string;
  mode: SessionMode;
  location: string;
  is_booked: boolean;
  subject?: DbSubject;
}

export interface DbVerifiedTutor {
  id: string;
  prenom: string;
  nom_initiale: string;
  annee: 2 | 3;
  bio: string;
  campus_room: string;
  avatar_url: string | null;
  is_active: boolean;
  rating_avg: number;
  reviews_count: number;
  subjects: DbSubject[];
  slots: DbTutorSlot[];
}

export interface DbTutorApplication {
  id: string;
  user_id: string;
  bio: string;
  campus_room: string;
  subject_ids: string[];
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface AdminApplicationView extends DbTutorApplication {
  candidate: {
    id: string;
    prenom: string;
    nom: string;
    email: string;
    annee: 1 | 2 | 3;
    role: 'etudiant' | 'tuteur' | 'admin';
    tuteur_valide: boolean;
  } | null;
}

export interface AdminProfileRow {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  annee: 1 | 2 | 3;
  role: 'etudiant' | 'tuteur' | 'admin';
  tuteur_valide: boolean;
}

export async function fetchSubjects(): Promise<DbSubject[]> {
  const { data, error } = await supabase
    .from('subjects')
    .select('id, category, name, min_tutor_year')
    .eq('is_active', true)
    .order('category')
    .order('name');

  if (error || !data) return [];
  return data as DbSubject[];
}

export async function fetchVerifiedTutors(): Promise<DbVerifiedTutor[]> {
  const [tutorsRes, linksRes, subjectsRes, slotsRes] = await Promise.all([
    supabase
      .from('tutor_profiles')
      .select('id, prenom, nom_initiale, annee, bio, campus_room, avatar_url, is_active, rating_avg, reviews_count')
      .eq('is_active', true)
      .order('prenom'),
    supabase.from('tutor_subjects').select('tutor_id, subject_id'),
    supabase.from('subjects').select('id, category, name, min_tutor_year').eq('is_active', true),
    supabase
      .from('tutor_slots')
      .select('id, tutor_id, subject_id, starts_at, ends_at, mode, location, is_booked')
      .eq('is_booked', false)
      .gt('starts_at', new Date().toISOString())
      .order('starts_at', { ascending: true }),
  ]);

  if (tutorsRes.error || !tutorsRes.data) return [];

  const subjectMap = new Map<string, DbSubject>();
  for (const s of (subjectsRes.data ?? []) as DbSubject[]) {
    subjectMap.set(s.id, s);
  }

  const subjectsByTutor = new Map<string, DbSubject[]>();
  for (const link of (linksRes.data ?? []) as { tutor_id: string; subject_id: string }[]) {
    const subj = subjectMap.get(link.subject_id);
    if (!subj) continue;
    const list = subjectsByTutor.get(link.tutor_id) ?? [];
    list.push(subj);
    subjectsByTutor.set(link.tutor_id, list);
  }

  const slotsByTutor = new Map<string, DbTutorSlot[]>();
  for (const slot of (slotsRes.data ?? []) as DbTutorSlot[]) {
    const list = slotsByTutor.get(slot.tutor_id) ?? [];
    list.push({ ...slot, subject: subjectMap.get(slot.subject_id) });
    slotsByTutor.set(slot.tutor_id, list);
  }

  return (tutorsRes.data as Omit<DbVerifiedTutor, 'subjects' | 'slots'>[]).map((t) => ({
    ...t,
    subjects: subjectsByTutor.get(t.id) ?? [],
    slots: slotsByTutor.get(t.id) ?? [],
  }));
}

export async function fetchMyApplication(userId: string): Promise<DbTutorApplication | null> {
  const { data, error } = await supabase
    .from('tutor_applications')
    .select('id, user_id, bio, campus_room, subject_ids, status, rejection_reason, reviewed_at, created_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as DbTutorApplication;
}

export async function submitTutorApplication(params: {
  userId: string;
  bio: string;
  campusRoom: string;
  subjectIds: string[];
}): Promise<{ error: string | null }> {
  const { error } = await supabase.from('tutor_applications').insert({
    user_id: params.userId,
    bio: params.bio.trim(),
    campus_room: params.campusRoom.trim(),
    subject_ids: params.subjectIds,
  });

  if (error) {
    if (error.message.includes('row-level security')) {
      return {
        error:
          'Demande refusée : vérifie ton année (les matières de 3e année sont réservées aux tuteurs de 3e année).',
      };
    }
    return { error: error.message };
  }
  return { error: null };
}

export async function deleteRejectedApplication(applicationId: string): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('tutor_applications')
    .delete()
    .eq('id', applicationId);

  return { error: error ? error.message : null };
}

export async function fetchMyValidatedSubjects(tutorId: string): Promise<DbSubject[]> {
  const [linksRes, subjectsRes] = await Promise.all([
    supabase
      .from('tutor_subjects')
      .select('subject_id')
      .eq('tutor_id', tutorId),
    supabase
      .from('subjects')
      .select('id, category, name, min_tutor_year')
      .eq('is_active', true)
      .order('name'),
  ]);

  if (linksRes.error || !linksRes.data || subjectsRes.error || !subjectsRes.data) {
    return [];
  }

  const allowedIds = new Set(
    (linksRes.data as { subject_id: string }[]).map((row) => row.subject_id)
  );
  return (subjectsRes.data as DbSubject[]).filter((s) => allowedIds.has(s.id));
}

export async function fetchMyTutorSlots(tutorId: string): Promise<DbTutorSlot[]> {
  const [slotsRes, subjectsRes] = await Promise.all([
    supabase
      .from('tutor_slots')
      .select('id, tutor_id, subject_id, starts_at, ends_at, mode, location, is_booked')
      .eq('tutor_id', tutorId)
      .order('starts_at', { ascending: true }),
    supabase.from('subjects').select('id, category, name, min_tutor_year').eq('is_active', true),
  ]);

  if (slotsRes.error || !slotsRes.data) return [];
  const subjectMap = new Map<string, DbSubject>();
  for (const s of (subjectsRes.data ?? []) as DbSubject[]) {
    subjectMap.set(s.id, s);
  }

  return (slotsRes.data as DbTutorSlot[]).map((slot) => ({
    ...slot,
    subject: subjectMap.get(slot.subject_id),
  }));
}

export async function createTutorSlot(params: {
  tutorId: string;
  subjectId: string;
  startsAt: string;
  endsAt: string;
  mode: SessionMode;
  location: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.from('tutor_slots').insert({
    tutor_id: params.tutorId,
    subject_id: params.subjectId,
    starts_at: params.startsAt,
    ends_at: params.endsAt,
    mode: params.mode,
    location: params.mode === 'visio' ? 'Lien visio' : params.location.trim(),
  });

  if (error) {
    if (error.message.toLowerCase().includes('chevauche')) {
      return { error: 'Ce créneau chevauche un autre créneau déjà enregistré.' };
    }
    if (error.message.includes('tutor_slots_max_duration')) {
      return { error: 'Un créneau ne peut pas dépasser 2 heures.' };
    }
    if (
      error.message.includes('tutor_slots_subject_must_be_validated') ||
      error.message.includes('row-level security')
    ) {
      return { error: 'Tu ne peux créer un créneau que dans tes matières validées.' };
    }
    return { error: error.message };
  }
  return { error: null };
}

export async function deleteTutorSlot(slotId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('tutor_slots').delete().eq('id', slotId);
  return { error: error ? error.message : null };
}

// ============================================================================
// Admin API
// ============================================================================

export async function fetchAdminApplications(): Promise<AdminApplicationView[]> {
  const [appsRes, profilesRes] = await Promise.all([
    supabase
      .from('tutor_applications')
      .select('id, user_id, bio, campus_room, subject_ids, status, rejection_reason, reviewed_at, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('id, prenom, nom, email, annee, role, tuteur_valide'),
  ]);

  if (appsRes.error || !appsRes.data) return [];
  const profileMap = new Map<string, AdminProfileRow>();
  for (const p of (profilesRes.data ?? []) as AdminProfileRow[]) {
    profileMap.set(p.id, p);
  }

  return (appsRes.data as DbTutorApplication[]).map((app) => ({
    ...app,
    candidate: profileMap.get(app.user_id) ?? null,
  }));
}

export async function fetchAdminProfiles(): Promise<AdminProfileRow[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, prenom, nom, email, annee, role, tuteur_valide')
    .order('nom');

  if (error || !data) return [];
  return data as AdminProfileRow[];
}

export async function reviewTutorApplication(params: {
  applicationId: string;
  decision: 'approved' | 'rejected';
  reason?: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('tutor_applications')
    .update({
      status: params.decision,
      rejection_reason: params.decision === 'rejected' ? params.reason?.trim() || null : null,
    })
    .eq('id', params.applicationId);

  return { error: error ? error.message : null };
}

export async function adminUpdateUserYear(
  targetUserId: string,
  newYear: 1 | 2 | 3
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('admin_update_user_year', {
    target_user_id: targetUserId,
    new_year: newYear,
  });

  return { error: error ? error.message : null };
}

// ============================================================================
// Formatting helpers
// ============================================================================

export function formatSlotDay(iso: string): string {
  const date = new Date(iso);
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatSlotShort(iso: string): string {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
  const time = formatSlotTime(iso);
  return `${day.charAt(0).toUpperCase() + day.slice(1)} · ${time}`;
}

export function formatSlotTime(iso: string): string {
  const date = new Date(iso);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}h${mm}`;
}
