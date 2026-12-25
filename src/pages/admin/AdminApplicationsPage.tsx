import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, MapPin, Search, X } from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  fetchAdminApplicationsDetailed,
  type AdminApplicationDetail,
} from '../../lib/adminApi';
import { reviewTutorApplication } from '../../lib/tutorsApi';
import { useAuth } from '../../context/AuthContext';

export const AdminApplicationsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshProfile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<AdminApplicationDetail[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>(
    'all'
  );
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('id'));
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const rows = await fetchAdminApplicationsDetailed();
    setApplications(rows);
    setSelectedId((prev) => {
      if (prev && rows.some((r) => r.id === prev)) return prev;
      return rows[0]?.id ?? null;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        a.candidate.fullName,
        a.candidate.email,
        a.candidate.yearLabel,
        ...a.subjectNames,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [applications, search, statusFilter]);

  const selected = useMemo(
    () => filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId]
  );

  const pendingCount = applications.filter((a) => a.status === 'pending').length;

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setShowRejectBox(false);
    setRejectReason('');
    setSearchParams({ id }, { replace: true });
  };

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (!selected) return;
    setBusy(true);
    setFeedback(null);
    const res = await reviewTutorApplication({
      applicationId: selected.id,
      decision,
      reason: decision === 'rejected' ? rejectReason : undefined,
    });
    setBusy(false);

    if (res.error) {
      setFeedback(res.error);
      return;
    }

    setShowRejectBox(false);
    setRejectReason('');
    setFeedback(decision === 'approved' ? 'Candidature validée.' : 'Candidature refusée.');
    await Promise.all([loadData(), refreshProfile()]);
  };

  return (
    <AdminShell
      title="Demandes"
      subtitle="Candidatures de tuteurs à examiner"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Rechercher un nom, une matière..."
    >
      <div className="space-y-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-extrabold text-[#111827]">Demandes de tuteurs</h2>
            <p className="text-[13px] text-[#6B7280] mt-0.5">
              {pendingCount} candidature{pendingCount > 1 ? 's' : ''} en attente de décision ·{' '}
              {applications.length} au total
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-[#ECEAE4] rounded-full px-3.5 py-2 w-full sm:w-[240px]">
              <Search className="w-4 h-4 text-[#9CA3AF] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un nom, une matière..."
                className="w-full bg-transparent text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>

            <div className="inline-flex items-center bg-white border border-[#ECEAE4] rounded-xl p-1 gap-1">
              {(
                [
                  { id: 'all', label: 'Toutes' },
                  { id: 'pending', label: 'En attente' },
                  { id: 'approved', label: 'Validée' },
                  { id: 'rejected', label: 'Refusée' },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-[13px] font-bold transition-colors cursor-pointer ${
                    statusFilter === pill.id
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#52525B] hover:bg-[#F7F6F2]'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {feedback && (
          <div className="bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] rounded-xl px-4 py-2.5 text-[13.5px] font-semibold flex items-center justify-between">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[#2563EB] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#ECEAE4] p-12 text-center text-[14px] text-[#6B7280]">
            Chargement des demandes...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#ECEAE4] p-12 text-center space-y-2">
            <p className="text-[16px] font-extrabold text-[#111827]">
              Aucune demande correspondante
            </p>
            <p className="text-[13.5px] text-[#6B7280]">
              Les candidatures des étudiants de 2e et 3e année apparaîtront ici dès qu&apos;elles
              seront déposées.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left list (cards on mobile, table on md+) */}
            <div className="xl:col-span-8 bg-white rounded-[26px] border border-[#ECEAE4] overflow-hidden shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-[#F1EFEA]">
                {filtered.map((app) => {
                  const isSelected = selected?.id === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleSelect(app.id)}
                      className={`w-full p-4 text-left space-y-2.5 transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#FAF9F5]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-full text-[12px] font-extrabold flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-[#EFF6FF] text-[#2563EB]'
                            }`}
                          >
                            {app.candidate.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#111827] text-[14px] truncate">
                              {app.candidate.fullName}
                            </p>
                            <p className="text-[12px] text-[#6B7280] truncate">
                              {app.candidate.yearLabel} · {app.createdAtLabel}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={app.status} />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {app.subjectNames.slice(0, 2).map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[11.5px] font-semibold"
                          >
                            {s}
                          </span>
                        ))}
                        {app.subjectNames.length > 2 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F7F6F2] text-[#52525B] text-[11.5px] font-bold">
                            +{app.subjectNames.length - 2}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#F1EFEA] text-[11.5px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                      <th className="py-3.5 px-5">Nom</th>
                      <th className="py-3.5 px-3">Année</th>
                      <th className="py-3.5 px-3">Matières</th>
                      <th className="py-3.5 px-3">Date</th>
                      <th className="py-3.5 px-3">Statut</th>
                      <th className="py-3.5 pr-4" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFEA] text-[13.5px]">
                    {filtered.map((app) => {
                      const isSelected = selected?.id === app.id;
                      return (
                        <tr
                          key={app.id}
                          onClick={() => handleSelect(app.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#FAF9F5]'
                          }`}
                        >
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-9 h-9 rounded-full text-[12px] font-extrabold flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'bg-[#2563EB] text-white'
                                    : 'bg-[#EFF6FF] text-[#2563EB]'
                                }`}
                              >
                                {app.candidate.initials}
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-[#111827] truncate">
                                  {app.candidate.fullName}
                                </p>
                                <p className="text-[12px] text-[#6B7280] truncate">
                                  {app.candidate.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-[#3F3F46] whitespace-nowrap font-medium">
                            {app.candidate.yearLabel}
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1.5 flex-nowrap">
                              {app.subjectNames[0] && (
                                <span
                                  title={app.subjectNames.join(', ')}
                                  className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-semibold truncate max-w-[165px]"
                                >
                                  {app.subjectNames[0]}
                                </span>
                              )}
                              {app.subjectNames.length > 1 && (
                                <span
                                  title={app.subjectNames.slice(1).join(', ')}
                                  className="px-2 py-1 rounded-full bg-[#F7F6F2] border border-[#ECEAE4] text-[#52525B] text-[11.5px] font-bold shrink-0"
                                >
                                  +{app.subjectNames.length - 1}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-[#6B7280] whitespace-nowrap">
                            {app.createdAtLabel}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <StatusBadge status={app.status} />
                          </td>
                          <td className="py-3.5 pr-4 text-right text-[#9CA3AF]">
                            <ChevronRight className="w-4 h-4 inline" />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Detail Panel */}
            {selected && (
              <aside className="xl:col-span-4 bg-white rounded-[26px] border border-[#ECEAE4] p-6 shadow-[0_8px_28px_rgba(15,23,42,0.04)] space-y-5 sticky top-24">
                <div className="flex items-center gap-3.5">
                  <span className="w-12 h-12 rounded-full bg-[#2563EB] text-white text-[15px] font-extrabold flex items-center justify-center shrink-0">
                    {selected.candidate.initials}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-extrabold text-[#111827] truncate">
                      {selected.candidate.fullName}
                    </h3>
                    <p className="text-[12.5px] text-[#6B7280] truncate">
                      {selected.candidate.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[12.5px] pb-4 border-b border-[#F1EFEA]">
                  <StatusBadge status={selected.status} />
                  <span className="text-[#6B7280]">Déposée le {selected.createdAtLabel}</span>
                </div>

                <div className="space-y-4 text-[13.5px]">
                  <div>
                    <p className="text-[12px] text-[#6B7280]">Année</p>
                    <p className="font-bold text-[#111827] mt-0.5">
                      {selected.candidate.yearLabel}
                    </p>
                  </div>

                  <div>
                    <p className="text-[12px] text-[#6B7280] mb-1.5">Matières proposées</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.subjectNames.map((s) => (
                        <span
                          key={s}
                          className="px-2.5 py-1 rounded-lg bg-[#FFF7ED] text-[#C2410C] text-[12px] font-semibold"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {selected.campusRoom && (
                    <div>
                      <p className="text-[12px] text-[#6B7280] mb-1">Salle habituelle</p>
                      <p className="inline-flex items-center gap-1.5 text-[#3F3F46] font-medium">
                        <MapPin className="w-4 h-4 text-[#2563EB]" />
                        {selected.campusRoom}
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-[12px] text-[#6B7280] mb-1">Motivation</p>
                    <p className="text-[#3F3F46] leading-relaxed bg-[#F7F6F2] rounded-xl p-3.5">
                      {selected.bio || 'Aucune présentation renseignée.'}
                    </p>
                  </div>

                  {selected.status === 'rejected' && selected.rejectionReason && (
                    <div>
                      <p className="text-[12px] text-[#B91C1C] font-bold mb-1">Motif du refus</p>
                      <p className="text-[#7F1D1D] bg-[#FEF2F2] rounded-xl p-3">
                        {selected.rejectionReason}
                      </p>
                    </div>
                  )}
                </div>

                {selected.status === 'pending' && (
                  <div className="pt-2 border-t border-[#F1EFEA] space-y-3">
                    {showRejectBox && (
                      <textarea
                        rows={2}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Motif du refus (facultatif)..."
                        className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] p-3 text-[13px] focus:outline-none focus:border-[#2563EB]"
                      />
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (!showRejectBox) {
                            setShowRejectBox(true);
                          } else {
                            void handleDecision('rejected');
                          }
                        }}
                        className="py-2.5 rounded-xl bg-white border border-[#ECEAE4] hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#B91C1C] text-[#3F3F46] text-[14px] font-bold transition-colors cursor-pointer"
                      >
                        {showRejectBox ? 'Confirmer le refus' : 'Refuser'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDecision('approved')}
                        className="py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-[14px] font-bold transition-colors cursor-pointer"
                      >
                        Valider
                      </button>
                    </div>
                  </div>
                )}
              </aside>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
};

const StatusBadge: React.FC<{ status: 'pending' | 'approved' | 'rejected' }> = ({ status }) => {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E6F7F5] text-[#0D9488] text-[12px] font-bold">
        <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488]" />
        Validée
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[12px] font-bold">
        <span className="w-1.5 h-1.5 rounded-full bg-[#9CA3AF]" />
        Refusée
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#EA580C] text-[12px] font-bold">
      <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
      En attente
    </span>
  );
};
