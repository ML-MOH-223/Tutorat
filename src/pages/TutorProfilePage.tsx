import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Clock,
  Heart,
  MapPin,
  Star,
  Trash2,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { adminDeleteReview, fetchTutorReviews } from '../lib/reviewsApi';
import type { Review } from '../types';
import { Avatar } from '../components/common/Avatar';

export const TutorProfilePage: React.FC = () => {
  const { tutorId } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { tutors, followedTutorIds, toggleFollowTutor, refreshTutors, refreshSessions, showToast } =
    useApp();

  const tutor = tutors.find((t) => t.id === tutorId);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    if (!tutorId) return;
    setLoadingReviews(true);
    const rows = await fetchTutorReviews(tutorId);
    setReviews(rows);
    setLoadingReviews(false);
  }, [tutorId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleAdminDeleteReview = async (reviewId: string) => {
    setDeletingReviewId(reviewId);
    const res = await adminDeleteReview(reviewId);
    setDeletingReviewId(null);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast('Avis supprimé et moyenne recalculée');
    await Promise.all([loadReviews(), refreshTutors(), refreshSessions()]);
  };

  if (!tutor) {
    return (
      <div className="px-5 pt-10 text-center space-y-4">
        <p className="text-[18px] font-bold text-[#111827]">Tuteur introuvable</p>
        <button
          type="button"
          onClick={() => navigate('/recherche')}
          className="px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-[14px] font-bold cursor-pointer"
        >
          Retour à la recherche
        </button>
      </div>
    );
  }

  const isFollowed = followedTutorIds.includes(tutor.id);

  return (
    <div className="pb-24">
      {/* Top bar */}
      <div className="sticky top-0 z-20 bg-[#F7F6F2]/90 backdrop-blur-md px-5 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Retour"
          className="w-10 h-10 rounded-full bg-white border border-[#ECEAE4] flex items-center justify-center text-[#111827] shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="text-[15px] font-bold text-[#111827]">Profil du tuteur</span>
        <button
          type="button"
          onClick={() => toggleFollowTutor(tutor.id)}
          aria-label={isFollowed ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className={`w-10 h-10 rounded-full border flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
            isFollowed
              ? 'bg-[#FFF7ED] border-[#FED7AA] text-[#F97316]'
              : 'bg-white border-[#ECEAE4] text-[#52525B]'
          }`}
        >
          <Heart className="w-5 h-5" fill={isFollowed ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="px-5 space-y-5">
        {/* Identity Card */}
        <section className="bg-white rounded-[28px] p-5 border border-[#ECEAE4] shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-start gap-4">
            <Avatar
              src={tutor.avatar}
              alt={tutor.fullName}
              initials={tutor.initials}
              bg={tutor.avatarBg}
              size="xl"
              rounded="2xl"
            />
            <div className="flex-1 min-w-0">
              <h1 className="text-[22px] font-extrabold text-[#111827] leading-tight">
                {tutor.fullName}
              </h1>
              <p className="text-[13.5px] text-[#6B7280] mt-0.5">{tutor.program}</p>
              <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488] text-[12px] font-bold">
                <BadgeCheck className="w-3.5 h-3.5" />
                Tuteur · {tutor.year}
              </span>
            </div>
          </div>

          {/* 3 Mini KPIs */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#F4F8FF] py-3 px-2 text-center">
              <div className="flex items-center justify-center gap-1">
                <Star className="w-4 h-4 text-[#F97316] fill-[#F97316]" />
                <span className="text-[17px] font-extrabold text-[#111827]">
                  {tutor.reviewsCount > 0 ? tutor.rating.toFixed(1) : '—'}
                </span>
              </div>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                {tutor.reviewsCount} avis
              </p>
            </div>
            <div className="rounded-2xl bg-[#F4F8FF] py-3 px-2 text-center">
              <p className="text-[17px] font-extrabold text-[#111827]">
                {tutor.sessionsCompleted}
              </p>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5">séances</p>
            </div>
            <div className="rounded-2xl bg-[#F4F8FF] py-3 px-2 text-center">
              <p className="text-[17px] font-extrabold text-[#111827]">{tutor.responseTime}</p>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5">réponse</p>
            </div>
          </div>

          <p className="text-[14px] text-[#3F3F46] leading-relaxed">{tutor.bio}</p>

          <div className="flex flex-wrap gap-2">
            {tutor.subjects.map((subject) => (
              <span
                key={subject}
                className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12.5px] font-semibold"
              >
                {subject}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-4 pt-1 text-[13px] text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#2563EB]" />
              {tutor.campusRoom}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Video className="w-4 h-4 text-[#2563EB]" />
              Visio possible
            </span>
          </div>
        </section>

        {/* Next available slots */}
        <section className="space-y-3">
          <h2 className="text-[17px] font-extrabold text-[#111827]">Prochains créneaux</h2>
          {tutor.availableSlots.length === 0 ? (
            <div className="bg-white rounded-[20px] p-5 border border-[#ECEAE4] text-center text-[13.5px] text-[#6B7280]">
              Aucun créneau disponible pour le moment
            </div>
          ) : (
            <div className="space-y-2.5">
              {tutor.availableSlots.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => navigate(`/reserver/${tutor.id}?slot=${slot.id}`)}
                  className="w-full bg-white rounded-[20px] p-3.5 border border-[#ECEAE4] hover:border-[#2563EB] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="space-y-1">
                    {slot.subjectName && (
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[11.5px] font-bold">
                        {slot.subjectName}
                      </span>
                    )}
                    <div className="flex items-center gap-2 text-[14px] font-bold text-[#111827]">
                      <Calendar className="w-4 h-4 text-[#2563EB]" />
                      <span>{slot.dayLabel}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[12.5px] text-[#6B7280]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {slot.time} – {slot.endTime}
                      </span>
                      <span>· {slot.mode === 'visio' ? 'Visio' : 'Campus'}</span>
                    </div>
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full bg-[#FFF7ED] text-[#EA580C] text-[12.5px] font-bold shrink-0">
                    Choisir
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Reviews */}
        <section className="space-y-3">
          <h2 className="text-[17px] font-extrabold text-[#111827]">
            Avis d&apos;étudiants ({reviews.length})
          </h2>
          {loadingReviews ? (
            <div className="bg-white rounded-[22px] p-5 border border-[#ECEAE4] text-center text-[13.5px] text-[#6B7280]">
              Chargement des avis...
            </div>
          ) : reviews.length === 0 ? (
            <div className="bg-white rounded-[22px] p-5 border border-[#ECEAE4] text-center text-[13.5px] text-[#6B7280]">
              Aucun avis publié pour le moment.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-white rounded-[22px] p-4 border border-[#ECEAE4] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[14px] font-bold text-[#111827]">{rev.authorName}</p>
                      <p className="text-[12px] text-[#6B7280]">
                        {rev.authorYear} · {rev.subject}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[12.5px] font-bold text-[#111827]">
                        <Star className="w-3.5 h-3.5 text-[#F97316] fill-[#F97316]" />
                        {rev.rating}
                      </span>
                      {profile?.role === 'admin' && (
                        <button
                          type="button"
                          disabled={deletingReviewId === rev.id}
                          onClick={() => handleAdminDeleteReview(rev.id)}
                          aria-label="Supprimer cet avis (admin)"
                          title="Supprimer cet avis (admin)"
                          className="w-7 h-7 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {rev.comment && (
                    <p className="text-[13.5px] text-[#3F3F46] leading-relaxed">{rev.comment}</p>
                  )}
                  <p className="text-[11.5px] text-[#9CA3AF]">{rev.dateLabel}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Fixed Bottom Action Bar */}
      <div className="fixed sm:absolute bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#ECEAE4] px-5 py-3.5">
        <button
          type="button"
          onClick={() => navigate(`/reserver/${tutor.id}`)}
          disabled={tutor.availableSlots.length === 0}
          className="w-full py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] disabled:bg-[#D6D3CD] disabled:cursor-not-allowed text-white text-[15px] font-bold shadow-sm transition-colors cursor-pointer"
        >
          {tutor.availableSlots.length > 0
            ? 'Réserver un créneau'
            : 'Aucun créneau disponible'}
        </button>
      </div>
    </div>
  );
};
