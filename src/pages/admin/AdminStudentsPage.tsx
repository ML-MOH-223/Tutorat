import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  GraduationCap,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  adminSetUserRole,
  checkEmailConfirmationRequired,
  createAdminInvite,
  fetchAdminInvites,
  fetchAdminStudentsDetailed,
  revokeAdminInvite,
  type AdminInviteRow,
  type AdminStudentRow,
} from '../../lib/adminApi';
import { adminUpdateUserYear } from '../../lib/tutorsApi';
import { useAuth } from '../../context/AuthContext';

export const AdminStudentsPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [invites, setInvites] = useState<AdminInviteRow[]>([]);
  const [confirmEmailEnabled, setConfirmEmailEnabled] = useState(false);

  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState<'all' | '1' | '2' | '3'>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Edit modal
  const [editTarget, setEditTarget] = useState<AdminStudentRow | null>(null);
  const [editYear, setEditYear] = useState<1 | 2 | 3>(1);
  const [savingEdit, setSavingEdit] = useState(false);

  // Invite modal
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDays, setInviteDays] = useState(7);
  const [savingInvite, setSavingInvite] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [studs, invs, authCheck] = await Promise.all([
      fetchAdminStudentsDetailed(),
      fetchAdminInvites(),
      checkEmailConfirmationRequired(),
    ]);
    setStudents(studs);
    setInvites(invs);
    setConfirmEmailEnabled(authCheck.confirmEmailEnabled);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (yearFilter !== 'all' && String(s.annee) !== yearFilter) return false;
      if (!q) return true;
      return `${s.fullName} ${s.email} ${s.yearLabel} ${s.role}`.toLowerCase().includes(q);
    });
  }, [students, search, yearFilter]);

  const year1Count = students.filter((s) => s.annee === 1).length;
  const tutorsCount = students.filter((s) => s.tuteurValide).length;

  const openEdit = (row: AdminStudentRow) => {
    setEditTarget(row);
    setEditYear(row.annee);
  };

  const handleSaveYear = async () => {
    if (!editTarget) return;
    setSavingEdit(true);
    setFeedback(null);
    const res = await adminUpdateUserYear(editTarget.id, editYear);
    setSavingEdit(false);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setFeedback({
      type: 'ok',
      text: `Année de ${editTarget.fullName} mise à jour (${editYear === 1 ? '1re' : `${editYear}e`} année).`,
    });
    setEditTarget(null);
    await Promise.all([loadData(), refreshProfile()]);
  };

  const handleToggleAdmin = async (row: AdminStudentRow) => {
    setSavingEdit(true);
    setFeedback(null);
    const makeAdmin = row.role !== 'admin';
    const res = await adminSetUserRole(row.id, makeAdmin);
    setSavingEdit(false);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setFeedback({
      type: 'ok',
      text: makeAdmin
        ? `${row.fullName} est maintenant administrateur.`
        : `Rôle administrateur retiré à ${row.fullName}.`,
    });
    setEditTarget(null);
    await Promise.all([loadData(), refreshProfile()]);
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInvite(true);
    setFeedback(null);
    const res = await createAdminInvite(inviteEmail, inviteDays);
    setSavingInvite(false);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setInviteEmail('');
    setFeedback({
      type: 'ok',
      text: 'Invitation enregistrée. Envoie maintenant l’e-mail d’invitation depuis Supabase (Authentication → Users → Invite user).',
    });
    await loadData();
  };

  const handleRevokeInvite = async (id: string) => {
    const res = await revokeAdminInvite(id);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setFeedback({ type: 'ok', text: 'Invitation révoquée.' });
    await loadData();
  };

  const handleExportCsv = () => {
    // Minimal necessary columns only
    const header = ['Prénom', 'Nom', 'E-mail', 'Année', 'Rôle', 'Séances'];
    const rows = filtered.map((s) => [
      s.prenom,
      s.nom,
      s.email,
      s.yearLabel,
      s.role === 'admin' ? 'Admin' : s.tuteurValide ? 'Tuteur validé' : 'Étudiant',
      String(s.sessionsCount),
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(';'))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'promotutor-etudiants.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Étudiants"
      subtitle="Suivi des étudiants inscrits au tutorat"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Rechercher un étudiant, un e-mail..."
    >
      <div className="space-y-6">
        {/* 3 Real KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(37,99,235,0.28)]">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Étudiants inscrits</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {students.length}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(249,115,22,0.28)]">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">En 1re année</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {year1Count}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(13,148,136,0.28)]">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Tuteurs validés</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {tutorsCount}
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
            <h2 className="text-[20px] font-extrabold text-[#111827]">Liste des étudiants</h2>
            <p className="text-[13px] text-[#6B7280] mt-0.5">
              {filtered.length} étudiant{filtered.length > 1 ? 's' : ''} affiché
              {filtered.length > 1 ? 's' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-white border border-[#ECEAE4] rounded-full px-3.5 py-2 w-full sm:w-[230px]">
              <Search className="w-4 h-4 text-[#9CA3AF] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un étudiant..."
                className="w-full bg-transparent text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value as 'all' | '1' | '2' | '3')}
              className="bg-white border border-[#ECEAE4] rounded-xl px-3.5 py-2 text-[13px] font-semibold text-[#3F3F46] focus:outline-none cursor-pointer"
            >
              <option value="all">Toutes les années</option>
              <option value="1">1re année</option>
              <option value="2">2e année</option>
              <option value="3">3e année</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#ECEAE4] hover:bg-[#FAF9F5] disabled:opacity-50 text-[13px] font-semibold text-[#3F3F46] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Inviter un admin
            </button>
          </div>
        </div>

        {/* Students Table */}
        <div className="bg-white rounded-[26px] border border-[#ECEAE4] overflow-hidden shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          {loading ? (
            <div className="p-12 text-center text-[14px] text-[#6B7280]">
              Chargement des étudiants...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-[14px] text-[#6B7280]">
              Aucun étudiant ne correspond à ta recherche.
            </div>
          ) : (
            <>
              {/* Mobile cards (no horizontal scroll) */}
              <div className="md:hidden divide-y divide-[#F1EFEA]">
                {filtered.map((s) => (
                  <div key={s.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-extrabold flex items-center justify-center shrink-0">
                          {s.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-[#111827] text-[14px] truncate">
                            {s.fullName}
                          </p>
                          <p className="text-[12px] text-[#6B7280] truncate">{s.email}</p>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F7F6F2] border border-[#ECEAE4] text-[#3F3F46] text-[11.5px] font-bold shrink-0">
                        {s.yearLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[12px]">
                        {s.role === 'admin' ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold">
                            Administrateur
                          </span>
                        ) : s.tuteurValide ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F5] text-[#0D9488] font-bold">
                            Tuteur validé
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#52525B] font-semibold">
                            Étudiant
                          </span>
                        )}
                        <span className="text-[#6B7280] font-medium">
                          {s.sessionsCount} séance{s.sessionsCount > 1 ? 's' : ''}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F7F6F2] border border-[#ECEAE4] text-[#3F3F46] text-[12px] font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Corriger
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F1EFEA] text-[11.5px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    <th className="py-3.5 px-5">Étudiant</th>
                    <th className="py-3.5 px-4">Année</th>
                    <th className="py-3.5 px-4">Rôle</th>
                    <th className="py-3.5 px-4">Séances</th>
                    <th className="py-3.5 px-5 text-right">Correction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA] text-[13.5px]">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF9F5]">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-extrabold flex items-center justify-center shrink-0">
                            {s.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#111827]">{s.fullName}</p>
                            <p className="text-[12px] text-[#6B7280]">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg bg-[#F5F4F0] text-[#3F3F46] text-[12px] font-bold">
                          {s.yearLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {s.role === 'admin' ? (
                          <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-bold">
                            Administrateur
                          </span>
                        ) : s.tuteurValide ? (
                          <span className="px-2.5 py-1 rounded-full bg-[#E6F7F5] text-[#0D9488] text-[12px] font-bold">
                            Tuteur validé
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-[#F3F4F6] text-[#52525B] text-[12px] font-semibold">
                            Étudiant
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#111827]">{s.sessionsCount}</td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white border border-[#ECEAE4] hover:bg-[#F7F6F2] text-[#3F3F46] text-[12.5px] font-semibold cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Corriger
                        </button>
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

      {/* Edit Student Year & Role Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-[420px] bg-white rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[18px] font-extrabold text-[#111827]">
                  Corriger {editTarget.fullName}
                </h3>
                <p className="text-[12.5px] text-[#6B7280]">{editTarget.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[12.5px] font-bold text-[#3F3F46]">Année d&apos;étude</p>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setEditYear(y)}
                    className={`py-2.5 rounded-xl text-[13px] font-bold border cursor-pointer ${
                      editYear === y
                        ? 'bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]'
                        : 'bg-[#F7F6F2] border-[#ECEAE4] text-[#52525B]'
                    }`}
                  >
                    {y === 1 ? '1re année' : `${y}e année`}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={savingEdit || editYear === editTarget.annee}
                onClick={() => void handleSaveYear()}
                className="w-full mt-2 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-[14px] font-bold cursor-pointer"
              >
                Enregistrer l&apos;année
              </button>
            </div>

            <div className="border-t border-[#F1EFEA] pt-4 space-y-2.5">
              <p className="text-[12.5px] font-bold text-[#3F3F46] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                Rôle administrateur
              </p>
              {editTarget.id === user?.id ? (
                <p className="text-[12.5px] text-[#6B7280]">
                  Tu ne peux pas te retirer ton propre rôle administrateur.
                </p>
              ) : (
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => void handleToggleAdmin(editTarget)}
                  className={`w-full py-2.5 rounded-xl text-[13.5px] font-bold border cursor-pointer ${
                    editTarget.role === 'admin'
                      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] hover:bg-[#FEE2E2]'
                      : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB] hover:bg-[#DBEAFE]'
                  }`}
                >
                  {editTarget.role === 'admin'
                    ? 'Retirer le rôle administrateur'
                    : 'Promouvoir administrateur'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Invites Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-[480px] bg-white rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[18px] font-extrabold text-[#111827]">
                  Inviter un administrateur
                </h3>
                <p className="text-[12.5px] text-[#6B7280]">
                  Invitation à usage unique, avec expiration et confirmation d&apos;e-mail requise.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!confirmEmailEnabled && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] text-[#9A3412] text-[13px] leading-relaxed">
                <AlertTriangle className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Création d&apos;invitations désactivée</p>
                  <p className="mt-1">
                    <strong>Confirm email</strong> est actuellement sur <strong>OFF</strong> dans
                    Supabase (<code>mailer_autoconfirm = true</code>). Active-le dans{' '}
                    <strong>Authentication → Sign In / Providers → Email → Confirm email</strong>{' '}
                    pour garantir que seul le vrai destinataire d&apos;un e-mail puisse devenir
                    administrateur.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleCreateInvite} className="space-y-3">
              <div>
                <label className="block text-[12px] font-bold text-[#3F3F46] mb-1">
                  Adresse e-mail @mediaschool.me
                </label>
                <input
                  type="email"
                  required
                  disabled={!confirmEmailEnabled}
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="collegue@mediaschool.me"
                  className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] disabled:opacity-50 px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#3F3F46] mb-1">
                  Validité (jours)
                </label>
                <select
                  disabled={!confirmEmailEnabled}
                  value={inviteDays}
                  onChange={(e) => setInviteDays(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] disabled:opacity-50 px-3.5 py-2.5 text-[14px]"
                >
                  <option value={3}>3 jours</option>
                  <option value={7}>7 jours (recommandé)</option>
                  <option value={14}>14 jours</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={!confirmEmailEnabled || savingInvite}
                className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-[#D6D3CD] disabled:cursor-not-allowed text-white text-[14px] font-bold cursor-pointer"
              >
                {savingInvite ? 'Création...' : 'Créer l’invitation admin'}
              </button>
            </form>

            {/* Existing invites */}
            <div className="border-t border-[#F1EFEA] pt-4 space-y-2.5">
              <p className="text-[12.5px] font-bold text-[#3F3F46]">
                Invitations enregistrées ({invites.length})
              </p>
              {invites.length === 0 ? (
                <p className="text-[13px] text-[#9CA3AF]">Aucune invitation en cours.</p>
              ) : (
                <div className="space-y-2 max-h-[180px] overflow-y-auto">
                  {invites.map((inv) => {
                    const isUsed = Boolean(inv.used_at);
                    const isExpired = !isUsed && new Date(inv.expires_at).getTime() <= Date.now();
                    return (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F6F2] text-[13px]"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#111827] truncate">{inv.email}</p>
                          <p className="text-[11.5px] text-[#6B7280]">
                            {isUsed
                              ? 'Utilisée'
                              : isExpired
                              ? 'Expirée'
                              : `Expire le ${new Intl.DateTimeFormat('fr-FR').format(new Date(inv.expires_at))}`}
                          </p>
                        </div>
                        {!isUsed && (
                          <button
                            type="button"
                            onClick={() => void handleRevokeInvite(inv.id)}
                            aria-label="Révoquer"
                            className="w-8 h-8 rounded-lg bg-white border border-[#ECEAE4] text-[#DC2626] flex items-center justify-center cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
};
