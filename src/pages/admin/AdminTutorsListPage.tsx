import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PauseCircle,
  PlayCircle,
  Search,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  adminSetTutorActive,
  fetchAdminTutorsDetailed,
  type AdminTutorRow,
} from '../../lib/adminApi';
import { useAuth } from '../../context/AuthContext';

export const AdminTutorsListPage: React.FC = () => {
  const { refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tutors, setTutors] = useState<AdminTutorRow[]>([]);
  const [allSubjects, setAllSubjects] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Suspend modal
  const [suspendTarget, setSuspendTarget] = useState<AdminTutorRow | null>(null);
  const [cancelConfirmed, setCancelConfirmed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await fetchAdminTutorsDetailed();
    setTutors(res.tutors);
    setAllSubjects(res.allSubjectNames);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tutors.filter((t) => {
      if (subjectFilter !== 'all' && !t.subjects.includes(subjectFilter)) return false;
      if (!q) return true;
      return `${t.fullName} ${t.email} ${t.yearLabel} ${t.subjects.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [tutors, search, subjectFilter]);

  const activeCount = tutors.filter((t) => t.isActive).length;
  const suspendedCount = tutors.filter((t) => !t.isActive).length;
  const ratedTutors = tutors.filter((t) => t.reviewsCount > 0);
  const avgRating =
    ratedTutors.length > 0
      ? (ratedTutors.reduce((acc, t) => acc + t.ratingAvg, 0) / ratedTutors.length)
          .toFixed(1)
          .replace('.', ',')
      : '—';

  const handleConfirmSuspend = async () => {
    if (!suspendTarget) return;
    setBusyId(suspendTarget.id);
    setFeedback(null);
    const res = await adminSetTutorActive(suspendTarget.id, false, cancelConfirmed);
    setBusyId(null);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setFeedback({
      type: 'ok',
      text: `${suspendTarget.fullName} a été suspendu.`,
    });
    setSuspendTarget(null);
    setCancelConfirmed(false);
    await Promise.all([loadData(), refreshProfile()]);
  };

  const handleReactivate = async (tutor: AdminTutorRow) => {
    setBusyId(tutor.id);
    setFeedback(null);
    const res = await adminSetTutorActive(tutor.id, true, false);
    setBusyId(null);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setFeedback({ type: 'ok', text: `${tutor.fullName} a été réactivé.` });
    await Promise.all([loadData(), refreshProfile()]);
  };

  return (
    <AdminShell
      title="Tuteurs"
      subtitle="Tuteurs validés et suivi de leurs matières"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Rechercher un tuteur, une matière..."
    >
      <div className="space-y-6">
        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(13,148,136,0.28)]">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Tuteurs actifs</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {activeCount}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(249,115,22,0.28)]">
              <PauseCircle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Suspendus</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {suspendedCount}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(37,99,235,0.28)]">
              <Star className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Note moyenne</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {avgRating}
                {avgRating !== '—' && (
                  <span className="text-[15px] font-semibold text-[#64748B]">/5</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-xl px-4 py-3 text-[13.5px] font-semibold flex items-center justify-between border ${
              feedback.type === 'ok'
                ? 'bg-[#E6F7F5] border-[#99F6E4] text-[#0D9488]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="cursor-pointer ml-3"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-extrabold text-[#111827]">Nos tuteurs</h2>
            <p className="text-[13px] text-[#6B7280] mt-0.5">
              {filtered.length} tuteur{filtered.length > 1 ? 's' : ''} affiché
              {filtered.length > 1 ? 's' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-white border border-[#ECEAE4] rounded-full px-3.5 py-2 w-full sm:w-[240px]">
              <Search className="w-4 h-4 text-[#9CA3AF] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un tuteur, une matière..."
                className="w-full bg-transparent text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="bg-white border border-[#ECEAE4] rounded-xl px-3.5 py-2 text-[13px] font-semibold text-[#3F3F46] focus:outline-none cursor-pointer"
            >
              <option value="all">Toutes les matières</option>
              {allSubjects.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tutors Table */}
        <div className="bg-white rounded-[26px] border border-[#ECEAE4] overflow-hidden shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          {loading ? (
            <div className="p-12 text-center text-[14px] text-[#6B7280]">
              Chargement des tuteurs...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-[16px] font-extrabold text-[#111827]">Aucun tuteur trouvé</p>
              <p className="text-[13.5px] text-[#6B7280]">
                Les tuteurs validés depuis la section Demandes apparaîtront ici.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile cards (no horizontal scroll) */}
              <div className="md:hidden divide-y divide-[#F1EFEA]">
                {filtered.map((t) => (
                  <div key={t.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-full text-[12px] font-extrabold flex items-center justify-center shrink-0 ${
                            t.isActive
                              ? 'bg-[#EFF6FF] text-[#2563EB]'
                              : 'bg-[#F3F4F6] text-[#6B7280]'
                          }`}
                        >
                          {t.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-[#111827] text-[14px] truncate">
                            {t.fullName}
                          </p>
                          <p className="text-[12px] text-[#6B7280] truncate">
                            {t.yearLabel} · {t.email}
                          </p>
                        </div>
                      </div>
                      {t.isActive ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F5] text-[#0D9488] text-[11.5px] font-bold shrink-0">
                          Actif
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[11.5px] font-bold shrink-0">
                          Suspendu
                        </span>
                      )}
                    </div>

                    {t.subjects.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {t.subjects.slice(0, 3).map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[11.5px] font-semibold"
                          >
                            {s}
                          </span>
                        ))}
                        {t.subjects.length > 3 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F7F6F2] text-[#52525B] text-[11.5px] font-bold">
                            +{t.subjects.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-3 text-[12.5px] text-[#52525B]">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-[#F97316] fill-[#F97316]" />
                          <strong>
                            {t.reviewsCount > 0 ? t.ratingAvg.toFixed(1).replace('.', ',') : '—'}
                          </strong>
                          <span>({t.reviewsCount})</span>
                        </span>
                        <span>· {t.sessionsCount} séance{t.sessionsCount > 1 ? 's' : ''}</span>
                      </div>

                      {t.isActive ? (
                        <button
                          type="button"
                          disabled={busyId === t.id}
                          onClick={() => {
                            setSuspendTarget(t);
                            setCancelConfirmed(false);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#C2410C] text-[12px] font-bold cursor-pointer"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                          Suspendre
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === t.id}
                          onClick={() => void handleReactivate(t)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E6F7F5] border border-[#99F6E4] text-[#0D9488] text-[12px] font-bold cursor-pointer"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          Réactiver
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F1EFEA] text-[11.5px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    <th className="py-3.5 px-5">Tuteur</th>
                    <th className="py-3.5 px-4">Matières</th>
                    <th className="py-3.5 px-4">Note</th>
                    <th className="py-3.5 px-4">Séances</th>
                    <th className="py-3.5 px-4">Statut</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA] text-[13.5px]">
                  {filtered.map((t) => (
                    <tr key={t.id} className="hover:bg-[#FAF9F5]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-9 h-9 rounded-full text-[12px] font-extrabold flex items-center justify-center shrink-0 ${
                              t.isActive
                                ? 'bg-[#EFF6FF] text-[#2563EB]'
                                : 'bg-[#F3F4F6] text-[#6B7280]'
                            }`}
                          >
                            {t.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#111827]">{t.fullName}</p>
                            <p className="text-[12px] text-[#6B7280]">
                              {t.yearLabel} · {t.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 flex-nowrap">
                          {t.subjects.length === 0 ? (
                            <span className="text-[12px] text-[#9CA3AF]">Aucune matière</span>
                          ) : (
                            <>
                              {t.subjects.slice(0, 2).map((s) => (
                                <span
                                  key={s}
                                  title={s}
                                  className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-semibold truncate max-w-[140px]"
                                >
                                  {s}
                                </span>
                              ))}
                              {t.subjects.length > 2 && (
                                <span
                                  title={t.subjects.slice(2).join(', ')}
                                  className="px-2 py-0.5 rounded-full bg-[#F7F6F2] border border-[#ECEAE4] text-[#52525B] text-[11.5px] font-bold shrink-0"
                                >
                                  +{t.subjects.length - 2}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-4 h-4 text-[#F97316] fill-[#F97316]" />
                          <strong className="text-[#111827]">
                            {t.reviewsCount > 0 ? t.ratingAvg.toFixed(1).replace('.', ',') : '—'}
                          </strong>
                          <span className="text-[#6B7280]">({t.reviewsCount})</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#111827]">{t.sessionsCount}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {t.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E6F7F5] text-[#0D9488] text-[12px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488]" />
                            Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[12px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#9CA3AF]" />
                            Suspendu
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {t.isActive ? (
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => {
                              setSuspendTarget(t);
                              setCancelConfirmed(false);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] hover:bg-[#FFEDD5] text-[#C2410C] text-[12.5px] font-bold cursor-pointer"
                          >
                            <PauseCircle className="w-4 h-4" />
                            Suspendre
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => void handleReactivate(t)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#E6F7F5] border border-[#99F6E4] hover:bg-[#CCFBF1] text-[#0D9488] text-[12.5px] font-bold cursor-pointer"
                          >
                            <PlayCircle className="w-4 h-4" />
                            Réactiver
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      </div>

      {/* Suspend Confirmation Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-[440px] bg-white rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[18px] font-extrabold text-[#111827]">
                Suspendre {suspendTarget.fullName} ?
              </h3>
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-[13.5px] text-[#52525B] space-y-2 leading-relaxed">
              <p>
                Ce tuteur disparaîtra immédiatement de l&apos;application étudiante et ne pourra
                plus publier de créneaux. Ses séances passées et ses avis seront conservés.
              </p>
              {suspendTarget.pendingFutureCount > 0 && (
                <p className="p-3 rounded-xl bg-[#FFF7ED] text-[#9A3412] font-medium">
                  <strong>{suspendTarget.pendingFutureCount}</strong> demande
                  {suspendTarget.pendingFutureCount > 1 ? 's' : ''} en attente à venir ser
                  {suspendTarget.pendingFutureCount > 1 ? 'ont' : 'a'} automatiquement annulée
                  {suspendTarget.pendingFutureCount > 1 ? 's' : ''}.
                </p>
              )}
            </div>

            {suspendTarget.confirmedFutureCount > 0 && (
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F7F6F2] border border-[#ECEAE4] text-[13px] text-[#3F3F46] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cancelConfirmed}
                  onChange={(e) => setCancelConfirmed(e.target.checked)}
                  className="mt-0.5 accent-[#2563EB]"
                />
                <span>
                  Annuler aussi les{' '}
                  <strong>{suspendTarget.confirmedFutureCount} séance(s) confirmée(s)</strong> à
                  venir (sinon elles restent maintenues).
                </span>
              </label>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="py-2.5 rounded-xl bg-[#F5F4F0] text-[#3F3F46] text-[14px] font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={busyId === suspendTarget.id}
                onClick={() => void handleConfirmSuspend()}
                className="py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-[14px] font-bold cursor-pointer"
              >
                Confirmer la suspension
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
};
