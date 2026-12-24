import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Calendar,
  ChevronRight,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { SUBJECT_CATEGORIES } from '../data/mockData';
import { SubjectIcon } from '../components/icons/SubjectIcons';
import { Avatar } from '../components/common/Avatar';
import { TutorCard } from '../components/common/TutorCard';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { student, tutors, tutorsLoading, sessions, unreadNotificationsCount } = useApp();
  const { profile } = useAuth();
  const displayFirstName = profile?.prenom || student.firstName;
  const [query, setQuery] = useState('');

  const upcomingSessions = sessions.filter(
    (s) => s.status === 'confirmed' || s.status === 'pending'
  );
  const nextSession = upcomingSessions[0];
  const recommendedTutors = tutors.slice(0, 4);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/recherche?q=${encodeURIComponent(trimmed)}` : '/recherche');
  };

  return (
    <div className="px-5 pt-6 pb-4 space-y-6">
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] text-[#52525B] font-medium">
            Bonjour {displayFirstName} <span aria-hidden="true">👋</span>
          </p>
          <h1 className="text-[28px] font-extrabold text-[#111827] leading-[1.15] tracking-tight mt-1">
            Besoin d&apos;un coup de
            <br />
            main ?
          </h1>
        </div>

        <button
          type="button"
          onClick={() => navigate('/notifications')}
          aria-label="Notifications"
          className="relative mt-2 w-11 h-11 rounded-full bg-white border border-[#ECEAE4] shadow-xs flex items-center justify-center text-[#111827] hover:bg-[#FAF9F5] transition-colors cursor-pointer shrink-0"
        >
          <Bell className="w-5 h-5" strokeWidth={2} />
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#F97316] ring-2 ring-white" />
          )}
        </button>
      </header>

      {/* Search bar + Tutor Space CTA */}
      <div className="space-y-3">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center bg-white rounded-full p-1.5 pl-4 border border-[#ECEAE4] shadow-[0_2px_10px_rgba(15,23,42,0.04)] focus-within:border-[#2563EB]/50 transition-colors"
        >
          <Search className="w-5 h-5 text-[#71717A] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une matière..."
            className="flex-1 bg-transparent px-3 py-2 text-[15px] text-[#111827] placeholder:text-[#71717A] focus:outline-none min-w-0"
          />
          <button
            type="submit"
            aria-label="Rechercher"
            className="w-11 h-10 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>

        <button
          type="button"
          onClick={() => navigate('/espace-tuteur')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[13px] font-semibold hover:bg-[#DBEAFE] transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Vous êtes tuteur ? Ouvrir mon espace</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {/* Matières */}
      <section aria-labelledby="section-matieres">
        <h2 id="section-matieres" className="text-[18px] font-extrabold text-[#111827] mb-3.5">
          Matières
        </h2>
        <div className="grid grid-cols-4 gap-3">
          {SUBJECT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/recherche?matiere=${cat.id}`)}
              className="flex flex-col items-center gap-2 group cursor-pointer"
            >
              <div className="w-full aspect-square rounded-[22px] bg-white border border-[#ECEAE4] shadow-[0_2px_10px_rgba(15,23,42,0.04)] flex items-center justify-center group-hover:scale-[1.03] group-hover:border-[#BFDBFE] transition-all">
                <SubjectIcon id={cat.id} className="w-12 h-12" />
              </div>
              <span className="text-[12px] font-medium text-[#3F3F46] truncate w-full text-center">
                {cat.shortName}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Prochaine séance */}
      <section aria-labelledby="section-next-session">
        <div className="flex items-center justify-between mb-3.5">
          <h2 id="section-next-session" className="text-[18px] font-extrabold text-[#111827]">
            Prochaine séance
          </h2>
          <button
            type="button"
            onClick={() => navigate('/seances')}
            className="text-[14px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Mes séances
          </button>
        </div>

        {nextSession ? (
          <div
            onClick={() => navigate('/seances')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') navigate('/seances');
            }}
            className="rounded-[28px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] p-5 text-white shadow-[0_14px_30px_rgba(37,99,235,0.28)] cursor-pointer hover:brightness-[1.02] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-3.5 py-1 rounded-full bg-white/20 text-[13px] font-semibold backdrop-blur-xs">
                {nextSession.subject}
              </span>
              <span className="px-3.5 py-1 rounded-full bg-[#F97316] text-white text-[13px] font-bold">
                {nextSession.countdownBadge ??
                  (nextSession.status === 'pending' ? 'En attente' : 'Confirmée')}
              </span>
            </div>

            <div className="flex items-center gap-3.5 mt-4">
              <Avatar
                src={nextSession.tutorAvatar}
                alt={nextSession.tutorName}
                initials={nextSession.tutorInitials}
                bg={nextSession.tutorAvatarBg}
                size="lg"
                rounded="full"
                className="ring-2 ring-white/40"
              />
              <div>
                <p className="text-[20px] font-extrabold leading-tight">
                  {nextSession.tutorName}
                </p>
                <p className="text-[14px] text-white/85 mt-0.5">
                  Tuteur · {nextSession.tutorYear}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-white/15 backdrop-blur-xs px-4 py-3.5 space-y-2 text-[14px]">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Calendar className="w-4 h-4 text-white/90 shrink-0" />
                  {nextSession.dateLabel}
                </span>
                <span className="inline-flex items-center gap-2 font-medium">
                  <Clock className="w-4 h-4 text-white/90 shrink-0" />
                  {nextSession.timeStart} – {nextSession.timeEnd}
                </span>
              </div>
              <div className="flex items-center gap-2 text-white/95 font-medium">
                {nextSession.mode === 'visio' ? (
                  <Video className="w-4 h-4 text-white/90 shrink-0" />
                ) : (
                  <MapPin className="w-4 h-4 text-white/90 shrink-0" />
                )}
                <span>{nextSession.location}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[24px] bg-white border border-[#ECEAE4] p-5 text-center space-y-2.5">
            <p className="text-[15px] font-bold text-[#111827]">
              Aucune séance prévue pour le moment
            </p>
            <p className="text-[13px] text-[#6B7280]">
              Trouve un tuteur de 2e ou 3e année pour préparer ton prochain TD ou partiel.
            </p>
            <button
              type="button"
              onClick={() => navigate('/recherche')}
              className="mt-1 px-4 py-2 rounded-full bg-[#2563EB] text-white text-[13px] font-bold cursor-pointer"
            >
              Trouver un tuteur
            </button>
          </div>
        )}
      </section>

      {/* Tuteurs recommandés */}
      <section aria-labelledby="section-tutors">
        <div className="flex items-center justify-between mb-3.5">
          <h2 id="section-tutors" className="text-[18px] font-extrabold text-[#111827]">
            Tuteurs recommandés
          </h2>
          <button
            type="button"
            onClick={() => navigate('/recherche')}
            className="text-[14px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Voir tout
          </button>
        </div>

        {tutorsLoading ? (
          <div className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] text-center text-[13.5px] text-[#6B7280]">
            Chargement des tuteurs validés...
          </div>
        ) : recommendedTutors.length > 0 ? (
          <div className="space-y-3.5">
            {recommendedTutors.map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] text-center space-y-2.5">
            <p className="text-[15px] font-bold text-[#111827]">
              Aucun tuteur validé pour le moment
            </p>
            <p className="text-[13px] text-[#6B7280]">
              Les étudiants de 2e et 3e année validés par un administrateur apparaîtront ici.
            </p>
            <button
              type="button"
              onClick={() => navigate('/espace-tuteur')}
              className="mt-1 px-4 py-2 rounded-full bg-[#2563EB] text-white text-[13px] font-bold cursor-pointer"
            >
              Ouvrir l&apos;espace tuteur
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
