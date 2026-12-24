import React from 'react';
import type { SubjectCategoryId } from '../../types';

export const SubjectIcon: React.FC<{ id: SubjectCategoryId; className?: string }> = ({
  id,
  className = 'w-12 h-12',
}) => {
  switch (id) {
    case 'maths':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="mBlue" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="1" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          {/* Ruler behind */}
          <rect
            x="16"
            y="14"
            width="10"
            height="36"
            rx="3"
            transform="rotate(-18 16 14)"
            fill="#93C5FD"
          />
          <path d="M18 22h3M20 27h3M21.5 32h3M23 37h3" stroke="#1E40AF" strokeWidth="1.8" strokeLinecap="round" />
          {/* Compass */}
          <circle cx="34" cy="15" r="4.5" fill="#2563EB" />
          <path d="M34 19L22 50" stroke="url(#mBlue)" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M34 19L46 50" stroke="url(#mBlue)" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M25 36h18" stroke="#1E40AF" strokeWidth="3" strokeLinecap="round" />
          {/* Pi accent */}
          <text
            x="34"
            y="53"
            textAnchor="middle"
            fill="#1D4ED8"
            fontSize="17"
            fontWeight="800"
            fontFamily="Georgia, serif"
          >
            π
          </text>
        </svg>
      );

    case 'info':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="screenGrad" x1="12" y1="14" x2="52" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3B82F6" />
              <stop offset="1" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <rect x="11" y="14" width="42" height="28" rx="5" fill="#93C5FD" />
          <rect x="14" y="17" width="36" height="22" rx="3" fill="url(#screenGrad)" />
          <path
            d="M26 24l-4 4 4 4M38 24l4 4-4 4M34 22l-4 12"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M7 44h50l-3 6H10l-3-6z" fill="#60A5FA" />
          <rect x="26" y="45.5" width="12" height="2.2" rx="1.1" fill="#1D4ED8" />
        </svg>
      );

    case 'eco':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="11" y="37" width="9" height="15" rx="2.5" fill="#60A5FA" />
          <rect x="23" y="29" width="9" height="23" rx="2.5" fill="#3B82F6" />
          <rect x="35" y="21" width="9" height="31" rx="2.5" fill="#2563EB" />
          <path
            d="M12 30L26 21L35 24L49 12"
            stroke="#F97316"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M42 12h7v7"
            stroke="#F97316"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="45" cy="43" r="10.5" fill="#F97316" stroke="#FFF7ED" strokeWidth="2" />
          <text
            x="45"
            y="47"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            €
          </text>
        </svg>
      );

    case 'langues':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="bubbleBlue" x1="8" y1="12" x2="40" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="1" stopColor="#2563EB" />
            </linearGradient>
            <linearGradient id="bubbleOrange" x1="26" y1="22" x2="56" y2="50" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FB923C" />
              <stop offset="1" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <path
            d="M36 27c0-7.2-6.7-13-15-13S6 19.8 6 27c0 3.7 1.8 7 4.6 9.4L9 44l7.8-2.6c1.3.4 2.7.6 4.2.6 8.3 0 15-5.8 15-15z"
            fill="url(#bubbleBlue)"
          />
          <path
            d="M28 36c0-6.6 6-12 13.5-12S55 29.4 55 36c0 3.4-1.6 6.4-4.1 8.6L52.5 51l-7-2.4c-1.2.3-2.6.4-4 .4-7.5 0-13.5-5.4-13.5-13z"
            fill="url(#bubbleOrange)"
          />
        </svg>
      );
  }
};
