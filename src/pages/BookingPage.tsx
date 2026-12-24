import React, { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { bookTutorSlot } from '../lib/bookingsApi';
import { Avatar } from '../components/common/Avatar';

export const BookingPage: React.FC = () => {
  const { tutorId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { tutors, refreshSessions, refreshTutors, showToast } = useApp();

  const tutor = tutors.find((t) => t.id === tutorId);

  const initialSlotId = searchParams.get('slot');
  const defaultSlot =
    tutor?.availableSlots.find((s) => s.id === initialSlotId) ?? tutor?.availableSlots[0];

  const [selectedSlotId, setSelectedSlotId] = useState(defaultSlot?.id ?? '');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedSlot, setConfirmedSlot] = useState<typeof defaultSlot | null>(null);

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

  const isOwnTutorProfile = user?.id === tutor.id;
  const activeSlot =
    tutor.availableSlots.find((s) => s.id === selectedSlotId) ?? tutor.availableSlots[0];

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSlot || isOwnTutorProfile) return;

    setErrorMsg(null);
    setSubmitting(true);
    const res = await bookTutorSlot(activeSlot.id, note);
    setSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      await refreshTutors();
      return;
    }

    setConfirmedSlot(activeSlot);
    showToast(`Demande envoyée à ${tutor.firstName} !`);
    await Promise.all([refreshSessions(), refreshTutors()]);
  };

  if (confirmedSlot) {
    return (
      <div className="px-5 pt-14 pb-8 flex flex-col items-center text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-[#E6F7F5] text-[#0D9488] flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-[24px] font-extrabold text-[#111827]">
            Demande envoyée !
          </h1>
          <p className="text-[14px] text-[#6B7280] max-w-[300px]">
            Ta demande est <strong>en attente</strong>. {tutor.firstName} pourra l&apos;accepter
            ou la refuser depuis son espace tuteur.
          </p>
        </div>

        <div className="w-full bg-white rounded-[24px] p-4 border border-[#ECEAE4] text-left space-y-3">
          <div className="flex items-center gap-3">
            <Avatar
              src={tutor.avatar}
              alt={tutor.fullName}
              initials={tutor.initials}
              bg={tutor.avatarBg}
              size="md"
              rounded="2xl"
            />
            <div>
              <p className="text-[16px] font-extrabold text-[#111827]">
                {confirmedSlot.subjectName ?? tutor.subjects[0] ?? 'Séance'}
              </p>
              <p className="text-[13px] text-[#6B7280]">
                Avec {tutor.fullName} · {tutor.year}
              </p>
            </div>
          </div>
          <div className="border-t border-[#F1EFEA] pt-3 space-y-1.5 text-[13.5px] text-[#3F3F46]">
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2563EB]" />
              {confirmedSlot.dayLabel}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2563EB]" />
              {confirmedSlot.time} – {confirmedSlot.endTime}
            </p>
            <p className="flex items-center gap-2">
              {confirmedSlot.mode === 'visio' ? (
                <Video className="w-4 h-4 text-[#2563EB]" />
              ) : (
                <MapPin className="w-4 h-4 text-[#2563EB]" />
              )}
              {confirmedSlot.location}
            </p>
          </div>
        </div>

        <div className="w-full space-y-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate('/seances')}
            className="w-full py-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[15px] font-bold cursor-pointer"
          >
            Voir mes séances
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-3 rounded-full bg-white border border-[#ECEAE4] text-[#3F3F46] text-[14px] font-semibold cursor-pointer"
          >
            Retour à l&apos;accueil
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleConfirm} className="pb-28">
      {/* Top bar */}
      <div className="sticky top-0 z-20 bg-[#F7F6F2]/90 backdrop-blur-md px-5 py-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Retour"
          className="w-10 h-10 rounded-full bg-white border border-[#ECEAE4] flex items-center justify-center text-[#111827] shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[18px] font-extrabold text-[#111827]">Réserver un créneau</h1>
      </div>

      <div className="px-5 space-y-5">
        {/* Tutor summary */}
        <div className="bg-white rounded-[22px] p-4 border border-[#ECEAE4] flex items-center gap-3.5">
          <Avatar
            src={tutor.avatar}
            alt={tutor.fullName}
            initials={tutor.initials}
            bg={tutor.avatarBg}
            size="md"
            rounded="2xl"
          />
          <div>
            <p className="text-[16px] font-extrabold text-[#111827]">{tutor.fullName}</p>
            <p className="text-[13px] text-[#6B7280]">
              {tutor.year} · {tutor.subjects.join(', ')}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[13px] font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {isOwnTutorProfile ? (
          <div className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] text-center space-y-3">
            <p className="text-[16px] font-extrabold text-[#111827]">
              C&apos;est ton propre profil tuteur
            </p>
            <p className="text-[13.5px] text-[#6B7280]">
              Tu ne peux pas réserver tes propres créneaux. Gère-les depuis ton espace tuteur.
            </p>
            <button
              type="button"
              onClick={() => navigate('/espace-tuteur')}
              className="px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-[13.5px] font-bold cursor-pointer"
            >
              Ouvrir mon espace tuteur
            </button>
          </div>
        ) : tutor.availableSlots.length === 0 ? (
          <div className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] text-center space-y-2">
            <p className="text-[16px] font-extrabold text-[#111827]">
              Aucun créneau disponible
            </p>
            <p className="text-[13.5px] text-[#6B7280]">
              {tutor.firstName} n&apos;a pas encore publié de nouveau créneau libre.
            </p>
          </div>
        ) : (
          <>
            {/* Slot choice */}
            <section className="space-y-2.5">
              <h2 className="text-[15px] font-extrabold text-[#111827]">
                1. Sélectionne un créneau disponible
              </h2>
              <div className="space-y-2.5">
                {tutor.availableSlots.map((slot) => {
                  const isSelected = slot.id === activeSlot?.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`w-full rounded-[20px] p-4 border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#EFF6FF] border-[#2563EB] ring-1 ring-[#2563EB]'
                          : 'bg-white border-[#ECEAE4]'
                      }`}
                    >
                      <div className="space-y-1">
                        {slot.subjectName && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[11.5px] font-bold">
                            {slot.subjectName}
                          </span>
                        )}
                        <p className="text-[14.5px] font-bold text-[#111827]">{slot.dayLabel}</p>
                        <p className="text-[13px] text-[#6B7280]">
                          {slot.time} – {slot.endTime} ·{' '}
                          {slot.mode === 'visio' ? 'Visio' : slot.location}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-[#2563EB]' : 'border-[#D4D4D8]'
                        }`}
                      >
                        {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Optional Note */}
            <section className="space-y-2">
              <label
                htmlFor="booking-note"
                className="block text-[15px] font-extrabold text-[#111827]"
              >
                2. Message pour le tuteur (facultatif)
              </label>
              <textarea
                id="booking-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex : Exercices 3 et 4 de la fiche de TD, préparation du contrôle..."
                className="w-full rounded-[20px] bg-white border border-[#ECEAE4] p-3.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB]"
              />
            </section>
          </>
        )}
      </div>

      {/* Fixed confirm bar */}
      {!isOwnTutorProfile && activeSlot && (
        <div className="fixed sm:absolute bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#ECEAE4] px-5 py-3.5">
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 text-white text-[15px] font-bold shadow-sm transition-colors cursor-pointer"
          >
            {submitting ? 'Réservation en cours...' : 'Confirmer la réservation'}
          </button>
        </div>
      )}
    </form>
  );
};
