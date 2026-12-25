import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { MobileShell } from './components/layout/MobileShell';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { SessionsPage } from './pages/SessionsPage';
import { ProfilePage } from './pages/ProfilePage';
import { TutorProfilePage } from './pages/TutorProfilePage';
import { BookingPage } from './pages/BookingPage';
import { TutorSpacePage } from './pages/TutorSpacePage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminPlaceholderPage } from './pages/admin/AdminPlaceholderPage';

const StudentRoutes: React.FC = () => {
  const location = useLocation();
  const hideBottomNav =
    location.pathname.startsWith('/tuteur/') ||
    location.pathname.startsWith('/reserver/') ||
    location.pathname.startsWith('/espace-tuteur');

  return (
    <MobileShell hideBottomNav={hideBottomNav}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/recherche" element={<SearchPage />} />
        <Route path="/seances" element={<SessionsPage />} />
        <Route path="/profil" element={<ProfilePage />} />
        <Route path="/tuteur/:tutorId" element={<TutorProfilePage />} />
        <Route path="/reserver/:tutorId" element={<BookingPage />} />
        <Route path="/espace-tuteur" element={<TutorSpacePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MobileShell>
  );
};

const AdminForbiddenScreen: React.FC = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen w-full bg-[#F7F6F2] flex items-center justify-center p-6">
      <div className="bg-white rounded-[24px] border border-[#ECEAE4] p-8 max-w-[420px] w-full text-center space-y-4 shadow-sm">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-[20px] font-extrabold text-[#111827]">
          Accès réservé aux administrateurs
        </h1>
        <p className="text-[14px] text-[#6B7280]">
          Ton compte ne dispose pas des droits administrateur pour accéder au tableau de bord
          PromoTutor Admin.
        </p>
        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white text-[14px] font-bold cursor-pointer"
          >
            Retour à l&apos;application étudiante
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full py-2.5 rounded-xl bg-[#F5F4F0] text-[#3F3F46] text-[13.5px] font-semibold cursor-pointer"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
};

const AdminRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/admin" element={<AdminOverviewPage />} />
      <Route
        path="/admin/demandes"
        element={
          <AdminPlaceholderPage
            title="Demandes"
            subtitle="Candidatures de tuteurs à examiner"
            stepLabel="Étape 2"
          />
        }
      />
      <Route
        path="/admin/etudiants"
        element={
          <AdminPlaceholderPage
            title="Étudiants"
            subtitle="Suivi des étudiants inscrits au tutorat"
            stepLabel="Étape 2"
          />
        }
      />
      <Route
        path="/admin/tuteurs"
        element={
          <AdminPlaceholderPage
            title="Tuteurs"
            subtitle="Tuteurs validés et suivi de leurs matières"
            stepLabel="Étape 3"
          />
        }
      />
      <Route
        path="/admin/seances"
        element={
          <AdminPlaceholderPage
            title="Séances"
            subtitle="Planning et suivi des séances de tutorat"
            stepLabel="Étape 3"
          />
        }
      />
      <Route
        path="/admin/avis"
        element={
          <AdminPlaceholderPage
            title="Avis"
            subtitle="Retours des étudiants sur les séances de tutorat"
            stepLabel="Étape 4"
          />
        }
      />
      <Route
        path="/admin/matieres"
        element={
          <AdminPlaceholderPage
            title="Matières"
            subtitle="Catalogue des matières proposées en tutorat"
            stepLabel="Étape 4"
          />
        }
      />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
};

const AuthGate: React.FC = () => {
  const location = useLocation();
  const { session, profile, loading } = useAuth();
  const isAdminRoute = location.pathname.startsWith('/admin');

  if (loading) {
    if (isAdminRoute) {
      return (
        <div className="min-h-screen w-full bg-[#F7F6F2] flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 rounded-full border-3 border-[#2563EB] border-t-transparent animate-spin" />
          <p className="text-[14px] font-medium text-[#6B7280]">
            Chargement de PromoTutor Admin...
          </p>
        </div>
      );
    }

    return (
      <MobileShell hideBottomNav>
        <div className="flex-1 min-h-[70vh] flex flex-col items-center justify-center gap-3 px-6">
          <div className="w-8 h-8 rounded-full border-3 border-[#2563EB] border-t-transparent animate-spin" />
          <p className="text-[14px] font-medium text-[#6B7280]">Chargement de PromoTutor...</p>
        </div>
      </MobileShell>
    );
  }

  if (isAdminRoute) {
    if (!session) {
      return <AdminLoginPage />;
    }
    if (profile?.role !== 'admin') {
      return <AdminForbiddenScreen />;
    }
    return <AdminRoutes />;
  }

  if (!session) {
    return <AuthPage />;
  }

  return <StudentRoutes />;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <AuthGate />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
