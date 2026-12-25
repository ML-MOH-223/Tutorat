import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  ListFilter,
  MapPin,
  Star,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Session } from '../types';
import { Avatar } from '../components/common/Avatar';

export const SessionsPage: React.FC = () => {
  const navigate = useNavigate();
  const { sessions, sessionsLoading, cancelSession, addReviewForSession } = useApp();

  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'pending'>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Cancel confirmation modal
  const [sessionToCancel, setSessionToCancel] = useState<Session | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Review modal for past sessions
  const [sessionToReview, setSessionToReview] = useState<Session | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const upcomingSessions = useMemo(
    () =>
      sessions.filter(
        (s) =>
          (s.status === 'confirmed' || s.status === 'pending') &&
          (!s.startsAtIso || new Date(s.startsAtIso).getTime() > Date.now())
      ),
    [sessions]
  );

  const pastSessions = useMemo(
    () =>
      sessions.filter(
        (s) =>
          s.status === 'completed' ||
          s.status === 'cancelled' ||
          s.status === 'rejected' ||
          (s.startsAtIso !== undefined && new Date(s.startsAtIso).getTime() <= Date.now())
      ),
    [sessions]
  );

  const displayedUpcoming = useMemo(() => {
    if (statusFilter === 'all') return upcomingSessions;
    return upcomingSessions.filter((s) => s.status === statusFilter);
  }, [upcomingSessions, statusFilter]);

  const nextSession = upcomingSessions[0];

  const handleConfirmReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToReview) return;
    setSubmittingReview(true);
    const res = await addReviewForSession(sessionToReview.id, reviewRating, reviewComment);
    setSubmittingReview(false);
    if (res.error) return;
    setSessionToReview(null);
    setReviewRating(5);
    setReviewComment('');
  };

  return (
    <div className="px-5 pt-6 pb-4 space-y-5">
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-extrabold text-[#111827] leading-tight tracking-tight">
            Mes séances
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-1">
            {upcomingSessions.length}{' '}
            {upcomingSessions.length > 1
              ? 'séances à venir cette semaine'
              : 'séance à venir cette semaine'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowFilterMenu((v) => !v)}
          aria-label="Filtrer les séances"
          className={`w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            statusFilter !== 'all' || showFilterMenu
              ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]'
              : 'bg-white border-[#ECEAE4] text-[#111827]'
          }`}
        >
          <ListFilter className="w-5 h-5" />
        </button>
      </header>

      {/* Filter pills */}
      {showFilterMenu && tab === 'upcoming' && (
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'all', label: 'Toutes' },
              { id: 'confirmed', label: 'Confirmées' },
              { id: 'pending', label: 'En attente' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-white border border-[#ECEAE4] text-[#52525B]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Segmented tabs */}
      <div className="grid grid-cols-2 p-1 rounded-full bg-[#EFECE6]/80">
        <button
          type="button"
          onClick={() => setTab('upcoming')}
          className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
            tab === 'upcoming'
              ? 'bg-white text-[#2563EB] shadow-xs'
              : 'text-[#52525B] hover:text-[#111827]'
          }`}
        >
          À venir ({upcomingSessions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('past')}
          className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
            tab === 'past'
              ? 'bg-white text-[#2563EB] shadow-xs'
              : 'text-[#52525B] hover:text-[#111827]'
          }`}
        >
          Passées ({pastSessions.length})
        </button>
      </div>

      {/* Upcoming Tab */}
      {tab === 'upcoming' && (
        <div className="space-y-4">
          {/* Blue highlight card */}
          {nextSession && (
            <div className="rounded-[26px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] p-5 text-white shadow-[0_12px_26px_rgba(37,99,235,0.25)]">
              <p className="text-[11px] font-bold tracking-wider uppercase text-white/80">
                PROCHAINE SÉANCE
              </p>
              <p className="text-[20px] font-extrabold mt-1">
                {nextSession.subject} · {nextSession.tutorName}
              </p>
              <div className="flex items-center justify-between gap-2 mt-2">
                <p className="text-[14px] text-white/90 font-medium">
                  {nextSession.dateLabel} · {nextSession.timeStart}
                </p>
                <span className="px-3.5 py-1 rounded-full bg-[#F97316] text-white text-[12px] font-bold shrink-0">
                  {nextSession.countdownBadge ??
                    (nextSession.status === 'pending' ? 'En attente' : 'Confirmée')}
                </span>
              </div>
            </div>
          )}

          {/* Session list */}
          {sessionsLoading ? (
            <div className="bg-white rounded-[24px] p-8 border border-[#ECEAE4] text-center text-[14px] text-[#6B7280]">
              Chargement de tes séances...
            </div>
          ) : displayedUpcoming.length > 0 ? (
            displayedUpcoming.map((session) => (
              <article
                key={session.id}
                className="bg-white rounded-[24px] p-4 border border-[#ECEAE4] shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/tuteur/${session.tutorId}`)}
                      className="cursor-pointer shrink-0"
                    >
                      <Avatar
                        src={session.tutorAvatar}
                        alt={session.tutorName}
                        initials={session.tutorInitials}
                        bg={session.tutorAvatarBg}
                        size="md"
                        rounded="2xl"
                      />
                    </button>
                    <div className="min-w-0">
                      <h2 className="text-[17px] font-extrabold text-[#111827] leading-tight truncate">
                        {session.subject}
                      </h2>
                      <p className="text-[13px] text-[#6B7280] mt-0.5 truncate">
                        Avec {session.tutorName} · {session.tutorYear}
                      </p>
                    </div>
                  </div>

                  {session.status === 'confirmed' ? (
                    <span className="px-3 py-1 rounded-full bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488] text-[12px] font-bold shrink-0">
                      Confirmée
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#D97706] text-[12px] font-bold shrink-0">
                      En attente
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-2 text-[13.5px] text-[#3F3F46]">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span className="truncate">{session.dateLabel}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span className="truncate">{session.durationLabel}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {session.mode === 'visio' ? (
                      <Video className="w-4 h-4 text-[#2563EB] shrink-0" />
                    ) : (
                      <MapPin className="w-4 h-4 text-[#2563EB] shrink-0" />
                    )}
                    <span>{session.location}</span>
                  </div>
                </div>

                <div className="border-t border-[#F1EFEA] mt-4 pt-3.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSessionToCancel(session)}
                    className="py-2.5 rounded-full bg-[#F5F4F0] hover:bg-[#EAE8E1] text-[#3F3F46] text-[13.5px] font-semibold transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/messages/${session.tutorId}`)}
                    className="py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-bold transition-colors cursor-pointer"
                  >
                    Envoyer un message
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="bg-white rounded-[24px] p-8 border border-[#ECEAE4] text-center space-y-3">
              <p className="text-[16px] font-bold text-[#111827]">
                Aucune séance dans cette catégorie
              </p>
              <button
                type="button"
                onClick={() => navigate('/recherche')}
                className="px-4 py-2 rounded-full bg-[#2563EB] text-white text-[13px] font-semibold cursor-pointer"
              >
                Réserver un créneau
              </button>
            </div>
          )}
        </div>
      )}

      {/* Past Tab */}
      {tab === 'past' && (
        <div className="space-y-3.5">
          {pastSessions.length === 0 ? (
            <div className="bg-white rounded-[24px] p-8 border border-[#ECEAE4] text-center space-y-2">
              <p className="text-[16px] font-bold text-[#111827]">Aucune séance passée</p>
              <p className="text-[13px] text-[#6B7280]">
                Tes séances terminées, refusées ou annulées apparaîtront ici.
              </p>
            </div>
          ) : (
            pastSessions.map((session) => (
              <article
                key={session.id}
                className="bg-white rounded-[24px] p-4 border border-[#ECEAE4] shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={session.tutorAvatar}
                      alt={session.tutorName}
                      initials={session.tutorInitials}
                      bg={session.tutorAvatarBg}
                      size="md"
                      rounded="2xl"
                    />
                    <div className="min-w-0">
                      <h2 className="text-[17px] font-extrabold text-[#111827] leading-tight">
                        {session.subject}
                      </h2>
                      <p className="text-[13px] text-[#6B7280] mt-0.5">
                        Avec {session.tutorName} · {session.tutorYear}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 ${
                      session.status === 'rejected'
                        ? 'bg-[#FEF2F2] text-[#B91C1C]'
                        : session.status === 'cancelled'
                        ? 'bg-[#FFF7ED] text-[#C2410C]'
                        : 'bg-[#F3F4F6] text-[#52525B]'
                    }`}
                  >
                    {session.status === 'rejected'
                      ? 'Refusée'
                      : session.status === 'cancelled'
                      ? 'Annulée'
                      : 'Terminée'}
                  </span>
                </div>

                <div className="mt-3.5 flex items-center gap-4 text-[13px] text-[#6B7280]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#2563EB]" />
                    {session.dateLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#2563EB]" />
                    {session.durationLabel}
                  </span>
                </div>

                <div
                  className={`border-t border-[#F1EFEA] mt-4 pt-3.5 ${
                    session.status === 'completed' ? 'grid grid-cols-2 gap-2.5' : ''
                  }`}
                >
                  {session.status === 'completed' &&
                    (session.hasReview ? (
                      <div className="py-2.5 rounded-full bg-[#F5F4F0] text-[#0D9488] text-[13px] font-semibold text-center">
                        Avis publié ✓
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSessionToReview(session)}
                        className="py-2.5 rounded-full bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#EA580C] text-[13px] font-bold transition-colors cursor-pointer"
                      >
                        Laisser un avis
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => navigate(`/reserver/${session.tutorId}`)}
                    className="w-full py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold transition-colors cursor-pointer"
                  >
                    Réserver à nouveau
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {sessionToCancel && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[380px] bg-white rounded-[28px] p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[18px] font-extrabold text-[#111827]">
                Annuler cette séance ?
              </h3>
              <button
                type="button"
                onClick={() => setSessionToCancel(null)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[14px] text-[#52525B]">
              Votre séance de <strong>{sessionToCancel.subject}</strong> avec{' '}
              <strong>{sessionToCancel.tutorName}</strong> ({sessionToCancel.dateLabel} à{' '}
              {sessionToCancel.timeStart}) sera annulée et le créneau libéré.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSessionToCancel(null)}
                className="py-2.5 rounded-full bg-[#F5F4F0] text-[#111827] text-[14px] font-semibold cursor-pointer"
              >
                Garder
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={async () => {
                  setCancelling(true);
                  await cancelSession(sessionToCancel.id);
                  setCancelling(false);
                  setSessionToCancel(null);
                }}
                className="py-2.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-[14px] font-bold cursor-pointer"
              >
                {cancelling ? 'Annulation...' : 'Oui, annuler'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {sessionToReview && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReview}
            className="w-full max-w-[380px] bg-white rounded-[28px] p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[18px] font-extrabold text-[#111827]">
                  Évaluer {sessionToReview.tutorName}
                </h3>
                <p className="text-[13px] text-[#6B7280]">{sessionToReview.subject}</p>
              </div>
              <button
                type="button"
                onClick={() => setSessionToReview(null)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="p-1 cursor-pointer"
                  aria-label={`${n} étoiles`}
                >
                  <Star
                    className={`w-8 h-8 ${
                      n <= reviewRating
                        ? 'text-[#F97316] fill-[#F97316]'
                        : 'text-[#D4D4D8]'
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Partage ton retour sur cette séance..."
              className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F7F6F2] p-3 text-[14px] text-[#111827] placeholder:text-[#71717A] focus:outline-none focus:border-[#2563EB]"
            />

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-3 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-[14px] font-bold cursor-pointer"
            >
              {submittingReview ? 'Publication...' : 'Publier mon avis'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
