import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUBJECT_CATEGORIES } from '../data/mockData';
import type { SessionMode, SubjectCategoryId } from '../types';
import { TutorCard } from '../components/common/TutorCard';

export const SearchPage: React.FC = () => {
  const { tutors } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const initialCategory = (searchParams.get('matiere') as SubjectCategoryId | null) ?? 'all';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<SubjectCategoryId | 'all'>(
    initialCategory
  );
  const [selectedYear, setSelectedYear] = useState<'all' | '2e année' | '3e année'>('all');
  const [selectedMode, setSelectedMode] = useState<'all' | SessionMode>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);

  const handleCategoryChange = (cat: SubjectCategoryId | 'all') => {
    setSelectedCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'all') next.delete('matiere');
    else next.set('matiere', cat);
    setSearchParams(next, { replace: true });
  };

  const filteredTutors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tutors.filter((tutor) => {
      if (selectedCategory !== 'all') {
        const matchesCat = tutor.categoryIds
          ? tutor.categoryIds.includes(selectedCategory)
          : tutor.categoryId === selectedCategory;
        if (!matchesCat) return false;
      }
      if (selectedYear !== 'all' && tutor.year !== selectedYear) {
        return false;
      }
      if (selectedMode !== 'all' && !tutor.modes.includes(selectedMode)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        tutor.firstName,
        tutor.fullName,
        tutor.program,
        tutor.year,
        ...tutor.subjects,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [tutors, query, selectedCategory, selectedYear, selectedMode]);

  const activeFiltersCount =
    (selectedYear !== 'all' ? 1 : 0) + (selectedMode !== 'all' ? 1 : 0);

  const resetAll = () => {
    setQuery('');
    handleCategoryChange('all');
    setSelectedYear('all');
    setSelectedMode('all');
  };

  return (
    <div className="px-5 pt-6 pb-4 space-y-5">
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#111827] leading-tight tracking-tight">
            Recherche
          </h1>
          <p className="text-[14px] text-[#6B7280] mt-0.5">
            Trouve un tuteur de 2e ou 3e année
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-label="Afficher les filtres"
          className={`relative w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-colors cursor-pointer ${
            showFilters || activeFiltersCount > 0
              ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]'
              : 'bg-white border-[#ECEAE4] text-[#111827]'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5" />
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#F97316] text-white text-[11px] font-bold flex items-center justify-center">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </header>

      {/* Search Input */}
      <div className="flex items-center bg-white rounded-full px-4 py-2.5 border border-[#ECEAE4] shadow-[0_2px_10px_rgba(15,23,42,0.03)] focus-within:border-[#2563EB]/50 transition-colors">
        <Search className="w-5 h-5 text-[#71717A] shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Matière, prénom ou notion (ex. SQL, Réseaux)..."
          className="flex-1 bg-transparent px-3 text-[14px] text-[#111827] placeholder:text-[#71717A] focus:outline-none min-w-0"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Effacer la recherche"
            className="w-6 h-6 rounded-full bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Subject category pills — smooth infinite marquee */}
      <div
        className="relative -mx-5 overflow-hidden py-0.5"
        onTouchStart={() => setMarqueePaused(true)}
        onTouchEnd={() => setMarqueePaused(false)}
        onTouchCancel={() => setMarqueePaused(false)}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-7 z-10 bg-gradient-to-r from-[#F7F6F2] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-7 z-10 bg-gradient-to-l from-[#F7F6F2] to-transparent"
        />

        <div className={`subjects-marquee-track ${marqueePaused ? 'is-paused' : ''}`}>
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1}
              className="flex items-center gap-2 pr-2"
            >
              <button
                type="button"
                tabIndex={dup === 1 ? -1 : 0}
                onClick={() => handleCategoryChange('all')}
                className={`px-4 py-2 rounded-full text-[13px] font-semibold shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-white border border-[#ECEAE4] text-[#3F3F46] hover:bg-[#FAF9F5]'
                }`}
              >
                Toutes
              </button>
              {SUBJECT_CATEGORIES.map((cat) => (
                <button
                  key={`${dup}-${cat.id}`}
                  type="button"
                  tabIndex={dup === 1 ? -1 : 0}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`px-4 py-2 rounded-full text-[13px] font-semibold shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-[#2563EB] text-white shadow-xs'
                      : 'bg-white border border-[#ECEAE4] text-[#3F3F46] hover:bg-[#FAF9F5]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Collapsible extra filters */}
      {showFilters && (
        <div className="bg-white rounded-[22px] p-4 border border-[#ECEAE4] space-y-3.5 shadow-xs">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#6B7280] mb-2">
              Promo du tuteur
            </p>
            <div className="flex gap-2">
              {(['all', '2e année', '3e année'] as const).map((year) => (
                <button
                  key={year}
                  type="button"
                  onClick={() => setSelectedYear(year)}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                    selectedYear === year
                      ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
                      : 'bg-[#F5F4F0] text-[#52525B]'
                  }`}
                >
                  {year === 'all' ? 'Toutes' : year}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#6B7280] mb-2">
              Format de séance
            </p>
            <div className="flex gap-2">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'campus', label: 'Sur le campus' },
                  { id: 'visio', label: 'En visio' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedMode(opt.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                    selectedMode === opt.id
                      ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
                      : 'bg-[#F5F4F0] text-[#52525B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results count */}
      <div className="flex items-center justify-between text-[13px] text-[#6B7280]">
        <span>
          <strong className="text-[#111827]">{filteredTutors.length}</strong>{' '}
          {filteredTutors.length > 1 ? 'tuteurs disponibles' : 'tuteur disponible'}
        </span>
        {(query || selectedCategory !== 'all' || activeFiltersCount > 0) && (
          <button
            type="button"
            onClick={resetAll}
            className="text-[#2563EB] font-semibold hover:underline cursor-pointer"
          >
            Réinitialiser
          </button>
        )}
      </div>

      {/* Tutor results */}
      {filteredTutors.length > 0 ? (
        <div className="space-y-3.5">
          {filteredTutors.map((tutor) => (
            <TutorCard key={tutor.id} tutor={tutor} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-[24px] p-8 border border-[#ECEAE4] text-center space-y-3">
          <p className="text-[16px] font-bold text-[#111827]">Aucun tuteur trouvé</p>
          <p className="text-[13px] text-[#6B7280]">
            Essaie un autre mot-clé ou élargis tes filtres de matière.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="px-4 py-2 rounded-full bg-[#2563EB] text-white text-[13px] font-semibold cursor-pointer"
          >
            Voir tous les tuteurs
          </button>
        </div>
      )}
    </div>
  );
};
