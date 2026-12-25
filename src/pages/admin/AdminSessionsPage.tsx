import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MapPin, Search, Video } from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  fetchAdminSessionsDetailed,
  type AdminSessionDisplayStatus,
  type AdminSessionRow,
} from '../../lib/adminApi';

export const AdminSessionsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<AdminSessionRow[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminSessionDisplayStatus>('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    const rows = await fetchAdminSessionsDetailed();
    setSessions(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (statusFilter !== 'all' && s.displayStatus !== statusFilter) return false;
      if (!q) return true;
      return `${s.subjectName} ${s.studentName} ${s.tutorName} ${s.location}`
        .toLowerCase()
        .includes(q);
    });
  }, [sessions, search, statusFilter]);

  return (
    <AdminShell
      title="Séances"
      subtitle="Planning et suivi des séances de tutorat"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Rechercher un étudiant, un tuteur, une matière..."
    >
      <div className="space-y-5">
        {/* Filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-[13.5px] text-[#6B7280]">
            <strong className="text-[#111827]">{filtered.length}</strong> séance
            {filtered.length > 1 ? 's' : ''} affichée{filtered.length > 1 ? 's' : ''}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-white border border-[#ECEAE4] rounded-full px-3.5 py-2 w-full sm:w-[240px]">
              <Search className="w-4 h-4 text-[#9CA3AF] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer..."
                className="w-full bg-transparent text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>

            <div className="inline-flex items-center bg-white border border-[#ECEAE4] rounded-xl p-1 gap-1 flex-wrap">
              {(
                [
                  { id: 'all', label: 'Toutes' },
                  { id: 'planned', label: 'Planifiée' },
                  { id: 'pending', label: 'En attente' },
                  { id: 'completed', label: 'Terminée' },
                  { id: 'cancelled', label: 'Annulée' },
                  { id: 'rejected', label: 'Refusée' },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-bold transition-colors cursor-pointer ${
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

        {/* Sessions Table */}
        <div className="bg-white rounded-[26px] border border-[#ECEAE4] overflow-hidden shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          {loading ? (
            <div className="p-12 text-center text-[14px] text-[#6B7280]">
              Chargement des séances...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-[16px] font-extrabold text-[#111827]">Aucune séance enregistrée</p>
              <p className="text-[13.5px] text-[#6B7280]">
                Les réservations effectuées par les étudiants apparaîtront ici.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile cards (no horizontal scroll) */}
              <div className="md:hidden divide-y divide-[#F1EFEA]">
                {filtered.map((s) => (
                  <div key={s.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#C2410C] text-[11.5px] font-bold">
                          {s.subjectName}
                        </span>
                        <p className="text-[14px] font-extrabold text-[#111827] mt-1">
                          {s.shortDateLabel} · {s.timeLabel} ({s.durationLabel})
                        </p>
                      </div>
                      <SessionStatusBadge status={s.displayStatus} />
                    </div>
                    <p className="text-[13px] text-[#3F3F46]">
                      <strong>{s.studentName}</strong> ({s.studentYearLabel}) avec{' '}
                      <strong>{s.tutorName}</strong>
                    </p>
                    <p className="text-[12.5px] text-[#6B7280] inline-flex items-center gap-1.5">
                      {s.mode === 'visio' ? (
                        <Video className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-[#9CA3AF]" />
                      )}
                      {s.mode === 'visio' ? `Visio · ${s.location}` : `Présentiel · ${s.location}`}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F1EFEA] text-[11.5px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-4">Matière</th>
                    <th className="py-3.5 px-4">Étudiant</th>
                    <th className="py-3.5 px-4">Tuteur</th>
                    <th className="py-3.5 px-4">Format</th>
                    <th className="py-3.5 px-4">Durée</th>
                    <th className="py-3.5 px-5 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA] text-[13.5px]">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF9F5]">
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-[#F7F6F2] border border-[#ECEAE4] flex flex-col items-center justify-center leading-tight shrink-0">
                            <span className="text-[10.5px] font-medium text-[#6B7280]">
                              {s.monthShort}
                            </span>
                            <span className="text-[12px] font-extrabold text-[#111827]">
                              {s.weekdayShort}
                            </span>
                          </div>
                          <div>
                            <p className="font-extrabold text-[#111827]">{s.timeLabel}</p>
                            <p className="text-[12px] text-[#6B7280]">{s.shortDateLabel}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg bg-[#FFF7ED] text-[#C2410C] text-[12px] font-bold">
                          {s.subjectName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#111827]">{s.studentName}</p>
                        <p className="text-[12px] text-[#6B7280]">{s.studentYearLabel}</p>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#3F3F46] whitespace-nowrap">
                        {s.tutorName}
                      </td>
                      <td className="py-3.5 px-4 text-[#52525B] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {s.mode === 'visio' ? (
                            <Video className="w-4 h-4 text-[#9CA3AF]" />
                          ) : (
                            <MapPin className="w-4 h-4 text-[#9CA3AF]" />
                          )}
                          {s.mode === 'visio' ? `Visio · ${s.location}` : `Présentiel · ${s.location}`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[#52525B] whitespace-nowrap font-medium">
                        {s.durationLabel}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <SessionStatusBadge status={s.displayStatus} />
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
    </AdminShell>
  );
};

const SessionStatusBadge: React.FC<{ status: AdminSessionDisplayStatus }> = ({ status }) => {
  switch (status) {
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E6F7F5] text-[#0D9488] text-[12px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488]" />
          Terminée
        </span>
      );
    case 'planned':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
          Planifiée
        </span>
      );
    case 'pending':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#EA580C] text-[12px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
          En attente
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#B91C1C] text-[12px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
          Refusée
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[12px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#9CA3AF]" />
          Annulée
        </span>
      );
  }
};
