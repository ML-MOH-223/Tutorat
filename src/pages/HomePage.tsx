import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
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
  const { tutors, tutorsLoading, sessions } = useApp();
  const { profile, user } = useAuth();
  const [query, setQuery] = useState('');
  const [marqueePaused, setMarqueePaused] = useState(false);

  const displayFirstName = profile?.prenom || user?.email?.split('@')[0] || '';
  const yearBadge =
    profile?.annee === 1
      ? '1re année'
      : profile?.annee === 2
      ? '2e année'
      : profile?.annee === 3
      ? '3e année'
      : null;

  const upcomingSessions = sessions.filter(
    (s) =>
      (s.status === 'confirmed' || s.status === 'pending') &&
      (!s.startsAtIso || new Date(s.startsAtIso).getTime() > Date.now())
  );
  const nextSession = upcomingSessions[0];
  const recommendedTutors = tutors.slice(0, 4);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/recherche?q=${encodeURIComponent(trimmed)}` : '/recherche');
  };

  return (
    <div className="px-5 pt-5 pb-6 space-y-6">
      {/* Top Brand Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo-promotutor.jpg"
            alt="PromoTutor"
            className="w-9 h-9 rounded-xl object-contain bg-white border border-[#ECEAE4] p-0.5 shadow-2xs"
          />
          <span className="text-[16px] font-extrabold tracking-tight text-[#111827]">
            Promo<span className="text-[#F97316]">Tutor</span>
          </span>
        </div>

        {yearBadge && (
          <button
            type="button"
            onClick={() => navigate('/profil')}
            className="px-3 py-1 rounded-full bg-white border border-[#ECEAE4] text-[12px] font-bold text-[#3F3F46] shadow-2xs hover:border-[#2563EB]/40 transition-colors cursor-pointer"
          >
            {yearBadge}
          </button>
        )}
      </div>

      {/* Greeting & Search */}
      <header className="space-y-4">
        <div>
          <p className="text-[14px] text-[#6B7280] font-medium">
            Bonjour {displayFirstName} <span aria-hidden="true">👋</span>
          </p>
          <h1 className="text-[28px] font-extrabold text-[#111827] leading-[1.14] tracking-tight mt-1">
            Besoin d&apos;un coup de{' '}
            <span className="text-[#2563EB]">main ?</span>
          </h1>
        </div>

        {/* Modern Search Pill */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center bg-white rounded-2xl p-1.5 pl-4 border border-[#E7E5DF] shadow-[0_6px_20px_rgba(15,23,42,0.05)] focus-within:border-[#2563EB] focus-within:ring-3 focus-within:ring-[#2563EB]/10 transition-all"
        >
          <Search className="w-[18px] h-[18px] text-[#9CA3AF] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une matière (SQL, Réseaux...)"
            className="flex-1 bg-transparent px-3 py-2 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none min-w-0"
          />
          <button
            type="submit"
            aria-label="Rechercher"
            className="w-10 h-10 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-95 text-white flex items-center justify-center shadow-xs transition-all cursor-pointer shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Tutor Space Quick Card */}
        <button
          type="button"
          onClick={() => navigate('/espace-tuteur')}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#EFF6FF] to-[#F8FAFC] border border-[#DBEAFE] hover:border-[#93C5FD] text-left transition-all active:scale-[0.99] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13.5px] font-extrabold text-[#1E3A8A] leading-tight truncate">
                {profile?.tuteur_valide
                  ? 'Mon espace tuteur'
                  : 'Vous êtes en 2e ou 3e année ?'}
              </p>
              <p className="text-[12px] text-[#3B82F6] font-medium truncate mt-0.5">
                {profile?.tuteur_valide
                  ? 'Gérer mes créneaux et demandes reçues'
                  : 'Ouvrir mon espace tuteur'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#2563EB] shrink-0" />
        </button>
      </header>

      {/* Matières — 5 BTS SIO & Bachelor Categories */}
      <section aria-labelledby="section-matieres">
        <div className="flex items-center justify-between mb-3">
          <h2 id="section-matieres" className="text-[17px] font-extrabold text-[#111827]">
            Matières
          </h2>
          <button
            type="button"
            onClick={() => navigate('/recherche')}
            className="text-[12.5px] font-bold text-[#2563EB] hover:underline cursor-pointer"
          >
            Explorer
          </button>
        </div>

        <div
          className="relative -mx-5 overflow-hidden py-1"
          onTouchStart={() => setMarqueePaused(true)}
          onTouchEnd={() => setMarqueePaused(false)}
          onTouchCancel={() => setMarqueePaused(false)}
        >
          {/* Soft edge fades */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-7 z-10 bg-gradient-to-r from-[#F7F6F2] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 z-10 bg-gradient-to-l from-[#F7F6F2] to-transparent"
          />

          <div className={`subjects-marquee-track ${marqueePaused ? 'is-paused' : ''}`}>
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1}
                className="flex items-center gap-3.5 pr-3.5"
              >
                {SUBJECT_CATEGORIES.map((cat) => (
                  <button
                    key={`${dup}-${cat.id}`}
                    type="button"
                    tabIndex={dup === 1 ? -1 : 0}
                    onClick={() => navigate(`/recherche?matiere=${cat.id}`)}
                    className="w-[82px] shrink-0 flex flex-col items-center gap-2 group cursor-pointer active:scale-95 transition-transform"
                  >
                    <div className="w-full aspect-square rounded-[22px] bg-white border border-[#ECEAE4] shadow-[0_4px_14px_rgba(15,23,42,0.04)] flex items-center justify-center group-hover:-translate-y-0.5 group-hover:border-[#BFDBFE] group-hover:shadow-[0_8px_20px_rgba(37,99,235,0.12)] transition-all">
                      <SubjectIcon id={cat.id} className="w-12 h-12" />
                    </div>
                    <span className="text-[12px] font-semibold text-[#3F3F46] truncate w-full text-center">
                      {cat.shortName}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Prochaine séance — Premium Hero Card */}
      <section aria-labelledby="section-next-session">
        <div className="flex items-center justify-between mb-3">
          <h2 id="section-next-session" className="text-[17px] font-extrabold text-[#111827]">
            Prochaine séance
          </h2>
          <button
            type="button"
            onClick={() => navigate('/seances')}
            className="text-[13px] font-bold text-[#2563EB] hover:underline cursor-pointer"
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
            className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] p-5 text-white shadow-[0_16px_34px_rgba(37,99,235,0.28)] cursor-pointer active:scale-[0.99] transition-all"
          >
            {/* Decorative soft glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 blur-2xl"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-white/18 text-[12.5px] font-bold backdrop-blur-xs">
                {nextSession.subject}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F97316] text-white text-[12px] font-extrabold shadow-xs">
                {nextSession.countdownBadge ??
                  (nextSession.status === 'pending' ? 'En attente' : 'Confirmée')}
              </span>
            </div>

            <div className="relative z-10 flex items-center gap-3.5 mt-4">
              <Avatar
                src={nextSession.tutorAvatar}
                alt={nextSession.tutorName}
                initials={nextSession.tutorInitials}
                bg={nextSession.tutorAvatarBg}
                size="lg"
                rounded="full"
                className="ring-2 ring-white/40"
              />
              <div className="min-w-0">
                <p className="text-[19px] font-extrabold leading-tight truncate">
                  {nextSession.tutorName}
                </p>
                <p className="text-[13.5px] text-white/80 mt-0.5">
                  Tuteur · {nextSession.tutorYear}
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-4 rounded-2xl bg-black/15 backdrop-blur-xs border border-white/10 px-4 py-3 space-y-2 text-[13.5px]">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Calendar className="w-4 h-4 text-white/85 shrink-0" />
                  {nextSession.dateLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Clock className="w-4 h-4 text-white/85 shrink-0" />
                  {nextSession.timeStart} – {nextSession.timeEnd}
                </span>
              </div>
              <div className="flex items-center gap-2 text-white/90 font-medium">
                {nextSession.mode === 'visio' ? (
                  <Video className="w-4 h-4 text-white/85 shrink-0" />
                ) : (
                  <MapPin className="w-4 h-4 text-white/85 shrink-0" />
                )}
                <span className="truncate">{nextSession.location}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[24px] bg-white border border-[#ECEAE4] p-5 shadow-[0_4px_16px_rgba(15,23,42,0.03)] flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[15px] font-extrabold text-[#111827] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#F97316] shrink-0" />
                Aucune séance planifiée
              </p>
              <p className="text-[13px] text-[#6B7280] leading-snug">
                Réserve un créneau gratuit avec un tuteur validé.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/recherche')}
              className="px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-[13px] font-bold shrink-0 shadow-xs cursor-pointer"
            >
              Réserver
            </button>
          </div>
        )}
      </section>

      {/* Tuteurs recommandés */}
      <section aria-labelledby="section-tutors">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h2 id="section-tutors" className="text-[17px] font-extrabold text-[#111827]">
              Tuteurs disponibles
            </h2>
            {!tutorsLoading && tutors.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[11.5px] font-extrabold">
                {tutors.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate('/recherche')}
            className="text-[13px] font-bold text-[#2563EB] hover:underline cursor-pointer"
          >
            Voir tout
          </button>
        </div>

        {tutorsLoading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="bg-white rounded-[24px] p-4 border border-[#ECEAE4] animate-pulse space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#EFECE6]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-28 bg-[#EFECE6] rounded-full" />
                    <div className="h-3 w-20 bg-[#F5F4F0] rounded-full" />
                  </div>
                </div>
                <div className="h-9 w-full bg-[#F7F6F2] rounded-xl" />
              </div>
            ))}
          </div>
        ) : recommendedTutors.length > 0 ? (
          <div className="space-y-3.5">
            {recommendedTutors.map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] text-center space-y-2.5">
            <p className="text-[15px] font-extrabold text-[#111827]">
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
