import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  MessageSquare,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  fetchAdminReviewsDetailed,
  type AdminReviewRow,
} from '../../lib/adminApi';
import { adminDeleteReview } from '../../lib/reviewsApi';

export const AdminReviewsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState<'all' | '5' | '4' | '3' | 'low'>('all');
  const [deleteTarget, setDeleteTarget] = useState<AdminReviewRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const rows = await fetchAdminReviewsDetailed();
    setReviews(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (ratingFilter === '5' && r.rating !== 5) return false;
      if (ratingFilter === '4' && r.rating !== 4) return false;
      if (ratingFilter === '3' && r.rating !== 3) return false;
      if (ratingFilter === 'low' && r.rating > 2) return false;
      if (!q) return true;
      return `${r.studentName} ${r.tutorName} ${r.subjectName} ${r.comment}`
        .toLowerCase()
        .includes(q);
    });
  }, [reviews, search, ratingFilter]);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length)
          .toFixed(1)
          .replace('.', ',')
      : '—';
  const lowCount = reviews.filter((r) => r.rating <= 2).length;
  const fiveStarCount = reviews.filter((r) => r.rating === 5).length;

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setFeedback(null);
    const res = await adminDeleteReview(deleteTarget.id);
    setBusyId(null);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    setFeedback({ type: 'ok', text: 'Avis supprimé et moyenne du tuteur recalculée.' });
    setDeleteTarget(null);
    await loadData();
  };

  return (
    <AdminShell
      title="Avis"
      subtitle="Retours des étudiants sur les séances de tutorat"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Rechercher un étudiant, un tuteur, un mot..."
    >
      <div className="space-y-6">
        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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

          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(13,148,136,0.28)]">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Avis publiés</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {reviews.length}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 flex items-center gap-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(249,115,22,0.28)]">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[13px] text-[#64748B] font-semibold">Notes basses (1–2)</p>
              <p className="text-[30px] font-extrabold text-[#0F172A] leading-tight">
                {lowCount}
              </p>
              <p className="text-[11.5px] text-[#64748B] mt-0.5">
                {fiveStarCount} avis à 5 étoiles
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
            <h2 className="text-[20px] font-extrabold text-[#111827]">Tous les avis</h2>
            <p className="text-[13px] text-[#6B7280] mt-0.5">
              {filtered.length} avis affiché{filtered.length > 1 ? 's' : ''} sur {reviews.length}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-white border border-[#ECEAE4] rounded-full px-3.5 py-2 w-full sm:w-[250px]">
              <Search className="w-4 h-4 text-[#9CA3AF] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un étudiant, un tuteur..."
                className="w-full bg-transparent text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>

            <select
              value={ratingFilter}
              onChange={(e) =>
                setRatingFilter(e.target.value as 'all' | '5' | '4' | '3' | 'low')
              }
              className="bg-white border border-[#ECEAE4] rounded-xl px-3.5 py-2 text-[13px] font-semibold text-[#3F3F46] focus:outline-none cursor-pointer"
            >
              <option value="all">Toutes les notes</option>
              <option value="5">5 étoiles</option>
              <option value="4">4 étoiles</option>
              <option value="3">3 étoiles</option>
              <option value="low">Notes basses (1–2)</option>
            </select>
          </div>
        </div>

        {/* Reviews Table */}
        <div className="bg-white rounded-[26px] border border-[#ECEAE4] overflow-hidden shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          {loading ? (
            <div className="p-12 text-center text-[14px] text-[#6B7280]">
              Chargement des avis...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-[16px] font-extrabold text-[#111827]">Aucun avis publié</p>
              <p className="text-[13.5px] text-[#6B7280]">
                Les avis laissés par les étudiants après leurs séances terminées apparaîtront ici.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile cards (no horizontal scroll) */}
              <div className="md:hidden divide-y divide-[#F1EFEA]">
                {filtered.map((r) => (
                  <div key={r.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-[#111827] text-[14px] truncate">
                          {r.studentName} → {r.tutorName}
                        </p>
                        <p className="text-[12px] text-[#6B7280]">
                          {r.subjectName} · {r.dateLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => setDeleteTarget(r)}
                        aria-label="Supprimer cet avis"
                        className="w-8 h-8 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= r.rating
                              ? 'text-[#F97316] fill-[#F97316]'
                              : 'text-[#E5E7EB]'
                          }`}
                        />
                      ))}
                      <strong className="text-[12px] text-[#111827] ml-1">{r.rating}/5</strong>
                    </div>
                    {r.comment && <p className="text-[13px] text-[#52525B]">{r.comment}</p>}
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F1EFEA] text-[11.5px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                    <th className="py-3.5 px-5">Étudiant</th>
                    <th className="py-3.5 px-4">Tuteur</th>
                    <th className="py-3.5 px-4">Matière</th>
                    <th className="py-3.5 px-4">Note</th>
                    <th className="py-3.5 px-4">Commentaire</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFEA] text-[13.5px]">
                  {filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FAF9F5]">
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-extrabold flex items-center justify-center shrink-0">
                            {r.studentInitials}
                          </span>
                          <div>
                            <p className="font-bold text-[#111827]">{r.studentName}</p>
                            <p className="text-[12px] text-[#6B7280]">{r.studentYearLabel}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#3F3F46] whitespace-nowrap">
                        {r.tutorName}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-md bg-[#F5F4F0] text-[#3F3F46] text-[12px] font-medium">
                          {r.subjectName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`w-3.5 h-3.5 ${
                                  n <= r.rating
                                    ? 'text-[#F97316] fill-[#F97316]'
                                    : 'text-[#E5E7EB]'
                                }`}
                              />
                            ))}
                          </div>
                          <strong className="text-[#111827] text-[12.5px]">{r.rating}/5</strong>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#52525B] max-w-[300px]">
                        <p className="line-clamp-2">{r.comment || '—'}</p>
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7280] whitespace-nowrap">
                        {r.dateLabel}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => setDeleteTarget(r)}
                          aria-label="Supprimer cet avis"
                          className="w-8 h-8 rounded-lg bg-white border border-[#ECEAE4] hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#DC2626] text-[#71717A] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Delete Review Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-[400px] bg-white rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[18px] font-extrabold text-[#111827]">
                Supprimer cet avis ?
              </h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="w-8 h-8 rounded-full bg-[#F5F4F0] flex items-center justify-center text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[13.5px] text-[#52525B]">
              L&apos;avis de <strong>{deleteTarget.studentName}</strong> ({deleteTarget.rating}/5)
              sur <strong>{deleteTarget.tutorName}</strong> sera supprimé et la moyenne du tuteur
              recalculée automatiquement.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="py-2.5 rounded-xl bg-[#F5F4F0] text-[#3F3F46] text-[14px] font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => void handleConfirmDelete()}
                className="py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-[14px] font-bold cursor-pointer"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
};
