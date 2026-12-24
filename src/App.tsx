import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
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
import { MessagesPage } from './pages/MessagesPage';
import { TutorSpacePage } from './pages/TutorSpacePage';
import { AdminTutorsPage } from './pages/AdminTutorsPage';
import { NotificationsPage } from './pages/NotificationsPage';

const AppRoutes: React.FC = () => {
  const location = useLocation();
  const hideBottomNav =
    location.pathname.startsWith('/tuteur/') ||
    location.pathname.startsWith('/reserver/') ||
    location.pathname.startsWith('/messages/') ||
    location.pathname.startsWith('/espace-tuteur') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/notifications');

  return (
    <MobileShell hideBottomNav={hideBottomNav}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/recherche" element={<SearchPage />} />
        <Route path="/seances" element={<SessionsPage />} />
        <Route path="/profil" element={<ProfilePage />} />
        <Route path="/tuteur/:tutorId" element={<TutorProfilePage />} />
        <Route path="/reserver/:tutorId" element={<BookingPage />} />
        <Route path="/messages/:tutorId" element={<MessagesPage />} />
        <Route path="/espace-tuteur" element={<TutorSpacePage />} />
        <Route path="/admin" element={<AdminTutorsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MobileShell>
  );
};

const AuthGate: React.FC = () => {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <MobileShell hideBottomNav>
        <div className="flex-1 min-h-[70vh] flex flex-col items-center justify-center gap-3 px-6">
          <div className="w-8 h-8 rounded-full border-3 border-[#2563EB] border-t-transparent animate-spin" />
          <p className="text-[14px] font-medium text-[#6B7280]">Chargement de PromoTutor...</p>
        </div>
      </MobileShell>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  return <AppRoutes />;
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
