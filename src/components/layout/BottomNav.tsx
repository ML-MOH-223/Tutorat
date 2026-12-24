import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, Home, Search, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const BottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { sessions } = useApp();

  const upcomingCount = sessions.filter(
    (s) => s.status === 'confirmed' || s.status === 'pending'
  ).length;

  const items = [
    { path: '/', label: 'Accueil', icon: Home },
    { path: '/recherche', label: 'Recherche', icon: Search },
    { path: '/seances', label: 'Mes séances', icon: CalendarDays, badge: upcomingCount },
    { path: '/profil', label: 'Profil', icon: User },
  ];

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed sm:absolute bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#ECEAE4] px-2 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-4 items-center">
        {items.map((item) => {
          const isActive =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`relative flex flex-col items-center justify-center gap-1 py-1 transition-colors cursor-pointer ${
                isActive ? 'text-[#2563EB]' : 'text-[#71717A] hover:text-[#3F3F46]'
              }`}
            >
              <div className="relative">
                <Icon
                  className="w-[22px] h-[22px]"
                  strokeWidth={isActive ? 2.3 : 1.9}
                  fill={isActive && (item.path === '/' || item.path === '/profil') ? 'currentColor' : 'none'}
                />
                {item.badge !== undefined && item.badge > 0 && !isActive && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[11px] leading-tight ${
                  isActive ? 'font-bold text-[#2563EB]' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
