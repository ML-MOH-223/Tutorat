import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import {
  adminUpdateUserYear,
  fetchAdminApplications,
  fetchAdminProfiles,
  fetchSubjects,
  reviewTutorApplication,
  type AdminApplicationView,
  type AdminProfileRow,
  type DbSubject,
} from '../lib/tutorsApi';

export const AdminTutorsPage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, refreshProfile } = useAuth();
  const { showToast } = useApp();

  const [tab, setTab] = useState<'applications' | 'students'>('applications');
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<AdminApplicationView[]>([]);
  const [profiles, setProfiles] = useState<AdminProfileRow[]>([]);
  const [subjectsMap, setSubjectsMap] = useState<Map<string, DbSubject>>(new Map());
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<AdminApplicationView | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [apps, profs, subjs] = await Promise.all([
      fetchAdminApplications(),
      fetchAdminProfiles(),
      fetchSubjects(),
    ]);
    setApplications(apps);
    setProfiles(profs);
    const map = new Map<string, DbSubject>();
    for (const s of subjs) map.set(s.id, s);
    setSubjectsMap(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (profile?.role === 'admin') {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [profile?.role, loadData]);

  if (profile?.role !== 'admin') {
    return (
      <div className="px-5 pt-10 text-center space-y-4">
        <p className="text-[18px] font-extrabold text-[#111827]">Accès réservé aux administrateurs</p>
        <button
          type="button"
          onClick={() => navigate('/profil')}
          className="px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-[14px] font-bold cursor-pointer"
        >
          Retour au profil
        </button>
      </div>
    );
  }

  const pendingCount = applications.filter((a) => a.status === 'pending').length;

  const handleApprove = async (app: AdminApplicationView) => {
    setBusyId(app.id);
    const res = await reviewTutorApplication({
      applicationId: app.id,
      decision: 'approved',
    });
    setBusyId(null);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast('Tuteur validé avec succès');
    await Promise.all([loadData(), refreshProfile()]);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    const res = await reviewTutorApplication({
      applicationId: rejectTarget.id,
      decision: 'rejected',
      reason: rejectReason,
    });
    setBusyId(null);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast('Demande refusée');
    setRejectTarget(null);
    setRejectReason('');
    await loadData();
  };

  const handleYearChange = async (userId: string, year: 1 | 2 | 3) => {
    setBusyId(userId);
    const res = await adminUpdateUserYear(userId, year);
    setBusyId(null);
    if (res.error) {
      showToast(res.error);
      return;
    }
    showToast(`Année mise à jour (${year === 1 ? '1re' : `${year}e`} année)`);
    await Promise.all([loadData(), refreshProfile()]);
  };

  return (
    <div className="px-5 pt-5 pb-8 space-y-5">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-[14px] font-bold text-[#2563EB] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </button>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[12px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5" />
          Administration
        </span>
      </header>

      <div className="rounded-[26px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] p-5 text-white shadow-[0_12px_26px_rgba(37,99,235,0.22)]">
        <p className="text-[11.5px] font-bold uppercase tracking-wider text-white/80">
          VALIDATION DES TUTEURS
        </p>
        <h1 className="text-[22px] font-extrabold mt-1">Espace administrateur</h1>
        <p className="text-[13.5px] text-white/85 mt-1">
          {pendingCount > 0
            ? `${pendingCount} candidature${pendingCount > 1 ? 's' : ''} en attente de validation.`
            : 'Aucune candidature en attente pour le moment.'}
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 p-1 rounded-full bg-[#EFECE6]/80">
        <button
          type="button"
          onClick={() => setTab('applications')}
          className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
            tab === 'applications' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          Demandes ({pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setTab('students')}
          className={`py-2.5 rounded-full text-[14px] font-bold transition-all cursor-pointer ${
            tab === 'students' ? 'bg-white text-[#2563EB] shadow-xs' : 'text-[#52525B]'
          }`}
        >
          Étudiants ({profiles.length})
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-[24px] p-8 border border-[#ECEAE4] text-center text-[14px] text-[#6B7280]">
          Chargement...
        </div>
      ) : tab === 'applications' ? (
        applications.length === 0 ? (
          <div className="bg-white rounded-[24px] p-8 border border-[#ECEAE4] text-center space-y-2">
            <p className="text-[16px] font-bold text-[#111827]">Aucune demande</p>
            <p className="text-[13px] text-[#6B7280]">
              Les demandes des étudiants de 2e et 3e année apparaîtront ici.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {applications.map((app) => {
              const cand = app.candidate;
              const initials = cand
                ? `${cand.prenom[0] ?? ''}${cand.nom[0] ?? ''}`.toUpperCase()
                : '?';
              return (
                <article
                  key={app.id}
                  className="bg-white rounded-[24px] p-4 border border-[#ECEAE4] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#2563EB] font-extrabold text-[14px] flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[16px] font-extrabold text-[#111827] truncate">
                          {cand ? `${cand.prenom} ${cand.nom}` : 'Candidat'}
                        </p>
                        <p className="text-[12.5px] text-[#6B7280] truncate">
                          {cand
                            ? `${cand.annee === 1 ? '1re' : `${cand.annee}e`} année · ${cand.email}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    {app.status === 'pending' && (
                      <span className="px-2.5 py-1 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#D97706] text-[11.5px] font-bold shrink-0">
                        En attente
                      </span>
                    )}
                    {app.status === 'approved' && (
                      <span className="px-2.5 py-1 rounded-full bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488] text-[11.5px] font-bold shrink-0">
                        Validée
                      </span>
                    )}
                    {app.status === 'rejected' && (
                      <span className="px-2.5 py-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[11.5px] font-bold shrink-0">
                        Refusée
                      </span>
                    )}
                  </div>

                  {/* Matières demandées */}
                  <div className="flex flex-wrap gap-1.5">
                    {app.subject_ids.map((sid) => {
                      const subj = subjectsMap.get(sid);
                      return (
                        <span
                          key={sid}
                          className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-semibold"
                        >
                          {subj?.name ?? 'Matière'}
                        </span>
                      );
                    })}
                  </div>

                  {app.bio && (
                    <p className="text-[13px] text-[#52525B] bg-[#F7F6F2] rounded-2xl p-3">
                      {app.bio}
                    </p>
                  )}

                  {app.campus_room && (
                    <p className="text-[12.5px] text-[#6B7280]">
                      Salle habituelle : <strong className="text-[#111827]">{app.campus_room}</strong>
                    </p>
                  )}

                  {app.status === 'pending' && (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={busyId === app.id}
                        onClick={() => {
                          setRejectTarget(app);
                          setRejectReason('');
                        }}
                        className="py-2.5 rounded-full bg-[#F5F4F0] hover:bg-[#EAE8E1] text-[#3F3F46] text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        Refuser
                      </button>
                      <button
                        type="button"
                        disabled={busyId === app.id}
                        onClick={() => handleApprove(app)}
                        className="py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        Valider
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-3">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-[22px] p-4 border border-[#ECEAE4] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[15px] font-extrabold text-[#111827] truncate">
                    {p.prenom} {p.nom}
                  </p>
                  <p className="text-[12.5px] text-[#6B7280] truncate">{p.email}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F5F4F0] text-[#52525B] text-[11.5px] font-bold shrink-0">
                  {p.role === 'admin'
                    ? 'Admin'
                    : p.tuteur_valide
                    ? 'Tuteur validé'
                    : 'Étudiant'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F1EFEA]">
                <span className="text-[12.5px] font-semibold text-[#52525B] inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#2563EB]" />
                  Corriger l&apos;année :
                </span>
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3] as const).map((y) => (
                    <button
                      key={y}
                      type="button"
                      disabled={busyId === p.id || p.annee === y}
                      onClick={() => handleYearChange(p.id, y)}
                      className={`px-3 py-1 rounded-full text-[12px] font-bold transition-colors cursor-pointer ${
                        p.annee === y
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#F5F4F0] hover:bg-[#EAE8E1] text-[#3F3F46]'
                      }`}
                    >
                      {y === 1 ? '1re' : `${y}e`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-[380px] bg-white rounded-[28px] p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-extrabold text-[#111827]">Refuser la demande</h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Motif du refus (facultatif)..."
              className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F7F6F2] p-3 text-[14px] focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={busyId === rejectTarget.id}
              className="w-full py-3 rounded-full bg-[#DC2626] text-white text-[14px] font-bold cursor-pointer"
            >
              Confirmer le refus
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
