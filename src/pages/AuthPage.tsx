import React, { useState } from 'react';
import { GraduationCap, Lock, Mail, User, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/layout/MobileShell';

export const AuthPage: React.FC = () => {
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [annee, setAnnee] = useState<1 | 2 | 3>(1);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res.error) setErrorMsg(res.error);
      } else {
        if (!prenom.trim() || !nom.trim()) {
          setErrorMsg('Merci de renseigner ton prénom et ton nom.');
          return;
        }
        const res = await signUp({ email, password, prenom, nom, annee });
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsEmailConfirmation) {
          setInfoMsg(
            `Compte créé ! Un lien de confirmation a été envoyé à ${email.trim().toLowerCase()}. Clique dessus puis connecte-toi.`
          );
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileShell hideBottomNav>
      <div className="px-5 pt-10 pb-8 space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-[20px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(37,99,235,0.28)]">
            <GraduationCap className="w-7 h-7" />
          </div>
          <h1 className="text-[26px] font-extrabold text-[#111827] tracking-tight">
            PromoTutor
          </h1>
          <p className="text-[14px] text-[#6B7280]">
            Le tutorat entre promos réservé aux étudiants{' '}
            <span className="font-semibold text-[#2563EB]">@mediaschool.me</span>
          </p>
        </div>

        {/* Mode switch */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-[#EFECE6]/80">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#2563EB] shadow-xs'
                : 'text-[#52525B] hover:text-[#111827]'
            }`}
          >
            Connexion
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
              mode === 'signup'
                ? 'bg-white text-[#2563EB] shadow-xs'
                : 'text-[#52525B] hover:text-[#111827]'
            }`}
          >
            Inscription
          </button>
        </div>

        {/* Form card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-[28px] p-5 border border-[#ECEAE4] shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4"
        >
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[13px] font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488] text-[13px] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'signup' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-bold text-[#52525B] mb-1.5">
                    Prénom
                  </label>
                  <div className="flex items-center gap-2 rounded-2xl bg-[#F7F6F2] border border-[#ECEAE4] px-3 py-2.5 focus-within:border-[#2563EB]">
                    <User className="w-4 h-4 text-[#71717A] shrink-0" />
                    <input
                      type="text"
                      required
                      value={prenom}
                      onChange={(e) => setPrenom(e.target.value)}
                      placeholder="Mamadou"
                      className="w-full bg-transparent text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#52525B] mb-1.5">
                    Nom
                  </label>
                  <div className="flex items-center gap-2 rounded-2xl bg-[#F7F6F2] border border-[#ECEAE4] px-3 py-2.5 focus-within:border-[#2563EB]">
                    <input
                      type="text"
                      required
                      value={nom}
                      onChange={(e) => setNom(e.target.value)}
                      placeholder="Traoré"
                      className="w-full bg-transparent text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#52525B] mb-1.5">
                  Année d&apos;étude
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setAnnee(y)}
                      className={`py-2.5 rounded-2xl text-[13px] font-bold border transition-colors cursor-pointer ${
                        annee === y
                          ? 'bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]'
                          : 'bg-[#F7F6F2] border-[#ECEAE4] text-[#52525B]'
                      }`}
                    >
                      {y === 1 ? '1re année' : `${y}e année`}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[12px] font-bold text-[#52525B] mb-1.5">
              Adresse e-mail étudiante
            </label>
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#F7F6F2] border border-[#ECEAE4] px-3.5 py-2.5 focus-within:border-[#2563EB]">
              <Mail className="w-4 h-4 text-[#71717A] shrink-0" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom.nom@mediaschool.me"
                autoComplete="email"
                className="w-full bg-transparent text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-bold text-[#52525B] mb-1.5">
              Mot de passe
            </label>
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#F7F6F2] border border-[#ECEAE4] px-3.5 py-2.5 focus-within:border-[#2563EB]">
              <Lock className="w-4 h-4 text-[#71717A] shrink-0" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 caractères"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full bg-transparent text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-[15px] font-bold shadow-xs transition-colors cursor-pointer mt-2"
          >
            {submitting
              ? 'Chargement...'
              : mode === 'login'
              ? 'Se connecter'
              : 'Créer mon compte'}
          </button>
        </form>

        <p className="text-center text-[12.5px] text-[#9CA3AF]">
          PromoTutor · version 1.0
        </p>
      </div>
    </MobileShell>
  );
};
