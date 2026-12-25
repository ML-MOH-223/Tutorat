import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await signIn(email, password);
      if (res.error) setErrorMsg(res.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full bg-gradient-to-br from-[#DBEAFE] via-[#F7F6F2] to-[#FFEDD5] p-3 sm:p-5 flex items-center justify-center overflow-hidden">
      {/* Vivid PromoTutor ambient mesh blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-28 w-[420px] h-[420px] rounded-full bg-[#2563EB]/25 blur-[90px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-28 w-[440px] h-[440px] rounded-full bg-[#F97316]/25 blur-[95px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-white/50 blur-[80px]"
      />
      {/* Subtle architectural dot pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage: 'radial-gradient(rgba(37, 99, 235, 0.22) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      <div className="relative z-10 w-full max-w-[920px] bg-white/95 backdrop-blur-xl rounded-[30px] border border-white shadow-[0_30px_90px_rgba(30,58,138,0.14),0_0_0_1px_rgba(255,255,255,0.8)] p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Left Panel — PromoTutor Blue + Orange Accent Card */}
        <div className="hidden md:flex md:col-span-6 relative rounded-[24px] bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] p-7 lg:p-8 text-white flex-col justify-between overflow-hidden">
          {/* Subtle decorative light orbs inside blue panel */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-[#60A5FA]/25 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-16 w-60 h-60 rounded-full bg-[#F97316]/20 blur-2xl"
          />
          <div className="relative z-10 space-y-3">
            <h2 className="text-[28px] lg:text-[30px] font-extrabold leading-[1.18] tracking-tight">
              Simplifie la gestion avec ton{' '}
              <span className="relative inline-block">
                tableau de bord.
                <svg
                  viewBox="0 0 220 14"
                  fill="none"
                  className="absolute -bottom-2 left-0 w-full h-3"
                  aria-hidden="true"
                >
                  <path
                    d="M4 10C62 2.5 154 2 216 9.5"
                    stroke="#F97316"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
            <p className="text-[13.5px] text-white/90 leading-relaxed max-w-[330px] pt-1">
              Valide les tuteurs, suis les séances et gère le catalogue des matières depuis un
              espace clair et sécurisé.
            </p>
          </div>

          {/* Warm stylized mentor & student illustration */}
          <div className="relative z-10 mt-4 flex items-end justify-center">
            <svg viewBox="0 0 340 215" fill="none" className="w-full max-w-[260px] h-auto" aria-hidden="true">
              <ellipse cx="170" cy="202" rx="125" ry="12" fill="#FFFFFF" fillOpacity="0.22" />

              <g>
                <rect x="64" y="138" width="68" height="64" rx="22" fill="#FDE68A" />
                <path d="M74 138h48v64H74z" fill="#FEF3C7" />
                <path d="M84 138l14 20 14-20" fill="#FFFFFF" />
                <circle cx="98" cy="102" r="24" fill="#FDBA74" />
                <path d="M75 96c2-18 16-24 26-23 12 1 20 9 21 22-6-6-16-8-25-7-9 1-16 4-22 8z" fill="#451A03" />
                <circle cx="90" cy="103" r="6" stroke="#1F2937" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.45" />
                <circle cx="106" cy="103" r="6" stroke="#1F2937" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.45" />
                <path d="M96 103h4" stroke="#1F2937" strokeWidth="2.2" />
                <path d="M93 114c3 3 7 3 10 0" stroke="#7C2D12" strokeWidth="2.2" strokeLinecap="round" />
                <rect x="86" y="160" width="22" height="26" rx="5" fill="#FFFFFF" />
                <rect x="84" y="157" width="26" height="6" rx="3" fill="#78350F" />
                <rect x="86" y="170" width="22" height="8" fill="#D97706" fillOpacity="0.35" />
              </g>

              <g>
                <rect x="196" y="136" width="76" height="66" rx="24" fill="#FEF08A" />
                <circle cx="234" cy="100" r="23" fill="#FED7AA" />
                <path d="M209 108c-2-22 9-36 25-36 17 0 28 14 26 36-5-14-12-20-26-20-13 0-20 6-25 20z" fill="#111827" />
                <circle cx="226" cy="101" r="5.5" stroke="#1F2937" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.45" />
                <circle cx="242" cy="101" r="5.5" stroke="#1F2937" strokeWidth="2.2" fill="#FFFFFF" fillOpacity="0.45" />
                <path d="M231.5 101h5" stroke="#1F2937" strokeWidth="2.2" />
                <path d="M229 112c3 2.5 7 2.5 10 0" stroke="#7C2D12" strokeWidth="2.2" strokeLinecap="round" />
                <rect x="206" y="162" width="44" height="30" rx="6" fill="#2563EB" />
                <rect x="212" y="169" width="20" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.85" />
                <rect x="212" y="176" width="30" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.55" />
              </g>

              <rect x="148" y="64" width="44" height="44" rx="14" fill="#FFFFFF" fillOpacity="0.95" />
              <path
                d="M162 86l6 6 11-12"
                stroke="#F97316"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Right Panel — Centered Clean Form (Admin Login Only, NO public signup) */}
        <div className="md:col-span-6 px-4 py-5 sm:px-8 sm:py-6 flex flex-col justify-center">
          <div className="w-full max-w-[350px] mx-auto space-y-4">
            {/* Official PromoTutor Logo */}
            <div className="flex justify-center">
              <img
                src="/logo-promotutor.jpg"
                alt="PromoTutor"
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain"
              />
            </div>

            {/* Heading */}
            <div className="text-center space-y-1">
              <h1 className="text-[24px] sm:text-[26px] font-extrabold text-[#111827] tracking-tight">
                Bon retour
              </h1>
              <p className="text-[13px] text-[#6B7280]">
                Connecte-toi à ton espace administrateur
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[13px] font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Adresse e-mail administrateur"
                  autoComplete="email"
                  className="w-full rounded-2xl bg-[#F7F6F2] border border-[#ECEAE4] px-4 py-3 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/15 transition-all"
                />
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mot de passe"
                  autoComplete="current-password"
                  className="w-full rounded-2xl bg-[#F7F6F2] border border-[#ECEAE4] px-4 pr-11 py-3 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#52525B] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:brightness-105 disabled:opacity-60 text-white text-[14.5px] font-bold shadow-[0_10px_24px_rgba(37,99,235,0.28)] transition-all cursor-pointer mt-1"
              >
                {submitting ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>

            <p className="text-[11.5px] text-[#9CA3AF] text-center">
              Accès réservé aux administrateurs · Aucune inscription publique
            </p>

            <div className="text-center">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6B7280] hover:text-[#2563EB] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Retour à l&apos;application étudiante
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
