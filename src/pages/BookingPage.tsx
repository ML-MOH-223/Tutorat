import React, { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SessionMode } from '../types';
import { Avatar } from '../components/common/Avatar';

export const BookingPage: React.FC = () => {
  const { tutorId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { tutors, bookSession } = useApp();

  const tutor = tutors.find((t) => t.id === tutorId);

  const initialSlotId = searchParams.get('slot');
  const defaultSlot =
    tutor?.availableSlots.find((s) => s.id === initialSlotId) ?? tutor?.availableSlots[0];

  const [selectedSubject, setSelectedSubject] = useState(tutor?.subjects[0] ?? '');
  const [selectedSlotId, setSelectedSlotId] = useState(defaultSlot?.id ?? '');
  const [mode, setMode] = useState<SessionMode>(defaultSlot?.mode ?? 'campus');
  const [note, setNote] = useState('');
  const [confirmed, setConfirmed] = useState(false);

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

  const activeSlot =
    tutor.availableSlots.find((s) => s.id === selectedSlotId) ?? tutor.availableSlots[0];

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSlot) return;
    bookSession({
      tutor,
      subject: selectedSubject || tutor.subjects[0],
      slot: activeSlot,
      mode,
      note,
    });
    setConfirmed(true);
  };

  if (confirmed && activeSlot) {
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
            {tutor.firstName} va confirmer votre séance très prochainement. Vous recevrez une
            notification.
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
              <p className="text-[16px] font-extrabold text-[#111827]">{selectedSubject}</p>
              <p className="text-[13px] text-[#6B7280]">
                Avec {tutor.fullName} · {tutor.year}
              </p>
            </div>
          </div>
          <div className="border-t border-[#F1EFEA] pt-3 space-y-1.5 text-[13.5px] text-[#3F3F46]">
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2563EB]" />
              {activeSlot.dayLabel}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2563EB]" />
              {activeSlot.time} – {activeSlot.endTime} (1 h)
            </p>
            <p className="flex items-center gap-2">
              {mode === 'visio' ? (
                <Video className="w-4 h-4 text-[#2563EB]" />
              ) : (
                <MapPin className="w-4 h-4 text-[#2563EB]" />
              )}
              {mode === 'visio' ? 'Lien visio' : tutor.campusRoom}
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
              {tutor.year} · {tutor.program}
            </p>
          </div>
        </div>

        {/* Subject choice */}
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-extrabold text-[#111827]">1. Choisis la matière</h2>
          <div className="flex flex-wrap gap-2">
            {tutor.subjects.map((subject) => (
              <button
                key={subject}
                type="button"
                onClick={() => setSelectedSubject(subject)}
                className={`px-4 py-2 rounded-full text-[13.5px] font-semibold transition-colors cursor-pointer ${
                  selectedSubject === subject
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-white border border-[#ECEAE4] text-[#3F3F46]'
                }`}
              >
                {subject}
              </button>
            ))}
          </div>
        </section>

        {/* Slot choice */}
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-extrabold text-[#111827]">
            2. Sélectionne un créneau (1 h)
          </h2>
          <div className="space-y-2.5">
            {tutor.availableSlots.map((slot) => {
              const isSelected = slot.id === activeSlot?.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    setSelectedSlotId(slot.id);
                    setMode(slot.mode);
                  }}
                  className={`w-full rounded-[20px] p-4 border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#EFF6FF] border-[#2563EB] ring-1 ring-[#2563EB]'
                      : 'bg-white border-[#ECEAE4]'
                  }`}
                >
                  <div>
                    <p className="text-[14.5px] font-bold text-[#111827]">{slot.dayLabel}</p>
                    <p className="text-[13px] text-[#6B7280] mt-0.5">
                      {slot.time} – {slot.endTime} ·{' '}
                      {slot.mode === 'visio' ? 'Visio conseillée' : slot.location}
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

        {/* Format */}
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-extrabold text-[#111827]">3. Format de la séance</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode('campus')}
              className={`p-3.5 rounded-[20px] border text-left space-y-1 transition-all cursor-pointer ${
                mode === 'campus'
                  ? 'bg-[#EFF6FF] border-[#2563EB]'
                  : 'bg-white border-[#ECEAE4]'
              }`}
            >
              <MapPin className="w-4 h-4 text-[#2563EB]" />
              <p className="text-[14px] font-bold text-[#111827]">Sur le campus</p>
              <p className="text-[12px] text-[#6B7280] truncate">{tutor.campusRoom}</p>
            </button>
            <button
              type="button"
              onClick={() => setMode('visio')}
              className={`p-3.5 rounded-[20px] border text-left space-y-1 transition-all cursor-pointer ${
                mode === 'visio'
                  ? 'bg-[#EFF6FF] border-[#2563EB]'
                  : 'bg-white border-[#ECEAE4]'
              }`}
            >
              <Video className="w-4 h-4 text-[#2563EB]" />
              <p className="text-[14px] font-bold text-[#111827]">En visio</p>
              <p className="text-[12px] text-[#6B7280]">Lien envoyé après accord</p>
            </button>
          </div>
        </section>

        {/* Optional Note */}
        <section className="space-y-2">
          <label
            htmlFor="booking-note"
            className="block text-[15px] font-extrabold text-[#111827]"
          >
            4. Sujet à travailler (facultatif)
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
      </div>

      {/* Fixed confirm bar */}
      <div className="fixed sm:absolute bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#ECEAE4] px-5 py-3.5">
        <button
          type="submit"
          className="w-full py-3.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[15px] font-bold shadow-sm transition-colors cursor-pointer"
        >
          Confirmer la réservation
        </button>
      </div>
    </form>
  );
};
