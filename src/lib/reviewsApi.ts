import { supabase } from './supabase';
import type { Review } from '../types';

export interface DbReview {
  id: string;
  booking_id: string;
  student_id: string;
  tutor_id: string;
  subject_name: string;
  author_prenom: string;
  author_annee: 1 | 2 | 3;
  rating: number;
  comment: string;
  created_at: string;
}

function formatReviewDate(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

function mapDbReviewToUi(r: DbReview, tutorNameMap?: Map<string, string>): Review {
  return {
    id: r.id,
    tutorId: r.tutor_id,
    tutorName: tutorNameMap?.get(r.tutor_id) ?? 'Tuteur',
    authorName: r.author_prenom || 'Étudiant',
    authorYear: r.author_annee === 1 ? '1re année' : `${r.author_annee}e année`,
    subject: r.subject_name || 'Séance',
    rating: r.rating,
    comment: r.comment,
    dateLabel: formatReviewDate(r.created_at),
  };
}

export async function createBookingReview(
  bookingId: string,
  rating: number,
  comment: string
): Promise<{ reviewId: string | null; error: string | null }> {
  const { data, error } = await supabase.rpc('create_booking_review', {
    p_booking_id: bookingId,
    p_rating: rating,
    p_comment: comment.trim(),
  });

  if (error) {
    if (error.message.includes('reviews_booking_id_key')) {
      return { reviewId: null, error: 'Un avis a déjà été publié pour cette séance.' };
    }
    return { reviewId: null, error: error.message };
  }

  return { reviewId: (data as string) ?? null, error: null };
}

export async function adminDeleteReview(reviewId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('admin_delete_review', {
    p_review_id: reviewId,
  });

  return { error: error ? error.message : null };
}

export async function fetchTutorReviews(tutorId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select(
      'id, booking_id, student_id, tutor_id, subject_name, author_prenom, author_annee, rating, comment, created_at'
    )
    .eq('tutor_id', tutorId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return (data as DbReview[]).map((r) => mapDbReviewToUi(r));
}

export async function fetchMyReviews(studentId: string): Promise<{
  reviews: Review[];
  reviewedBookingIds: Set<string>;
}> {
  const [reviewsRes, tutorsRes] = await Promise.all([
    supabase
      .from('reviews')
      .select(
        'id, booking_id, student_id, tutor_id, subject_name, author_prenom, author_annee, rating, comment, created_at'
      )
      .eq('student_id', studentId)
      .order('created_at', { ascending: false }),
    supabase.from('tutor_profiles').select('id, prenom, nom_initiale'),
  ]);

  if (reviewsRes.error || !reviewsRes.data) {
    return { reviews: [], reviewedBookingIds: new Set() };
  }

  const tutorNameMap = new Map<string, string>();
  for (const t of (tutorsRes.data ?? []) as {
    id: string;
    prenom: string;
    nom_initiale: string;
  }[]) {
    tutorNameMap.set(t.id, t.nom_initiale ? `${t.prenom} ${t.nom_initiale}` : t.prenom);
  }

  const rows = reviewsRes.data as DbReview[];
  return {
    reviews: rows.map((r) => mapDbReviewToUi(r, tutorNameMap)),
    reviewedBookingIds: new Set(rows.map((r) => r.booking_id)),
  };
}
