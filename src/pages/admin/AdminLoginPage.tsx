import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock, Mail, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="min-h-screen w-full bg-[#F7F6F2] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[420px] space-y-6">
        {/* Brand */}
        <div className="text-center space-y-2.5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(37,99,235,0.25)]">
            <Users className="w-6 h-6" />
          </div>
          <h1 className="text-[24px] font-extrabold text-[#111827] tracking-tight">
            PromoTutor Administration
          </h1>
          <p className="text-[14px] text-[#6B7280]">
            Connexion réservée aux administrateurs de l&apos;école.
          </p>
        </div>

        {/* Login card (NO public signup) */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-[24px] p-6 border border-[#ECEAE4] shadow-[0_4px_20px_rgba(15,23,42,0.04)] space-y-4"
        >
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[13px] font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-[12.5px] font-bold text-[#3F3F46] mb-1.5">
              Adresse e-mail administrateur
            </label>
            <div className="flex items-center gap-2.5 rounded-xl bg-[#F7F6F2] border border-[#ECEAE4] px-3.5 py-2.5 focus-within:border-[#2563EB]">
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
            <label className="block text-[12.5px] font-bold text-[#3F3F46] mb-1.5">
              Mot de passe
            </label>
            <div className="flex items-center gap-2.5 rounded-xl bg-[#F7F6F2] border border-[#ECEAE4] px-3.5 py-2.5 focus-within:border-[#2563EB]">
              <Lock className="w-4 h-4 text-[#71717A] shrink-0" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Votre mot de passe"
                autoComplete="current-password"
                className="w-full bg-transparent text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-[14.5px] font-bold transition-colors cursor-pointer"
          >
            {submitting ? 'Connexion...' : 'Se connecter à l’administration'}
          </button>

          <p className="text-[12px] text-[#9CA3AF] text-center pt-1">
            L&apos;inscription publique est désactivée sur cet espace. Contactez un
            administrateur pour obtenir un accès.
          </p>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6B7280] hover:text-[#111827] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à l&apos;application étudiante
          </button>
        </div>
      </div>
    </div>
  );
};
