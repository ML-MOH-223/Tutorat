import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SessionMode } from '../types';

export const TutorSpacePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    tutorRequests,
    respondToTutorRequest,
    myTutorSlots,
    addMyTutorSlot,
    removeMyTutorSlot,
  } = useApp();

  const [tab, setTab] = useState<'requests' | 'slots'>('requests');
  const [showAddModal, setShowAddModal] = useState(false);

  const [dayLabel, setDayLabel] = useState('Mardi 20 janvier');
  const [timeRange, setTimeRange] = useState('14h00 – 15h00');
  const [subject, setSubject] = useState('Analyse');
  const [mode, setMode] = useState<SessionMode>('campus');
  const [location, setLocation] = useState('Bâtiment B · Salle 204');

  const pendingCount = tutorRequests.filter((r) => r.status === 'pending').length;

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    addMyTutorSlot({
      dayLabel: dayLabel.trim() || 'Mardi 20 janvier',
      timeRange: timeRange.trim() || '14h00 – 15h00',
      subject: subject.trim() || 'Analyse',
      mode,
      location: mode === 'visio' ? 'Lien visio' : location.trim() || 'Campus',
    });
    setShowAddModal(false);
  };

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
          Mode tuteur
        </span>
      </header>

      {/* Banner */}
      <div className="rounded-[26px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] p-5 text-white shadow-[0_12px_26px_rgba(37,99,235,0.22)]">
        <p className="text-[12px] font-bold uppercase tracking-wider text-white/80">
          ESPACE TUTEUR · 2E & 3E ANNÉE
        </p>
        <h1 className="text-[22px] font-extrabold mt-1">Gère tes créneaux d&apos;entraide</h1>
        <p className="text-[13.5px] text-white/85 mt-1">
          {pendingCount > 0
            ? `${pendingCount} demande${pendingCount > 1 ? 's' : ''} d’étudiants en 1re année en attente.`
            : 'Toutes tes demandes sont traitées.'}
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 p-1 rounded-full bg-[#EFECE6]/80">
        <button
          type="button"
          onClick={() => setTab('requests')}
          className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
            tab === 'requests' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          Demandes ({pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setTab('slots')}
          className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
            tab === 'slots' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          Mes créneaux ({myTutorSlots.length})
        </button>
      </div>

      {/* Requests Tab */}
      {tab === 'requests' && (
        <div className="space-y-3.5">
          {tutorRequests.map((req) => (
            <article
              key={req.id}
              className="bg-white rounded-[24px] p-4 border border-[#ECEAE4] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#2563EB] font-extrabold text-[14px] flex items-center justify-center shrink-0">
                    {req.studentInitials}
                  </div>
                  <div>
                    <p className="text-[16px] font-extrabold text-[#111827]">{req.studentName}</p>
                    <p className="text-[12.5px] text-[#6B7280]">
                      {req.studentYear} · {req.subject}
                    </p>
                  </div>
                </div>

                {req.status === 'pending' && (
                  <span className="px-2.5 py-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#D97706] text-[11.5px] font-bold">
                    En attente
                  </span>
                )}
                {req.status === 'accepted' && (
                  <span className="px-2.5 py-1 rounded-full bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488] text-[11.5px] font-bold">
                    Acceptée
                  </span>
                )}
                {req.status === 'declined' && (
                  <span className="px-2.5 py-1 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[11.5px] font-bold">
                    Refusée
                  </span>
                )}
              </div>

              <div className="text-[13px] text-[#3F3F46] space-y-1.5">
                <p className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#2563EB]" />
                  {req.dateLabel} · {req.timeRange}
                </p>
                <p className="flex items-center gap-2">
                  {req.mode === 'visio' ? (
                    <Video className="w-4 h-4 text-[#2563EB]" />
                  ) : (
                    <MapPin className="w-4 h-4 text-[#2563EB]" />
                  )}
                  {req.location}
                </p>
              </div>

              <p className="text-[13px] text-[#52525B] bg-[#F7F6F2] rounded-2xl p-3">
                « {req.note} »
              </p>

              {req.status === 'pending' && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => respondToTutorRequest(req.id, 'declined')}
                    className="py-2.5 rounded-full bg-[#F5F4F0] hover:bg-[#EAE8E1] text-[#3F3F46] text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Refuser
                  </button>
                  <button
                    type="button"
                    onClick={() => respondToTutorRequest(req.id, 'accepted')}
                    className="py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Accepter
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Slots Tab */}
      {tab === 'slots' && (
        <div className="space-y-3.5">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="w-full py-3 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Proposer un nouveau créneau
          </button>

          {myTutorSlots.map((slot) => (
            <div
              key={slot.id}
              className="bg-white rounded-[22px] p-4 border border-[#ECEAE4] flex items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-bold">
                  {slot.subject}
                </span>
                <p className="text-[15px] font-bold text-[#111827]">{slot.dayLabel}</p>
                <div className="flex items-center gap-3 text-[12.5px] text-[#6B7280]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {slot.timeRange}
                  </span>
                  <span>· {slot.location}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeMyTutorSlot(slot.id)}
                aria-label="Supprimer ce créneau"
                className="w-9 h-9 rounded-full bg-[#FFF7ED] text-[#C2410C] flex items-center justify-center cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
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

            <div>
              <label className="block text-[12px] font-bold text-[#52525B] mb-1">Matière</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-bold text-[#52525B] mb-1">Jour</label>
                <input
                  type="text"
                  value={dayLabel}
                  onChange={(e) => setDayLabel(e.target.value)}
                  className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3 py-2.5 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-[#52525B] mb-1">Horaire</label>
                <input
                  type="text"
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3 py-2.5 text-[13.5px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('campus')}
                className={`py-2 rounded-full text-[13px] font-semibold cursor-pointer ${
                  mode === 'campus'
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F5F4F0] text-[#52525B]'
                }`}
              >
                Campus
              </button>
              <button
                type="button"
                onClick={() => setMode('visio')}
                className={`py-2 rounded-full text-[13px] font-semibold cursor-pointer ${
                  mode === 'visio'
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F5F4F0] text-[#52525B]'
                }`}
              >
                Visio
              </button>
            </div>

            {mode === 'campus' && (
              <div>
                <label className="block text-[12px] font-bold text-[#52525B] mb-1">Salle</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px]"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#2563EB] text-white text-[14px] font-bold cursor-pointer"
            >
              Publier le créneau
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
