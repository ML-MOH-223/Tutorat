import React from 'react';
import type { SubjectCategoryId } from '../../types';

export const SubjectIcon: React.FC<{ id: SubjectCategoryId; className?: string }> = ({
  id,
  className = 'w-12 h-12',
}) => {
  switch (id) {
    case 'general':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="genBlue" x1="10" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="1" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          {/* Open book */}
          <path
            d="M10 20c6-3 15-3 22 2v28c-7-5-16-5-22-2V20z"
            fill="url(#genBlue)"
          />
          <path
            d="M54 20c-6-3-15-3-22 2v28c7-5 16-5 22-2V20z"
            fill="#93C5FD"
          />
          <path d="M16 28h10M16 34h10M38 28h10M38 34h10" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          {/* Orange bookmark */}
          <path d="M42 15h8v14l-4-3-4 3V15z" fill="#F97316" />
        </svg>
      );

    case 'tronc_commun':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="tcShield" x1="14" y1="10" x2="50" y2="54" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="1" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          {/* Shield for Cyber + Support */}
          <path
            d="M32 9L13 17v14c0 12.5 8 21.5 19 25 11-3.5 19-12.5 19-25V17L32 9z"
            fill="url(#tcShield)"
          />
          <path
            d="M32 15l-13 5.5v10c0 9 5.5 15.5 13 18.5 7.5-3 13-9.5 13-18.5v-10L32 15z"
            fill="#93C5FD"
            fillOpacity="0.3"
          />
          <path
            d="M24 32l5.5 5.5L41 26"
            stroke="#FFFFFF"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="47" cy="45" r="7" fill="#F97316" stroke="#FFF7ED" strokeWidth="2" />
          <path d="M47 42v6M44 45h6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'slam':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="slamGrad" x1="12" y1="14" x2="52" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3B82F6" />
              <stop offset="1" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <rect x="11" y="14" width="42" height="28" rx="5" fill="#93C5FD" />
          <rect x="14" y="17" width="36" height="22" rx="3" fill="url(#slamGrad)" />
          <path
            d="M26 24l-4 4 4 4M38 24l4 4-4 4M34 22l-4 12"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M7 44h50l-3 6H10l-3-6z" fill="#60A5FA" />
          <rect x="26" y="45.5" width="12" height="2.2" rx="1.1" fill="#F97316" />
        </svg>
      );

    case 'sisr':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="sisrGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="1" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          {/* Server rack */}
          <rect x="12" y="12" width="40" height="14" rx="4" fill="url(#sisrGrad)" />
          <rect x="12" y="30" width="40" height="14" rx="4" fill="#3B82F6" />
          <circle cx="20" cy="19" r="2.5" fill="#F97316" />
          <circle cx="28" cy="19" r="2.5" fill="#BFDBFE" />
          <rect x="36" y="17.5" width="10" height="3" rx="1.5" fill="#FFFFFF" />
          <circle cx="20" cy="37" r="2.5" fill="#34D399" />
          <circle cx="28" cy="37" r="2.5" fill="#BFDBFE" />
          <rect x="36" y="35.5" width="10" height="3" rx="1.5" fill="#FFFFFF" />
          {/* Network connector */}
          <path d="M32 44v7M20 51h24" stroke="#1D4ED8" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="51" r="3.5" fill="#F97316" />
        </svg>
      );

    case 'annee3':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="cloudGrad" x1="10" y1="18" x2="54" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="1" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          {/* Cloud + Orange accent for DevOps/Cloud/3e année */}
          <path
            d="M46 44H19a9 9 0 0 1-1.5-17.87A13 13 0 0 1 42.3 22a10 10 0 0 1 3.7 19.3V44z"
            fill="url(#cloudGrad)"
          />
          <circle cx="45" cy="20" r="8" fill="#F97316" stroke="#FFF7ED" strokeWidth="2" />
          <text
            x="45"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            3e
          </text>
          <path
            d="M25 36l4-4 4 4M29 32v14"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};
