import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { SUBJECT_CATEGORIES } from '../data/mockData';
import type { SessionMode } from '../types';
import {
  createTutorSlot,
  deleteRejectedApplication,
  deleteTutorSlot,
  fetchMyApplication,
  fetchMyTutorSlots,
  fetchMyValidatedSubjects,
  fetchSubjects,
  formatSlotDay,
  formatSlotTime,
  submitTutorApplication,
  type DbSubject,
  type DbTutorApplication,
  type DbTutorSlot,
} from '../lib/tutorsApi';
import {
  cancelBookingRpc,
  fetchTutorBookings,
  tutorRespondBooking,
  type DbBooking,
} from '../lib/bookingsApi';

function defaultTomorrowDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const TutorSpacePage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, user, refreshProfile } = useAuth();
  const { showToast, refreshTutors, refreshSessions } = useApp();

  const [tutorTab, setTutorTab] = useState<'requests' | 'slots'>('requests');
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<DbSubject[]>([]);
  const [validatedSubjects, setValidatedSubjects] = useState<DbSubject[]>([]);
  const [application, setApplication] = useState<DbTutorApplication | null>(null);
  const [slots, setSlots] = useState<DbTutorSlot[]>([]);
  const [incomingBookings, setIncomingBookings] = useState<DbBooking[]>([]);
  const [bookingBusyId, setBookingBusyId] = useState<string | null>(null);

  // Application form state
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [campusRoom, setCampusRoom] = useState('Bâtiment B · Salle 204');
  const [appError, setAppError] = useState<string | null>(null);
  const [submittingApp, setSubmittingApp] = useState(false);

  // Add slot modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [slotSubjectId, setSlotSubjectId] = useState('');
  const [slotDate, setSlotDate] = useState(defaultTomorrowDate);
  const [slotStart, setSlotStart] = useState('14:00');
  const [slotEnd, setSlotEnd] = useState('15:00');
  const [slotMode, setSlotMode] = useState<SessionMode>('campus');
  const [slotLocation, setSlotLocation] = useState('Bâtiment B · Salle 204');
  const [slotError, setSlotError] = useState<string | null>(null);
  const [savingSlot, setSavingSlot] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [subjs, myApp] = await Promise.all([
      fetchSubjects(),
      fetchMyApplication(user.id),
    ]);
    setSubjects(subjs);
    setApplication(myApp);

    if (profile?.tuteur_valide) {
      const [mySlots, myValSubjs, myBookings] = await Promise.all([
        fetchMyTutorSlots(user.id),
        fetchMyValidatedSubjects(user.id),
        fetchTutorBookings(user.id),
      ]);
      setSlots(mySlots);
      setValidatedSubjects(myValSubjs);
      setIncomingBookings(myBookings);
      if (myValSubjs.length > 0 && !myValSubjs.some((s) => s.id === slotSubjectId)) {
        setSlotSubjectId(myValSubjs[0].id);
      }
    }
    setLoading(false);
  }, [user, profile?.tuteur_valide, slotSubjectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setAppError(null);
    if (selectedSubjectIds.length === 0) {
      setAppError('Sélectionne au moins une matière.');
      return;
    }

    setSubmittingApp(true);
    const res = await submitTutorApplication({
      userId: user.id,
      bio,
      campusRoom,
      subjectIds: selectedSubjectIds,
    });
    setSubmittingApp(false);

    if (res.error) {
      setAppError(res.error);
      return;
    }

    showToast('Demande envoyée ! En attente de validation.');
    await loadData();
  };

  const handleResetRejected = async () => {
    if (!application) return;
    const res = await deleteRejectedApplication(application.id);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setApplication(null);
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSlotError(null);

    const startsAt = new Date(`${slotDate}T${slotStart}:00`);
    const endsAt = new Date(`${slotDate}T${slotEnd}:00`);

    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      setSlotError('Date ou horaire invalide.');
      return;
    }
    if (endsAt <= startsAt) {
      setSlotError("L'heure de fin doit être après l'heure de début.");
      return;
    }
    if (endsAt.getTime() - startsAt.getTime() > 2 * 60 * 60 * 1000) {
      setSlotError('Un créneau ne peut pas dépasser 2 heures.');
      return;
    }
    if (!slotSubjectId) {
      setSlotError('Choisis une matière.');
      return;
    }

    setSavingSlot(true);
    const res = await createTutorSlot({
      tutorId: user.id,
      subjectId: slotSubjectId,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      mode: slotMode,
      location: slotLocation,
    });
    setSavingSlot(false);

    if (res.error) {
      setSlotError(res.error);
      return;
    }

    showToast('Créneau ajouté à tes disponibilités');
    setShowAddModal(false);
    await Promise.all([loadData(), refreshTutors()]);
  };

  const handleDeleteSlot = async (slotId: string) => {
    const res = await deleteTutorSlot(slotId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast('Créneau supprimé');
    await Promise.all([loadData(), refreshTutors()]);
  };

  const handleRespondBooking = async (bookingId: string, decision: 'confirmed' | 'rejected') => {
    setBookingBusyId(bookingId);
    const res = await tutorRespondBooking(bookingId, decision);
    setBookingBusyId(null);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast(decision === 'confirmed' ? 'Séance confirmée !' : 'Demande refusée (créneau libéré)');
    await Promise.all([loadData(), refreshTutors(), refreshSessions()]);
  };

  const handleCancelTutorBooking = async (bookingId: string) => {
    setBookingBusyId(bookingId);
    const res = await cancelBookingRpc(bookingId);
    setBookingBusyId(null);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast('Séance annulée (créneau libéré)');
    await Promise.all([loadData(), refreshTutors(), refreshSessions()]);
  };

  const pendingBookingsCount = incomingBookings.filter(
    (b) => b.status === 'pending' && new Date(b.starts_at).getTime() > Date.now()
  ).length;

  const isEligibleYear = profile?.annee === 2 || profile?.annee === 3;
  const isVerifiedTutor = Boolean(profile?.tuteur_valide);

  return (
    <div className="px-5 pt-5 pb-8 space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-[14px] font-bold text-[#2563EB] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Espace étudiant
        </button>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[12px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5" />
          Espace tuteur
        </span>
      </header>

      {/* Banner */}
      <div className="rounded-[26px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] p-5 text-white shadow-[0_12px_26px_rgba(37,99,235,0.22)]">
        <p className="text-[11.5px] font-bold uppercase tracking-wider text-white/80">
          ESPACE TUTEUR · 2E &amp; 3E ANNÉE
        </p>
        <h1 className="text-[22px] font-extrabold mt-1">
          {isVerifiedTutor ? 'Gère tes créneaux disponibles' : 'Deviens tuteur PromoTutor'}
        </h1>
        <p className="text-[13.5px] text-white/85 mt-1">
          {isVerifiedTutor
            ? 'Tes créneaux libres sont visibles par les étudiants connectés.'
            : 'Accompagne les étudiants de 1re année dans tes matières fortes.'}
        </p>
      </div>

      {profile?.role === 'admin' && (
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="w-full py-3 px-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[13.5px] font-bold flex items-center justify-between cursor-pointer"
        >
          <span>Ouvrir l&apos;administration (valider les tuteurs)</span>
          <ShieldCheck className="w-4 h-4 shrink-0" />
        </button>
      )}

      {loading ? (
        <div className="bg-white rounded-[24px] p-8 border border-[#ECEAE4] text-center text-[14px] text-[#6B7280]">
          Chargement...
        </div>
      ) : isVerifiedTutor ? (
        /* Verified tutor: incoming bookings + manage slots */
        <div className="space-y-4">
          <div className="grid grid-cols-2 p-1 rounded-full bg-[#EFECE6]/80">
            <button
              type="button"
              onClick={() => setTutorTab('requests')}
              className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
                tutorTab === 'requests' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#52525B]'
              }`}
            >
              Demandes ({pendingBookingsCount})
            </button>
            <button
              type="button"
              onClick={() => setTutorTab('slots')}
              className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
                tutorTab === 'slots' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#52525B]'
              }`}
            >
              Mes créneaux ({slots.length})
            </button>
          </div>

          {tutorTab === 'requests' ? (
            incomingBookings.length === 0 ? (
              <div className="bg-white rounded-[24px] p-7 border border-[#ECEAE4] text-center space-y-2">
                <p className="text-[16px] font-bold text-[#111827]">Aucune demande reçue</p>
                <p className="text-[13px] text-[#6B7280]">
                  Les réservations des étudiants sur tes créneaux apparaîtront ici.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {incomingBookings.map((b) => {
                  const nowMs = Date.now();
                  const isFuture = new Date(b.starts_at).getTime() > nowMs;
                  const isCompleted =
                    b.status === 'confirmed' && new Date(b.ends_at).getTime() <= nowMs;
                  const studentLabel = b.student_nom_initiale
                    ? `${b.student_prenom} ${b.student_nom_initiale}`
                    : b.student_prenom || 'Étudiant';
                  const initials =
                    `${(b.student_prenom || 'E')[0]}${(b.student_nom_initiale || '')[0] ?? ''}`.toUpperCase();
                  const yearLabel =
                    b.student_annee === 1 ? '1re année' : `${b.student_annee}e année`;

                  return (
                    <article
                      key={b.id}
                      className="bg-white rounded-[24px] p-4 border border-[#ECEAE4] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#2563EB] font-extrabold text-[14px] flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[16px] font-extrabold text-[#111827] truncate">
                              {studentLabel}
                            </p>
                            <p className="text-[12.5px] text-[#6B7280] truncate">
                              {yearLabel} · {b.subject_name ?? 'Matière'}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold shrink-0 ${
                            isCompleted
                              ? 'bg-[#F3F4F6] text-[#52525B]'
                              : b.status === 'confirmed'
                              ? 'bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488]'
                              : b.status === 'pending'
                              ? 'bg-[#FFF7ED] border border-[#FED7AA] text-[#D97706]'
                              : b.status === 'rejected'
                              ? 'bg-[#FEF2F2] text-[#B91C1C]'
                              : 'bg-[#F3F4F6] text-[#6B7280]'
                          }`}
                        >
                          {isCompleted
                            ? 'Terminée'
                            : b.status === 'confirmed'
                            ? 'Confirmée'
                            : b.status === 'pending'
                            ? 'En attente'
                            : b.status === 'rejected'
                            ? 'Refusée'
                            : 'Annulée'}
                        </span>
                      </div>

                      <div className="text-[13px] text-[#3F3F46] space-y-1.5">
                        <p className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#2563EB]" />
                          {formatSlotDay(b.starts_at)} · {formatSlotTime(b.starts_at)} –{' '}
                          {formatSlotTime(b.ends_at)}
                        </p>
                        <p className="flex items-center gap-2">
                          {b.mode === 'visio' ? (
                            <Video className="w-4 h-4 text-[#2563EB]" />
                          ) : (
                            <MapPin className="w-4 h-4 text-[#2563EB]" />
                          )}
                          {b.location}
                        </p>
                      </div>

                      {b.note && (
                        <p className="text-[13px] text-[#52525B] bg-[#F7F6F2] rounded-2xl p-3">
                          « {b.note} »
                        </p>
                      )}

                      {b.status === 'pending' && isFuture && (
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          <button
                            type="button"
                            disabled={bookingBusyId === b.id}
                            onClick={() => handleRespondBooking(b.id, 'rejected')}
                            className="py-2.5 rounded-full bg-[#F5F4F0] hover:bg-[#EAE8E1] text-[#3F3F46] text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                            Refuser
                          </button>
                          <button
                            type="button"
                            disabled={bookingBusyId === b.id}
                            onClick={() => handleRespondBooking(b.id, 'confirmed')}
                            className="py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            Accepter
                          </button>
                        </div>
                      )}

                      {b.status === 'confirmed' && isFuture && (
                        <button
                          type="button"
                          disabled={bookingBusyId === b.id}
                          onClick={() => handleCancelTutorBooking(b.id)}
                          className="w-full py-2.5 rounded-full bg-[#F5F4F0] hover:bg-[#EAE8E1] text-[#3F3F46] text-[13.5px] font-semibold cursor-pointer"
                        >
                          Annuler cette séance
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setSlotError(null);
                  setShowAddModal(true);
                }}
                className="w-full py-3.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Ajouter un créneau disponible
              </button>

              {slots.length === 0 ? (
                <div className="bg-white rounded-[24px] p-7 border border-[#ECEAE4] text-center space-y-2">
                  <p className="text-[16px] font-bold text-[#111827]">Aucun créneau publié</p>
                  <p className="text-[13px] text-[#6B7280]">
                    Ajoute ton premier créneau pour apparaître avec tes disponibilités.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="bg-white rounded-[22px] p-4 border border-[#ECEAE4] flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-bold">
                            {slot.subject?.name ?? 'Matière'}
                          </span>
                          {slot.is_booked && (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E6F7F5] text-[#0D9488] text-[11.5px] font-bold">
                              Réservé
                            </span>
                          )}
                        </div>
                        <p className="text-[15px] font-bold text-[#111827]">
                          {formatSlotDay(slot.starts_at)}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#6B7280]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                            {formatSlotTime(slot.starts_at)} – {formatSlotTime(slot.ends_at)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {slot.mode === 'visio' ? (
                              <Video className="w-3.5 h-3.5 text-[#2563EB]" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                            )}
                            {slot.location}
                          </span>
                        </div>
                      </div>
                      {!slot.is_booked && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(slot.id)}
                          aria-label="Supprimer ce créneau"
                          className="w-9 h-9 rounded-full bg-[#FFF7ED] text-[#C2410C] flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ) : !isEligibleYear ? (
        /* 1st year student */
        <div className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] space-y-3 text-center">
          <p className="text-[17px] font-extrabold text-[#111827]">
            Réservé aux 2e et 3e année
          </p>
          <p className="text-[13.5px] text-[#52525B] leading-relaxed">
            Ton compte est actuellement en <strong>1re année</strong>. Le tutorat est ouvert aux
            étudiants de 2e et 3e année après validation par un administrateur.
          </p>
          <p className="text-[12.5px] text-[#9CA3AF]">
            En cas d&apos;erreur sur ton année d&apos;étude, contacte un administrateur.
          </p>
        </div>
      ) : application?.status === 'pending' ? (
        /* Application pending */
        <div className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#D97706] text-[12.5px] font-bold">
            <Clock className="w-4 h-4" />
            Demande en attente
          </div>
          <h2 className="text-[18px] font-extrabold text-[#111827]">
            Ta candidature est en cours de vérification
          </h2>
          <p className="text-[13.5px] text-[#52525B] leading-relaxed">
            Un administrateur va examiner ta demande. Dès qu&apos;elle sera validée, tu pourras
            publier tes créneaux disponibles ici.
          </p>
          <button
            type="button"
            onClick={() => {
              void refreshProfile();
              void loadData();
            }}
            className="px-4 py-2 rounded-full bg-[#F5F4F0] text-[#111827] text-[13px] font-semibold cursor-pointer"
          >
            Actualiser le statut
          </button>
        </div>
      ) : application?.status === 'rejected' ? (
        /* Application rejected */
        <div className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[12.5px] font-bold">
            <AlertCircle className="w-4 h-4" />
            Demande refusée
          </div>
          <p className="text-[14px] text-[#52525B]">
            {application.rejection_reason
              ? `Motif : ${application.rejection_reason}`
              : 'Ta demande n’a pas pu être validée pour le moment.'}
          </p>
          <button
            type="button"
            onClick={handleResetRejected}
            className="w-full py-3 rounded-full bg-[#2563EB] text-white text-[14px] font-bold cursor-pointer"
          >
            Soumettre une nouvelle demande
          </button>
        </div>
      ) : (
        /* Application form for 2nd/3rd year */
        <form
          onSubmit={handleSubmitApplication}
          className="bg-white rounded-[24px] p-5 border border-[#ECEAE4] space-y-4"
        >
          <h2 className="text-[17px] font-extrabold text-[#111827]">
            Demander à devenir tuteur
          </h2>

          {appError && (
            <div className="p-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[13px] font-medium">
              {appError}
            </div>
          )}

          <div className="space-y-3.5">
            <p className="text-[12.5px] font-bold text-[#52525B]">
              Choisis tes matières ({selectedSubjectIds.length} sélectionnée
              {selectedSubjectIds.length > 1 ? 's' : ''})
            </p>
            {SUBJECT_CATEGORIES.map((cat) => {
              const catSubjects = subjects.filter((s) => s.category === cat.id);
              if (catSubjects.length === 0) return null;
              const isLockedForYear2 = cat.id === 'annee3' && profile?.annee === 2;

              return (
                <div key={cat.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#6B7280]">
                      {cat.name}
                    </p>
                    {isLockedForYear2 && (
                      <span className="text-[11px] font-semibold text-[#9CA3AF]">
                        Réservé aux 3e année
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {catSubjects.map((subj) => {
                      const selected = selectedSubjectIds.includes(subj.id);
                      const disabled = (profile?.annee ?? 1) < subj.min_tutor_year;
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => !disabled && toggleSubject(subj.id)}
                          className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                            disabled
                              ? 'bg-[#F5F4F0] border-[#ECEAE4] text-[#9CA3AF] cursor-not-allowed'
                              : selected
                              ? 'bg-[#2563EB] border-[#2563EB] text-white cursor-pointer'
                              : 'bg-[#F7F6F2] border-[#ECEAE4] text-[#3F3F46] cursor-pointer'
                          }`}
                        >
                          {selected && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {subj.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-[12.5px] font-bold text-[#52525B] mb-1.5">
              Présentation courte
            </label>
            <textarea
              rows={3}
              required
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ex : En 3e année, je peux aider sur les TD d'analyse et la préparation des partiels."
              className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F7F6F2] p-3 text-[13.5px] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-bold text-[#52525B] mb-1.5">
              Salle habituelle sur le campus
            </label>
            <input
              type="text"
              value={campusRoom}
              onChange={(e) => setCampusRoom(e.target.value)}
              placeholder="Ex : Bâtiment B · Salle 204"
              className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <button
            type="submit"
            disabled={submittingApp}
            className="w-full py-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-[14.5px] font-bold cursor-pointer"
          >
            {submittingApp ? 'Envoi...' : 'Envoyer ma demande'}
          </button>
        </form>
      )}

      {/* Add slot modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleAddSlot}
            className="w-full max-w-[380px] bg-white rounded-[28px] p-5 space-y-3.5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-extrabold text-[#111827]">Nouveau créneau</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {slotError && (
              <div className="p-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[13px] font-medium">
                {slotError}
              </div>
            )}

            <div>
              <label className="block text-[12px] font-bold text-[#52525B] mb-1">
                Matière (parmi tes matières validées)
              </label>
              <select
                value={slotSubjectId}
                onChange={(e) => setSlotSubjectId(e.target.value)}
                className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px]"
              >
                {validatedSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-bold text-[#52525B] mb-1">Date</label>
              <input
                type="date"
                required
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-bold text-[#52525B] mb-1">Début</label>
                <input
                  type="time"
                  required
                  value={slotStart}
                  onChange={(e) => setSlotStart(e.target.value)}
                  className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-[#52525B] mb-1">Fin</label>
                <input
                  type="time"
                  required
                  value={slotEnd}
                  onChange={(e) => setSlotEnd(e.target.value)}
                  className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSlotMode('campus')}
                className={`py-2 rounded-full text-[13px] font-semibold cursor-pointer ${
                  slotMode === 'campus'
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F5F4F0] text-[#52525B]'
                }`}
              >
                Campus
              </button>
              <button
                type="button"
                onClick={() => setSlotMode('visio')}
                className={`py-2 rounded-full text-[13px] font-semibold cursor-pointer ${
                  slotMode === 'visio'
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F5F4F0] text-[#52525B]'
                }`}
              >
                Visio
              </button>
            </div>

            {slotMode === 'campus' && (
              <div>
                <label className="block text-[12px] font-bold text-[#52525B] mb-1">Salle</label>
                <input
                  type="text"
                  required
                  value={slotLocation}
                  onChange={(e) => setSlotLocation(e.target.value)}
                  className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={savingSlot}
              className="w-full py-3 rounded-full bg-[#2563EB] disabled:opacity-60 text-white text-[14px] font-bold cursor-pointer"
            >
              {savingSlot ? 'Enregistrement...' : 'Publier le créneau'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
