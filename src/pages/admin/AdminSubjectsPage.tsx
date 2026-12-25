import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Code2,
  GraduationCap,
  Layers,
  LayoutGrid,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Server,
  Users,
  X,
} from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import { SUBJECT_CATEGORIES } from '../../data/mockData';
import type { SubjectCategoryId } from '../../types';
import {
  adminCreateSubject,
  adminRenameSubject,
  adminSetSubjectActive,
  fetchAdminSubjectsDetailed,
  type AdminSubjectRow,
} from '../../lib/adminApi';

const CATEGORY_LABELS: Record<SubjectCategoryId, string> = {
  general: 'Général',
  tronc_commun: 'Tronc commun',
  slam: 'SLAM',
  sisr: 'SISR',
  annee3: '3e année',
};

const CATEGORY_BADGE_STYLES: Record<SubjectCategoryId, string> = {
  general: 'bg-[#F5F4F0] text-[#3F3F46]',
  tronc_commun: 'bg-[#EFF6FF] text-[#2563EB]',
  slam: 'bg-[#FFF7ED] text-[#C2410C]',
  sisr: 'bg-[#E6F7F5] text-[#0D9488]',
  annee3: 'bg-[#F3E8FF] text-[#7E22CE]',
};

const CategoryIcon: React.FC<{ id: SubjectCategoryId | 'all' }> = ({ id }) => {
  switch (id) {
    case 'all':
      return <LayoutGrid className="w-4 h-4 shrink-0" />;
    case 'general':
      return <BookOpen className="w-4 h-4 shrink-0" />;
    case 'tronc_commun':
      return <Layers className="w-4 h-4 shrink-0" />;
    case 'slam':
      return <Code2 className="w-4 h-4 shrink-0" />;
    case 'sisr':
      return <Server className="w-4 h-4 shrink-0" />;
    case 'annee3':
      return <GraduationCap className="w-4 h-4 shrink-0" />;
  }
};

