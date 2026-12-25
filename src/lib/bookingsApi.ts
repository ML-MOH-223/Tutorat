import { supabase } from './supabase';
import type { SessionMode } from '../types';
import { formatSlotDay, formatSlotTime } from './tutorsApi';

export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';

export interface DbBooking {
  id: string;
  slot_id: string;
  student_id: string;
  tutor_id: string;
  subject_id: string;
  starts_at: string;
  ends_at: string;
  mode: SessionMode;
  location: string;
  student_prenom: string;
  student_nom_initiale: string;
  student_annee: 1 | 2 | 3;
  note: string;
  status: BookingStatus;
  cancelled_by: string | null;
  created_at: string;
  subject_name?: string;
  tutor_prenom?: string;
  tutor_nom_initiale?: string;
  tutor_annee?: 2 | 3;
  tutor_avatar_url?: string | null;
}

function translateBookingError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('idx_bookings_one_active_per_slot') || lower.includes('déjà')) {
    if (lower.includes('passé')) return 'Impossible de réserver un créneau déjà passé.';
    if (lower.includes('traitée')) return 'Cette demande a déjà été traitée.';
    return 'Ce créneau vient déjà d’être réservé.';
  }
  if (lower.includes('propre créneau') || lower.includes('bookings_no_self_booking')) {
    return 'Impossible de réserver ton propre créneau.';
  }
  return message;
}

export async function bookTutorSlot(
  slotId: string,
  note: string
): Promise<{ bookingId: string | null; error: string | null }> {
  const { data, error } = await supabase.rpc('book_tutor_slot', {
    p_slot_id: slotId,
    p_note: note.trim(),
  });

  if (error) {
    return { bookingId: null, error: translateBookingError(error.message) };
  }
  return { bookingId: (data as string) ?? null, error: null };
}

export async function tutorRespondBooking(
  bookingId: string,
  decision: 'confirmed' | 'rejected'
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('tutor_respond_booking', {
    p_booking_id: bookingId,
    p_decision: decision,
  });

  if (error) {
    return { error: translateBookingError(error.message) };
  }
  return { error: null };
}

export async function cancelBookingRpc(bookingId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('cancel_booking', {
    p_booking_id: bookingId,
  });

  if (error) {
    return { error: translateBookingError(error.message) };
  }
  return { error: null };
}

export async function fetchStudentBookings(studentId: string): Promise<DbBooking[]> {
  const [bookingsRes, subjectsRes, tutorsRes] = await Promise.all([
    supabase
      .from('bookings')
      .select(
        'id, slot_id, student_id, tutor_id, subject_id, starts_at, ends_at, mode, location, student_prenom, student_nom_initiale, student_annee, note, status, cancelled_by, created_at'
      )
      .eq('student_id', studentId)
      .order('starts_at', { ascending: true }),
    supabase.from('subjects').select('id, name'),
    supabase.from('tutor_profiles').select('id, prenom, nom_initiale, annee, avatar_url'),
  ]);

  if (bookingsRes.error || !bookingsRes.data) return [];

  const subjectMap = new Map<string, string>();
  for (const s of (subjectsRes.data ?? []) as { id: string; name: string }[]) {
    subjectMap.set(s.id, s.name);
  }

  const tutorMap = new Map<
    string,
    { prenom: string; nom_initiale: string; annee: 2 | 3; avatar_url: string | null }
  >();
  for (const t of (tutorsRes.data ?? []) as {
    id: string;
    prenom: string;
    nom_initiale: string;
    annee: 2 | 3;
    avatar_url: string | null;
  }[]) {
    tutorMap.set(t.id, t);
  }

  return (bookingsRes.data as DbBooking[]).map((b) => {
    const tutor = tutorMap.get(b.tutor_id);
    return {
      ...b,
      subject_name: subjectMap.get(b.subject_id) ?? 'Matière',
      tutor_prenom: tutor?.prenom ?? 'Tuteur',
      tutor_nom_initiale: tutor?.nom_initiale ?? '',
      tutor_annee: tutor?.annee ?? 2,
      tutor_avatar_url: tutor?.avatar_url ?? null,
    };
  });
}

export async function fetchTutorBookings(tutorId: string): Promise<DbBooking[]> {
  const [bookingsRes, subjectsRes] = await Promise.all([
    supabase
      .from('bookings')
      .select(
        'id, slot_id, student_id, tutor_id, subject_id, starts_at, ends_at, mode, location, student_prenom, student_nom_initiale, student_annee, note, status, cancelled_by, created_at'
      )
      .eq('tutor_id', tutorId)
      .order('starts_at', { ascending: true }),
    supabase.from('subjects').select('id, name'),
  ]);

  if (bookingsRes.error || !bookingsRes.data) return [];

  const subjectMap = new Map<string, string>();
  for (const s of (subjectsRes.data ?? []) as { id: string; name: string }[]) {
    subjectMap.set(s.id, s.name);
  }

  return (bookingsRes.data as DbBooking[]).map((b) => ({
    ...b,
    subject_name: subjectMap.get(b.subject_id) ?? 'Matière',
  }));
}

export function formatBookingDuration(startsAtIso: string, endsAtIso: string): string {
  const start = new Date(startsAtIso);
  const end = new Date(endsAtIso);
  const mins = Math.max(15, Math.round((end.getTime() - start.getTime()) / 60000));
  const hoursLabel = mins % 60 === 0 ? `${mins / 60} h` : `${mins} min`;
  return `${formatSlotTime(startsAtIso)} · ${hoursLabel}`;
}

export function computeCountdownBadge(startsAtIso: string): string | undefined {
  const diffMs = new Date(startsAtIso).getTime() - Date.now();
  if (diffMs <= 0) return undefined;
  const diffHours = Math.floor(diffMs / 3600000);
  if (diffHours < 24) {
    if (diffHours < 1) return 'Bientôt';
    return `Dans ${diffHours} h`;
  }
  const diffDays = Math.ceil(diffMs / 86400000);
  return diffDays === 1 ? 'Demain' : `Dans ${diffDays} jours`;
}

export { formatSlotDay, formatSlotTime };
