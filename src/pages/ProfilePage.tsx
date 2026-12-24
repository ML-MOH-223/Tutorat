import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlarmClock,
  BadgeCheck,
  Bell,
  CalendarCheck,
  ChevronRight,
  FileText,
  HelpCircle,
  LogOut,
  Mail,
  Pencil,
  Settings,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/common/Avatar';

type ActiveModal =
  | null
  | 'edit'
  | 'followed'
  | 'reviews'
  | 'help'
  | 'terms'
  | 'logout';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    student,
    tutors,
    followedTutorIds,
    sessions,
    userReviews,
    preferences,
    togglePreference,
    showToast,
  } = useApp();
  const { profile, user, signOut, updateProfile } = useAuth();

  const displayFirstName = profile?.prenom || student.firstName;
  const displayLastName = profile?.nom || student.lastName;
  const displayYearNum: 1 | 2 | 3 = profile?.annee ?? 1;
  const displayYearLabel =
    displayYearNum === 1 ? '1re année' : `${displayYearNum}e année`;
  const displayEmail = profile?.email || user?.email || student.email;
  const displayInitials =
    `${displayFirstName[0] ?? ''}${displayLastName[0] ?? ''}`.toUpperCase() ||
    student.initials;
  const memberSinceLabel = profile?.created_at
    ? new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(
        new Date(profile.created_at)
      )
    : student.memberSince;

  const [modal, setModal] = useState<ActiveModal>(null);
  const [editFirstName, setEditFirstName] = useState(displayFirstName);
  const [editLastName, setEditLastName] = useState(displayLastName);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const upcomingCount = sessions.filter(
    (s) => s.status === 'confirmed' || s.status === 'pending'
  ).length;
  const pastCount = sessions.filter((s) => s.status === 'completed').length;
  const totalSessions = upcomingCount + pastCount;

  const avgRatingGiven =
    userReviews.length > 0
      ? (
          userReviews.reduce((acc, r) => acc + r.rating, 0) / userReviews.length
        )
          .toFixed(1)
          .replace('.', ',')
      : '—';

  const followedTutors = tutors.filter((t) => followedTutorIds.includes(t.id));
  const followedNamesSummary =
    followedTutors.length > 0
      ? followedTutors.map((t) => t.firstName).join(', ')
      : 'Aucun tuteur suivi';

  const openEditModal = () => {
    setEditFirstName(displayFirstName);
    setEditLastName(displayLastName);
    setProfileError(null);
    setModal('edit');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    const res = await updateProfile({
      prenom: editFirstName.trim() || displayFirstName,
      nom: editLastName.trim() || displayLastName,
    });
    setSavingProfile(false);
    if (res.error) {
      setProfileError(res.error);
      return;
    }
    showToast('Profil enregistré dans Supabase');
    setModal(null);
  };

  return (
    <div className="px-5 pt-6 pb-6 space-y-6">
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-extrabold text-[#111827] leading-tight tracking-tight">
            Profil
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">Mon compte étudiant</p>
        </div>

        <button
          type="button"
          onClick={openEditModal}
          aria-label="Paramètres du profil"
          className="w-11 h-11 rounded-full bg-white border border-[#ECEAE4] shadow-xs flex items-center justify-center text-[#111827] hover:bg-[#FAF9F5] transition-colors cursor-pointer"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Profile Card */}
      <section className="space-y-3">
        <div className="bg-white rounded-[28px] p-5 border border-[#ECEAE4] shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-start gap-3.5">
            <Avatar
              src={profile ? '' : student.avatar}
              alt={`${displayFirstName} ${displayLastName}`}
              initials={displayInitials}
              size="xl"
              rounded="2xl"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[21px] font-extrabold text-[#111827] leading-tight">
                    {displayFirstName} {displayLastName}
                  </h2>
                  <p className="text-[13.5px] text-[#6B7280] mt-0.5">
                    {displayYearLabel} · {student.degree}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openEditModal}
                  aria-label="Modifier le profil"
                  className="w-9 h-9 rounded-full bg-[#F7F6F2] border border-[#ECEAE4] flex items-center justify-center text-[#3F3F46] hover:bg-[#EFECE6] cursor-pointer shrink-0"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>

              {student.verified && (
                <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488] text-[12px] font-bold">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {profile?.role === 'admin'
                    ? 'Administrateur'
                    : profile?.tuteur_valide
                    ? 'Tuteur validé'
                    : 'Étudiant vérifié'}
                </span>
              )}
              <p className="text-[13px] text-[#6B7280] mt-2">MediaSchool</p>
            </div>
          </div>

          {/* Email bar */}
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#F7F6F2] text-[13.5px] text-[#52525B]">
            <Mail className="w-4 h-4 text-[#71717A] shrink-0" />
            <span className="truncate">{displayEmail}</span>
          </div>

          {/* 3 KPI tiles */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#F4F8FF] py-3.5 px-2 text-center">
              <CalendarCheck className="w-4 h-4 text-[#2563EB] mx-auto" />
              <p className="text-[20px] font-extrabold text-[#111827] mt-1 leading-none">
                {totalSessions}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-1">séances</p>
            </div>
            <div className="rounded-2xl bg-[#F4F8FF] py-3.5 px-2 text-center">
              <UserCheck className="w-4 h-4 text-[#2563EB] mx-auto" />
              <p className="text-[20px] font-extrabold text-[#111827] mt-1 leading-none">
                {followedTutors.length}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-1">tuteurs</p>
            </div>
            <div className="rounded-2xl bg-[#F4F8FF] py-3.5 px-2 text-center">
              <Star className="w-4 h-4 text-[#2563EB] mx-auto" />
              <p className="text-[20px] font-extrabold text-[#111827] mt-1 leading-none">
                {avgRatingGiven}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-1">avis donnés</p>
            </div>
          </div>
        </div>

        <p className="text-center text-[13px] text-[#71717A]">
          Membre depuis {memberSinceLabel}
        </p>
      </section>

      {/* Mon activité */}
      <section className="space-y-2.5">
        <h2 className="text-[17px] font-extrabold text-[#111827]">Mon activité</h2>
        <div className="bg-white rounded-[24px] border border-[#ECEAE4] divide-y divide-[#F1EFEA] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
          <button
            type="button"
            onClick={() => navigate('/seances')}
            className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#FAF9F5] transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-bold text-[#111827]">Mes séances</p>
              <p className="text-[13px] text-[#6B7280] truncate">
                {upcomingCount} à venir · {pastCount} passées
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#9CA3AF] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal('followed')}
            className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#FAF9F5] transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-bold text-[#111827]">Mes tuteurs suivis</p>
              <p className="text-[13px] text-[#6B7280] truncate">{followedNamesSummary}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#9CA3AF] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal('reviews')}
            className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#FAF9F5] transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Star className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-bold text-[#111827]">Mes avis</p>
              <p className="text-[13px] text-[#6B7280] truncate">
                {userReviews.length} avis publiés
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#9CA3AF] shrink-0" />
          </button>
        </div>
      </section>

      {/* Préférences */}
      <section className="space-y-2.5">
        <h2 className="text-[17px] font-extrabold text-[#111827]">Préférences</h2>
        <div className="bg-white rounded-[24px] border border-[#ECEAE4] divide-y divide-[#F1EFEA] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
          <ToggleRow
            icon={<Bell className="w-5 h-5 text-[#0D9488]" />}
            title="Notifications"
            subtitle="Rappels de séance et réponses des tuteurs"
            checked={preferences.notifications}
            onChange={() => togglePreference('notifications')}
          />
          <ToggleRow
            icon={<AlarmClock className="w-5 h-5 text-[#0D9488]" />}
            title="Rappels 1 h avant"
            subtitle="Une alerte avant chaque séance"
            checked={preferences.reminderOneHour}
            onChange={() => togglePreference('reminderOneHour')}
          />
          <ToggleRow
            icon={<Mail className="w-5 h-5 text-[#0D9488]" />}
            title="Messages des tuteurs"
            subtitle="Recevoir un e-mail quand un tuteur répond"
            checked={preferences.tutorEmailMessages}
            onChange={() => togglePreference('tutorEmailMessages')}
          />
        </div>
      </section>

      {/* Compte */}
      <section className="space-y-2.5">
        <h2 className="text-[17px] font-extrabold text-[#111827]">Compte</h2>
        <div className="bg-white rounded-[24px] border border-[#ECEAE4] divide-y divide-[#F1EFEA] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
          {profile?.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="flex-1 text-[15px] font-semibold text-[#2563EB]">
                Administration · Valider les tuteurs
              </span>
              <ChevronRight className="w-5 h-5 text-[#2563EB] shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('/espace-tuteur')}
            className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#FAF9F5] transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#F5F4F0] text-[#3F3F46] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="flex-1 text-[15px] font-semibold text-[#111827]">
              Ouvrir mon espace tuteur
            </span>
            <ChevronRight className="w-5 h-5 text-[#9CA3AF] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal('help')}
            className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#FAF9F5] transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#F5F4F0] text-[#3F3F46] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <span className="flex-1 text-[15px] font-semibold text-[#111827]">
              Aide et contact
            </span>
            <ChevronRight className="w-5 h-5 text-[#9CA3AF] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal('terms')}
            className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#FAF9F5] transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#F5F4F0] text-[#3F3F46] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <span className="flex-1 text-[15px] font-semibold text-[#111827]">
              Conditions d&apos;utilisation
            </span>
            <ChevronRight className="w-5 h-5 text-[#9CA3AF] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setModal('logout')}
            className="w-full flex items-center gap-3.5 p-4 text-left hover:bg-[#FFF7ED]/60 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#FFF7ED] text-[#C2410C] flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" />
            </div>
            <span className="flex-1 text-[15px] font-semibold text-[#C2410C]">
              Se déconnecter
            </span>
          </button>
        </div>
      </section>

      <p className="text-center text-[13px] text-[#9CA3AF] pt-1">
        PromoTutor · version 1.0
      </p>

      {/* Modals */}
      {modal === 'edit' && (
        <ModalWrapper title="Modifier mon profil" onClose={() => setModal(null)}>
          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            {profileError && (
              <p className="text-[13px] text-[#B91C1C] bg-[#FEF2F2] rounded-xl px-3 py-2">
                {profileError}
              </p>
            )}
            <div>
              <label className="block text-[12px] font-bold text-[#52525B] mb-1">
                Prénom
              </label>
              <input
                type="text"
                required
                value={editFirstName}
                onChange={(e) => setEditFirstName(e.target.value)}
                className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#52525B] mb-1">
                Nom
              </label>
              <input
                type="text"
                required
                value={editLastName}
                onChange={(e) => setEditLastName(e.target.value)}
                className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#52525B] mb-1">
                Année d&apos;étude
              </label>
              <div className="rounded-xl border border-[#ECEAE4] bg-[#F5F4F0] px-3.5 py-2.5 text-[14px] text-[#6B7280]">
                {displayYearLabel} (verrouillée)
              </div>
              <p className="text-[11.5px] text-[#9CA3AF] mt-1">
                Seul un administrateur peut corriger ton année d&apos;étude.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-3 rounded-full bg-[#2563EB] disabled:opacity-60 text-white text-[14px] font-bold cursor-pointer mt-2"
            >
              {savingProfile ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </form>
        </ModalWrapper>
      )}

      {modal === 'followed' && (
        <ModalWrapper title="Mes tuteurs suivis" onClose={() => setModal(null)}>
          <div className="space-y-3 max-h-[55vh] overflow-y-auto">
            {followedTutors.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setModal(null);
                  navigate(`/tuteur/${t.id}`);
                }}
                className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#F7F6F2] hover:bg-[#EFECE6] text-left cursor-pointer"
              >
                <Avatar
                  src={t.avatar}
                  alt={t.fullName}
                  initials={t.initials}
                  bg={t.avatarBg}
                  size="sm"
                  rounded="full"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold text-[#111827]">{t.fullName}</p>
                  <p className="text-[12px] text-[#6B7280] truncate">
                    {t.year} · {t.subjects.join(', ')}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
              </button>
            ))}
          </div>
        </ModalWrapper>
      )}

      {modal === 'reviews' && (
        <ModalWrapper title="Mes avis publiés" onClose={() => setModal(null)}>
          <div className="space-y-3 max-h-[55vh] overflow-y-auto">
            {userReviews.map((rev) => (
              <div key={rev.id} className="p-3.5 rounded-2xl bg-[#F7F6F2] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14px] font-bold text-[#111827]">
                    {rev.tutorName} · {rev.subject}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#111827]">
                    <Star className="w-3.5 h-3.5 text-[#F97316] fill-[#F97316]" />
                    {rev.rating}
                  </span>
                </div>
                <p className="text-[13px] text-[#52525B]">{rev.comment}</p>
                <p className="text-[11px] text-[#9CA3AF]">{rev.dateLabel}</p>
              </div>
            ))}
          </div>
        </ModalWrapper>
      )}

      {modal === 'help' && (
        <ModalWrapper title="Aide et contact" onClose={() => setModal(null)}>
          <div className="space-y-3 text-[14px] text-[#52525B]">
            <p>
              Une question sur une séance, une salle ou le tutorat entre promos ? Notre équipe
              étudiante répond sous 24 h.
            </p>
            <div className="p-3.5 rounded-2xl bg-[#F7F6F2] text-[13px] space-y-1">
              <p className="font-bold text-[#111827]">Support PromoTutor</p>
              <p>support@promotutor.etu-lyon2.fr</p>
              <p>Bureau des étudiants · Bâtiment A, RDC</p>
            </div>
          </div>
        </ModalWrapper>
      )}

      {modal === 'terms' && (
        <ModalWrapper title="Conditions d'utilisation" onClose={() => setModal(null)}>
          <div className="space-y-2.5 text-[13.5px] text-[#52525B] max-h-[50vh] overflow-y-auto">
            <p>
              PromoTutor est une plateforme d&apos;entraide gratuite réservée aux étudiants
              vérifiés de l&apos;université.
            </p>
            <p>
              En réservant un créneau, vous vous engagez à prévenir votre tuteur au moins 2 heures
              à l&apos;avance en cas d&apos;empêchement.
            </p>
            <p>
              Les échanges se déroulent dans le respect et la bienveillance, sur le campus ou en
              visioconférence.
            </p>
          </div>
        </ModalWrapper>
      )}

      {modal === 'logout' && (
        <ModalWrapper title="Se déconnecter ?" onClose={() => setModal(null)}>
          <p className="text-[14px] text-[#52525B] mb-4">
            Tu seras redirigé vers l&apos;écran de connexion PromoTutor.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="py-2.5 rounded-full bg-[#F5F4F0] text-[#111827] text-[14px] font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={async () => {
                setModal(null);
                await signOut();
              }}
              className="py-2.5 rounded-full bg-[#EA580C] text-white text-[14px] font-bold cursor-pointer"
            >
              Se déconnecter
            </button>
          </div>
        </ModalWrapper>
      )}
    </div>
  );
};

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: () => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  title,
  subtitle,
  checked,
  onChange,
}) => (
  <div className="flex items-center gap-3.5 p-4">
    <div className="w-10 h-10 rounded-full bg-[#E6F7F5] flex items-center justify-center shrink-0">
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-[15px] font-bold text-[#111827]">{title}</p>
      <p className="text-[13px] text-[#6B7280] truncate">{subtitle}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      onClick={onChange}
      className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
        checked ? 'bg-[#2563EB]' : 'bg-[#D6D3CD]'
      }`}
    >
      <span
        className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

const ModalWrapper: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
    <div className="w-full max-w-[380px] bg-white rounded-[28px] p-5 shadow-xl">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-[18px] font-extrabold text-[#111827]">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);