export const AdminSubjectsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<AdminSubjectRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<SubjectCategoryId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<SubjectCategoryId>('general');
  const [savingAdd, setSavingAdd] = useState(false);

  // Rename modal
  const [renameTarget, setRenameTarget] = useState<AdminSubjectRow | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [savingRename, setSavingRename] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const rows = await fetchAdminSubjectsDetailed();
    setSubjects(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter((s) => {
      if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;
      if (!q) return true;
      return `${s.name} ${CATEGORY_LABELS[s.category]}`.toLowerCase().includes(q);
    });
  }, [subjects, selectedCategory, search]);

  const activeCount = subjects.filter((s) => s.isActive).length;
  const inactiveCount = subjects.filter((s) => !s.isActive).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdd(true);
    setFeedback(null);
    const res = await adminCreateSubject(newCategory, newName);
    setSavingAdd(false);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setShowAddModal(false);
    setNewName('');
    setFeedback({ type: 'ok', text: 'Matière ajoutée au catalogue.' });
    await loadData();
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    setSavingRename(true);
    setFeedback(null);
    const res = await adminRenameSubject(renameTarget.id, renameValue);
    setSavingRename(false);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setRenameTarget(null);
    setFeedback({ type: 'ok', text: 'Matière renommée.' });
    await loadData();
  };

  const handleToggleActive = async (row: AdminSubjectRow) => {
    setBusyId(row.id);
    setFeedback(null);
    const res = await adminSetSubjectActive(row.id, !row.isActive);
    setBusyId(null);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setFeedback({
      type: 'ok',
      text: row.isActive
        ? `« ${row.name} » désactivée (historique et avis conservés).`
        : `« ${row.name} » réactivée.`,
    });
    await loadData();
  };

  return (
    <AdminShell
      title="Matières"
      subtitle="Catalogue des matières proposées en tutorat"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Rechercher une matière..."
    >
      <div className="space-y-6">
        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(13,148,136,0.28)]">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Matières actives</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {activeCount}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(249,115,22,0.28)]">
              <Ban className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Désactivées</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {inactiveCount}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(37,99,235,0.28)]">
              <LayoutGrid className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Catégories</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {SUBJECT_CATEGORIES.length}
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

        {/* 2-Column Layout: Categories sidebar + Catalog table */}
        <div className="grid grid-cols-1 lg:grid-cols-[228px_minmax(0,1fr)] gap-5 items-start">
          {/* Categories sidebar */}
          <aside className="bg-white rounded-[26px] border border-[#ECEAE4] p-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] space-y-1.5">
            <p className="px-3 pt-1 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
              Catégories
            </p>

            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-[13px] transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#EFF6FF] text-[#2563EB] font-bold'
                  : 'text-[#475569] hover:bg-[#F4F6FA] font-medium'
              }`}
            >
              <span className="flex items-center gap-2 whitespace-nowrap">
                <CategoryIcon id="all" />
                Toutes les matières
              </span>
              <span className="text-[12px] font-bold opacity-80 shrink-0">{subjects.length}</span>
            </button>

            {SUBJECT_CATEGORIES.map((cat) => {
              const catRows = subjects.filter((s) => s.category === cat.id);
              const catActive = catRows.filter((s) => s.isActive).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-[13px] transition-all cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-[#EFF6FF] text-[#2563EB] font-bold'
                      : 'text-[#475569] hover:bg-[#F4F6FA] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <CategoryIcon id={cat.id} />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="text-[12px] text-[#64748B] shrink-0">
                    {catActive}/{catRows.length}
                  </span>
                </button>
              );
            })}

            <div className="pt-3 mt-2 border-t border-[#F1F5F9] px-2 text-[12px] text-[#64748B] leading-relaxed">
              Seules les matières actives sont proposées aux étudiants lors du dépôt d&apos;une
              demande ou de la création d&apos;un créneau.
            </div>
          </aside>

          {/* Catalog Table */}
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[20px] font-extrabold text-[#0F172A] tracking-tight">
                  {selectedCategory === 'all'
                    ? 'Catalogue complet'
                    : CATEGORY_LABELS[selectedCategory]}
                </h2>
                <p className="text-[13px] text-[#64748B] mt-0.5">
                  {filtered.length} matière{filtered.length > 1 ? 's' : ''} affichée
                  {filtered.length > 1 ? 's' : ''} sur {subjects.length}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 bg-white border border-[#ECEAE4] rounded-full px-4 py-2 w-full sm:w-[225px] shadow-[0_4px_14px_rgba(15,23,42,0.04)] focus-within:ring-2 focus-within:ring-[#2563EB]/20">
                  <Search className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher une matière..."
                    className="w-full bg-transparent text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNewCategory(selectedCategory === 'all' ? 'general' : selectedCategory);
                    setNewName('');
                    setShowAddModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:brightness-105 text-white text-[13px] font-bold shadow-[0_8px_18px_rgba(37,99,235,0.28)] transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter une matière
                </button>
              </div>
            </div>

            <div className="bg-white rounded-[26px] border border-[#ECEAE4] overflow-hidden shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              {loading ? (
                <div className="p-12 text-center text-[14px] text-[#6B7280]">
                  Chargement des matières...
                </div>
              ) : filtered.length === 0 ? (
                <div className="p-12 text-center text-[14px] text-[#6B7280]">
                  Aucune matière dans cette catégorie.
                </div>
              ) : (
                <>
                  {/* Mobile cards (no horizontal scroll) */}
                  <div className="md:hidden divide-y divide-[#F1EFEA]">
                    {filtered.map((s) => (
                      <div
                        key={s.id}
                        className={`p-4 space-y-3 ${!s.isActive ? 'opacity-65' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <p className="font-bold text-[#111827] text-[14.5px] leading-snug">
                              {s.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6B7280]">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${CATEGORY_BADGE_STYLES[s.category]}`}
                              >
                                {CATEGORY_LABELS[s.category]}
                              </span>
                              <span>{s.tutorsCount} tuteur(s)</span>
                              <span>· {s.sessionsCount} séance(s)</span>
                            </div>
                          </div>
                          {s.isActive ? (
                            <span className="px-2 py-0.5 rounded-full bg-[#E6F7F5] text-[#0D9488] text-[11px] font-bold shrink-0">
                              Active
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[11px] font-bold shrink-0">
                              Désactivée
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRenameTarget(s);
                              setRenameValue(s.name);
                            }}
                            className="py-2 rounded-full bg-[#F7F6F2] border border-[#ECEAE4] text-[#3F3F46] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Renommer
                          </button>
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => void handleToggleActive(s)}
                            className={`py-2 rounded-full text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 border cursor-pointer ${
                              s.isActive
                                ? 'bg-[#FFF7ED] border-[#FED7AA] text-[#C2410C]'
                                : 'bg-[#E6F7F5] border-[#99F6E4] text-[#0D9488]'
                            }`}
                          >
                            {s.isActive ? (
                              <>
                                <Ban className="w-3.5 h-3.5" />
                                Désactiver
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5" />
                                Réactiver
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block">
                    <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#F1EFEA] text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                        <th className="py-3 pl-4 pr-2">Matière</th>
                        <th className="py-3 px-2">Catégorie</th>
                        <th className="py-3 px-2 text-center">Tuteurs</th>
                        <th className="py-3 px-2 text-center">Séances</th>
                        <th className="py-3 px-2">Statut</th>
                        <th className="py-3 pl-2 pr-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EFEA] text-[13px]">
                      {filtered.map((s) => (
                        <tr
                          key={s.id}
                          className={`hover:bg-[#FAF9F5] ${!s.isActive ? 'opacity-65' : ''}`}
                        >
                          <td className="py-3 pl-4 pr-2 font-bold text-[#111827] leading-snug max-w-[210px]">
                            {s.name}
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11.5px] font-semibold ${CATEGORY_BADGE_STYLES[s.category]}`}
                            >
                              {CATEGORY_LABELS[s.category]}
                            </span>
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap text-center text-[#52525B]">
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-[#9CA3AF]" />
                              {s.tutorsCount}
                            </span>
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap text-center text-[#52525B]">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="w-3.5 h-3.5 text-[#9CA3AF]" />
                              {s.sessionsCount}
                            </span>
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            {s.isActive ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F7F5] text-[#0D9488] text-[11.5px] font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488]" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#6B7280] text-[11.5px] font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#9CA3AF]" />
                                Désactivée
                              </span>
                            )}
                          </td>
                          <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setRenameTarget(s);
                                  setRenameValue(s.name);
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#334155] text-[12px] font-semibold transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                Renommer
                              </button>
                              {s.isActive ? (
                                <button
                                  type="button"
                                  disabled={busyId === s.id}
                                  onClick={() => void handleToggleActive(s)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] hover:bg-[#FFEDD5] text-[#C2410C] text-[12px] font-bold transition-colors cursor-pointer"
                                >
                                  <Ban className="w-3 h-3" />
                                  Désactiver
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyId === s.id}
                                  onClick={() => void handleToggleActive(s)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E6F7F5] border border-[#99F6E4] hover:bg-[#CCFBF1] text-[#0D9488] text-[12px] font-bold transition-colors cursor-pointer"
                                >
                                  <PlayCircle className="w-3 h-3" />
                                  Réactiver
                                </button>
                              )}
                            </div>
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
        </div>
      </div>

      {/* Add Subject Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-[420px] bg-white rounded-2xl p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-extrabold text-[#111827]">Ajouter une matière</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#3F3F46] mb-1">
                Catégorie
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as SubjectCategoryId)}
                className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px]"
              >
                {SUBJECT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.id === 'annee3' ? '(tuteurs 3e année uniquement)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#3F3F46] mb-1">
                Nom de la matière
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex : Sécurité applicative"
                className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="py-2.5 rounded-xl bg-[#F5F4F0] text-[#3F3F46] text-[14px] font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingAdd}
                className="py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-[14px] font-bold cursor-pointer"
              >
                {savingAdd ? 'Ajout...' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Subject Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRename}
            className="w-full max-w-[420px] bg-white rounded-2xl p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-extrabold text-[#111827]">Renommer la matière</h3>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#3F3F46] mb-1">
                Nouveau nom
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full rounded-xl border border-[#ECEAE4] bg-[#F7F6F2] px-3.5 py-2.5 text-[14px] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="py-2.5 rounded-xl bg-[#F5F4F0] text-[#3F3F46] text-[14px] font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingRename}
                className="py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-[14px] font-bold cursor-pointer"
              >
                {savingRename ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
};
