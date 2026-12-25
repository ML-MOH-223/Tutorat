import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  LayoutGrid,
  LogOut,
  Search,
  Star,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchPendingApplicationsCount } from '../../lib/adminApi';

interface AdminShellProps {
  title: string;
  subtitle: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({
  title,
  subtitle,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Rechercher un étudiant, une matière...',
  children,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetchPendingApplicationsCount().then((c) => {
      if (active) setPendingCount(c);
    });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const navItems = [
    { path: '/admin', label: "Vue d'ensemble", icon: LayoutGrid, exact: true },
    { path: '/admin/demandes', label: 'Demandes', icon: FileText, badge: pendingCount },
    { path: '/admin/etudiants', label: 'Étudiants', icon: GraduationCap },
    { path: '/admin/tuteurs', label: 'Tuteurs', icon: UserCheck },
    { path: '/admin/seances', label: 'Séances', icon: CalendarDays },
    { path: '/admin/avis', label: 'Avis', icon: Star },
    { path: '/admin/matieres', label: 'Matières', icon: BookOpen },
  ];

  const adminName = profile
    ? `${profile.prenom} ${profile.nom}`.trim()
    : 'Administrateur';
  const adminInitials = profile
    ? `${profile.prenom[0] ?? ''}${profile.nom[0] ?? ''}`.toUpperCase() || 'AD'
    : 'AD';

  return (
    <div className="min-h-screen w-full bg-[#F7F6F2] flex text-[#111827]">
      {/* Left Sidebar */}
      <aside className="w-[235px] shrink-0 bg-white border-r border-[#ECEAE4] flex flex-col justify-between sticky top-0 h-screen">
        <div>
          {/* Brand */}
          <div className="px-5 py-4 flex items-center gap-3 border-b border-[#F1EFEA]">
            <img
              src="/logo-promotutor.jpg"
              alt="PromoTutor"
              className="w-11 h-11 rounded-xl object-contain bg-white border border-[#ECEAE4] p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[16px] font-extrabold text-[#111827] leading-tight">
                PromoTutor
              </p>
              <p className="text-[12px] text-[#6B7280] leading-tight mt-0.5">
                Administration
              </p>
            </div>
          </div>

          {/* Nav items */}
          <nav aria-label="Navigation administration" className="px-3 mt-2 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path);

              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[14px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EFF6FF] text-[#2563EB] font-bold'
                      : 'text-[#3F3F46] hover:bg-[#F7F6F2] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FFF7ED] text-[#EA580C] text-[11.5px] font-bold shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-[#F1EFEA] space-y-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-medium text-[#6B7280] hover:bg-[#F7F6F2] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <GraduationCap className="w-[17px] h-[17px] shrink-0" />
            <span>Vue étudiante</span>
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium text-[#3F3F46] hover:bg-[#FFF7ED] hover:text-[#C2410C] transition-colors cursor-pointer"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#ECEAE4] px-8 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[22px] font-extrabold text-[#111827] leading-tight truncate">
              {title}
            </h1>
            <p className="text-[13px] text-[#6B7280] mt-0.5 truncate">{subtitle}</p>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            {onSearchChange && (
              <div className="hidden lg:flex items-center gap-2.5 bg-[#F7F6F2] border border-[#ECEAE4] rounded-xl px-3.5 py-2 w-[270px] focus-within:border-[#2563EB]/50">
                <Search className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                <input
                  type="text"
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full bg-transparent text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
                />
              </div>
            )}

            <div className="flex items-center gap-3 pl-2 border-l border-[#ECEAE4]">
              <div className="w-9 h-9 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-[13px] font-extrabold flex items-center justify-center shrink-0">
                {adminInitials}
              </div>
              <div className="leading-tight">
                <p className="text-[13.5px] font-bold text-[#111827]">{adminName}</p>
                <p className="text-[11.5px] text-[#6B7280]">Administrateur</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-8 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
