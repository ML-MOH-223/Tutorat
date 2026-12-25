import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Star } from 'lucide-react';
import type { Tutor } from '../../types';
import { Avatar } from './Avatar';

interface TutorCardProps {
  tutor: Tutor;
}

export const TutorCard: React.FC<TutorCardProps> = ({ tutor }) => {
  const navigate = useNavigate();
  const visibleSubjects = tutor.subjects.slice(0, 3);
  const extraCount = Math.max(0, tutor.subjects.length - visibleSubjects.length);

  return (
    <article className="bg-white rounded-[24px] p-4 border border-[#ECEAE4] shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
      {/* Header row: Avatar + Name/Year + Rating */}
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => navigate(`/tuteur/${tutor.id}`)}
          className="cursor-pointer shrink-0"
        >
          <Avatar
            src={tutor.avatar}
            alt={tutor.fullName}
            initials={tutor.initials}
            bg={tutor.avatarBg}
            size="md"
            rounded="2xl"
          />
        </button>

        <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => navigate(`/tuteur/${tutor.id}`)}
              className="text-[17px] font-bold text-[#111827] leading-tight hover:text-[#2563EB] transition-colors cursor-pointer text-left truncate block"
            >
              {tutor.firstName}
            </button>
            <p className="text-[13px] text-[#6B7280] mt-0.5">{tutor.year}</p>
          </div>

          <div className="flex items-center gap-1 shrink-0 pt-0.5">
            <Star className="w-4 h-4 text-[#F97316] fill-[#F97316]" />
            <span className="text-[14px] font-bold text-[#111827]">
              {tutor.reviewsCount > 0 ? tutor.rating.toFixed(1) : '—'}
            </span>
            <span className="text-[13px] text-[#6B7280]">({tutor.reviewsCount})</span>
          </div>
        </div>
      </div>

      {/* Full-width compact subject pills */}
      {tutor.subjects.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {visibleSubjects.map((subject) => (
            <span
              key={subject}
              className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-semibold leading-tight"
            >
              {subject}
            </span>
          ))}
          {extraCount > 0 && (
            <button
              type="button"
              onClick={() => navigate(`/tuteur/${tutor.id}`)}
              className="px-2.5 py-1 rounded-full bg-[#F5F4F0] hover:bg-[#EAE8E1] text-[#52525B] text-[12px] font-bold leading-tight cursor-pointer"
            >
              +{extraCount}
            </button>
          )}
        </div>
      )}

      <div className="border-t border-[#F1EFEA] mt-3.5 pt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[#0D9488] text-[13px] font-medium min-w-0">
          <Clock className="w-4 h-4 shrink-0" />
          <span className="truncate">{tutor.nextSlotLabel}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate(`/tuteur/${tutor.id}`)}
            className="px-4 py-2 rounded-full bg-[#F5F4F0] hover:bg-[#EAE8E1] text-[#111827] text-[13px] font-semibold transition-colors cursor-pointer"
          >
            Profil
          </button>
          <button
            type="button"
            onClick={() => navigate(`/reserver/${tutor.id}`)}
            className="px-4 py-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[13px] font-bold shadow-xs transition-colors cursor-pointer"
          >
            Réserver
          </button>
        </div>
      </div>
    </article>
  );
};
