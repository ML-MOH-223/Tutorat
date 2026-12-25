import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarCheck,
  Camera,
  ChevronRight,
  FileText,
  HelpCircle,
  LogOut,
  Mail,
  Pencil,
  Settings,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/common/Avatar';

type ActiveModal =
  | null
  | 'edit'
  | 'reviews'
  | 'help'
  | 'terms'
  | 'logout';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    sessions,
    userReviews,
    refreshTutors,
    showToast,
  } = useApp();
  const { profile, user, signOut, updateProfile, uploadAvatar } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const displayFirstName = profile?.prenom || '';
  const displayLastName = profile?.nom || '';
  const displayFullName =
    `${displayFirstName} ${displayLastName}`.trim() ||
    user?.email?.split('@')[0] ||
    'Mon profil';
  const displayYearNum: 1 | 2 | 3 = profile?.annee ?? 1;
  const displayYearLabel =
    displayYearNum === 1 ? '1re année' : `${displayYearNum}e année`;
  const displayEmail = profile?.email || user?.email || '';
  const displayInitials =
    `${displayFirstName[0] ?? ''}${displayLastName[0] ?? ''}`.toUpperCase() ||
    (user?.email?.[0] ?? 'U').toUpperCase();
  const memberSinceLabel = profile?.created_at
    ? new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(
        new Date(profile.created_at)
      )
    : 'récemment';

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

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    const res = await uploadAvatar(file);
    setUploadingPhoto(false);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast('Photo de profil mise à jour !');
    await refreshTutors();
  };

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
            <div className="relative shrink-0">
              <Avatar
                src={profile?.avatar_url ?? ''}
                alt={`${displayFirstName} ${displayLastName}`}
                initials={displayInitials}
                size="xl"
                rounded="2xl"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Changer ma photo de profil"
                title="Changer ma photo de profil"
                className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white border-2 border-white shadow-sm flex items-center justify-center cursor-pointer transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[21px] font-extrabold text-[#111827] leading-tight">
                    {displayFullName}
                  </h2>
                  <p className="text-[13.5px] text-[#6B7280] mt-0.5">
                    {displayYearLabel}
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

              <span className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488] text-[12px] font-bold">
                <BadgeCheck className="w-3.5 h-3.5" />
                {profile?.role === 'admin'
                  ? 'Administrateur'
                  : profile?.tuteur_valide
                  ? 'Tuteur validé'
                  : 'Étudiant vérifié'}
              </span>
              <p className="text-[13px] text-[#6B7280] mt-2">MediaSchool</p>
            </div>
          </div>

          {/* Email bar */}
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#F7F6F2] text-[13.5px] text-[#52525B]">
            <Mail className="w-4 h-4 text-[#71717A] shrink-0" />
            <span className="truncate">{displayEmail}</span>
          </div>

          {/* 2 real KPI tiles */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[#F4F8FF] py-3.5 px-2 text-center">
              <CalendarCheck className="w-4 h-4 text-[#2563EB] mx-auto" />
              <p className="text-[20px] font-extrabold text-[#111827] mt-1 leading-none">
                {totalSessions}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-1">séances</p>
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
                Tableau de bord administration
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

      {modal === 'reviews' && (
        <ModalWrapper title="Mes avis publiés" onClose={() => setModal(null)}>
          {userReviews.length === 0 ? (
            <p className="text-[14px] text-[#6B7280] text-center py-4">
              Tu n&apos;as pas encore publié d&apos;avis.
            </p>
          ) : (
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
                  {rev.comment && <p className="text-[13px] text-[#52525B]">{rev.comment}</p>}
                  <p className="text-[11px] text-[#9CA3AF]">{rev.dateLabel}</p>
                </div>
              ))}
            </div>
          )}
        </ModalWrapper>
      )}

      {modal === 'help' && (
        <ModalWrapper title="Aide et contact" onClose={() => setModal(null)}>
          <div className="space-y-3 text-[14px] text-[#52525B]">
            <p>
              Une question sur une séance, une erreur d&apos;année d&apos;étude ou la validation
              tuteur ? Contacte l&apos;administrateur PromoTutor :
            </p>
            <div className="p-3.5 rounded-2xl bg-[#F7F6F2] text-[13.5px] space-y-1">
              <p className="font-bold text-[#111827]">Support PromoTutor · MediaSchool</p>
              <a
                href="mailto:mamadou.traore@mediaschool.me"
                className="text-[#2563EB] font-semibold hover:underline break-all"
              >
                mamadou.traore@mediaschool.me
              </a>
            </div>
          </div>
        </ModalWrapper>
      )}

      {modal === 'terms' && (
        <ModalWrapper title="Conditions d'utilisation" onClose={() => setModal(null)}>
          <div className="space-y-3 text-[13.5px] text-[#52525B] max-h-[55vh] overflow-y-auto leading-relaxed">
            <p>
              PromoTutor est une plateforme d&apos;entraide gratuite réservée aux étudiants
              disposant d&apos;une adresse <strong>@mediaschool.me</strong>.
            </p>
            <div>
              <p className="font-bold text-[#111827] mb-1">Données collectées</p>
              <p>
                Nous enregistrons uniquement les informations nécessaires au service : ton prénom,
                ton nom, ton adresse e-mail étudiante, ton année d&apos;étude, ta photo de profil
                (facultative), tes créneaux et séances réservées, ainsi que les avis que tu publies.
              </p>
            </div>
            <div>
              <p className="font-bold text-[#111827] mb-1">Usage de tes données</p>
              <p>
                Ces données servent exclusivement à organiser les séances de tutorat entre
                promotions et à afficher les tuteurs validés (avec leur photo de profil si
                renseignée, sans jamais publier ton e-mail ni ton nom complet). Elles ne sont ni
                vendues ni partagées à des tiers.
              </p>
            </div>
            <div>
              <p className="font-bold text-[#111827] mb-1">Demander la suppression</p>
              <p>
                Tu peux demander la modification ou la suppression complète de ton compte et de
                tes données à tout moment en écrivant depuis ton adresse étudiante à{' '}
                <a
                  href="mailto:mamadou.traore@mediaschool.me"
                  className="text-[#2563EB] font-semibold hover:underline"
                >
                  mamadou.traore@mediaschool.me
                </a>
                .
              </p>
            </div>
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
