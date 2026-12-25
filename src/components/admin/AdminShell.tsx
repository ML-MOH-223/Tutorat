import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  Star,
  UserCheck,
  X,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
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

  const renderSidebarContent = (onClose?: () => void) => (
    <>
      <div>
        {/* Brand */}
        <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-promotutor.jpg"
              alt="PromoTutor"
              className="w-11 h-11 rounded-2xl object-contain bg-white border border-[#ECEAE4] p-1 shrink-0 shadow-2xs"
            />
            <div className="min-w-0">
              <p className="text-[16px] font-extrabold text-[#111827] leading-tight tracking-tight">
                Promo<span className="text-[#F97316]">Tutor</span>
              </p>
              <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[10.5px] font-bold">
                Administration
              </span>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le menu"
              className="w-9 h-9 rounded-full bg-[#F7F6F2] text-[#52525B] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="mx-5 border-t border-[#F1EFEA] mb-3" />

        {/* Nav items */}
        <nav aria-label="Navigation administration" className="px-3.5 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  onClose?.();
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl text-[14px] transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white font-bold shadow-[0_8px_18px_rgba(37,99,235,0.28)]'
                    : 'text-[#52525B] hover:bg-[#F7F6F2] hover:text-[#111827] font-medium'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-[#FFF7ED] text-[#EA580C]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="p-3.5 m-3 rounded-2xl bg-[#F7F6F2] border border-[#ECEAE4] space-y-1">
        <button
          type="button"
          onClick={() => {
            onClose?.();
            navigate('/');
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-semibold text-[#52525B] hover:bg-white hover:text-[#2563EB] hover:shadow-2xs transition-all cursor-pointer"
        >
          <GraduationCap className="w-[17px] h-[17px] shrink-0" />
          <span>Vue étudiante</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onClose?.();
            void signOut();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13.5px] font-semibold text-[#6B7280] hover:bg-[#FFF7ED] hover:text-[#C2410C] transition-all cursor-pointer"
        >
          <LogOut className="w-[17px] h-[17px] shrink-0" />
          <span>Déconnexion</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen w-full bg-[#F7F6F2] flex text-[#111827] p-2.5 sm:p-3.5 gap-4 overflow-x-clip">
      {/* Desktop Floating Sidebar */}
      <aside className="hidden lg:flex w-[244px] shrink-0 bg-white rounded-[28px] shadow-[0_10px_32px_rgba(15,23,42,0.05)] border border-[#ECEAE4] flex-col justify-between sticky top-3.5 h-[calc(100vh-1.75rem)] overflow-hidden">
        {renderSidebarContent()}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[275px] max-w-[84vw] m-2.5 bg-white rounded-[28px] shadow-2xl border border-[#ECEAE4] flex flex-col justify-between overflow-y-auto">
            {renderSidebarContent(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col gap-4 sm:gap-5">
        {/* Floating Glass Top Bar */}
        <header className="sticky top-2.5 sm:top-3.5 z-20 bg-white/95 backdrop-blur-md rounded-[22px] sm:rounded-[24px] shadow-[0_8px_24px_rgba(15,23,42,0.04)] border border-[#ECEAE4] px-4 sm:px-7 py-3 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden w-10 h-10 rounded-2xl bg-[#F7F6F2] border border-[#ECEAE4] flex items-center justify-center text-[#111827] shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="text-[18px] sm:text-[22px] font-extrabold text-[#111827] leading-tight tracking-tight truncate">
                {title}
              </h1>
              <p className="text-[12px] sm:text-[13px] text-[#6B7280] mt-0.5 truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {onSearchChange && (
              <div className="hidden xl:flex items-center gap-2.5 bg-[#F7F6F2] border border-[#ECEAE4] rounded-full px-4 py-2 w-[260px] focus-within:bg-white focus-within:border-[#2563EB] focus-within:ring-3 focus-within:ring-[#2563EB]/10 transition-all">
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

            <div className="flex items-center gap-2.5 p-1 sm:pl-1.5 sm:pr-4 sm:py-1.5 rounded-full bg-[#F7F6F2] border border-[#ECEAE4]">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={adminName}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover shrink-0 ring-2 ring-white"
                />
              ) : (
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white text-[12px] font-extrabold flex items-center justify-center shrink-0">
                  {adminInitials}
                </div>
              )}
              <div className="hidden sm:block leading-tight">
                <p className="text-[13px] font-bold text-[#111827]">{adminName}</p>
                <p className="text-[11px] font-semibold text-[#6B7280]">Administrateur</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-0.5 sm:px-1 pb-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
