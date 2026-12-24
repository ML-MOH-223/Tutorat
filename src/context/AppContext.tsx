import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_MESSAGES,
  INITIAL_MY_TUTOR_SLOTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PREFERENCES,
  INITIAL_STUDENT,
  INITIAL_TUTOR_REQUESTS,
  INITIAL_USER_REVIEWS,
} from '../data/mockData';
import {
  fetchVerifiedTutors,
  formatSlotDay,
  formatSlotShort,
  formatSlotTime,
  type DbVerifiedTutor,
} from '../lib/tutorsApi';
import {
  cancelBookingRpc,
  computeCountdownBadge,
  fetchStudentBookings,
  formatBookingDuration,
  type DbBooking,
} from '../lib/bookingsApi';
import { useAuth } from './AuthContext';
import type {
  Message,
  MyTutorSlot,
  NotificationItem,
  Preferences,
  Review,
  Session,
  SessionMode,
  StudentProfile,
  TimeSlot,
  Tutor,
  TutorRequest,
} from '../types';

interface ToastState {
  id: number;
  message: string;
}

interface AppContextValue {
  student: StudentProfile;
  updateStudent: (patch: Partial<StudentProfile>) => void;
  tutors: Tutor[];
  tutorsLoading: boolean;
  refreshTutors: () => Promise<void>;
  followedTutorIds: string[];
  toggleFollowTutor: (tutorId: string) => void;
  sessions: Session[];
  sessionsLoading: boolean;
  refreshSessions: () => Promise<void>;
  bookSession: (params: {
    tutor: Tutor;
    subject: string;
    slot: TimeSlot;
    mode: SessionMode;
    note?: string;
  }) => Session;
  cancelSession: (sessionId: string) => Promise<{ error: string | null }>;
  addReviewForSession: (sessionId: string, rating: number, comment: string) => void;
  userReviews: Review[];
  messages: Message[];
  sendMessage: (tutorId: string, text: string) => void;
  preferences: Preferences;
  togglePreference: (key: keyof Preferences) => void;
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  tutorRequests: TutorRequest[];
  respondToTutorRequest: (id: string, decision: 'accepted' | 'declined') => void;
  myTutorSlots: MyTutorSlot[];
  addMyTutorSlot: (slot: Omit<MyTutorSlot, 'id'>) => void;
  removeMyTutorSlot: (id: string) => void;
  toast: ToastState | null;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const AVATAR_PALETTE = ['#DBEAFE', '#E0E7FF', '#FEF3C7', '#DCFCE7', '#E0F2FE'];

function mapVerifiedTutorToUi(t: DbVerifiedTutor, index: number): Tutor {
  const firstSlot = t.slots[0];
  const fullName = t.nom_initiale ? `${t.prenom} ${t.nom_initiale}` : t.prenom;
  const initials = `${t.prenom[0] ?? ''}${t.nom_initiale[0] ?? ''}`.toUpperCase() || 'T';
  const primaryCategory = t.subjects[0]?.category ?? 'maths';
  const modes = Array.from(
    new Set(t.slots.length > 0 ? t.slots.map((s) => s.mode) : (['campus', 'visio'] as SessionMode[]))
  );

  return {
    id: t.id,
    firstName: t.prenom,
    lastNameInitial: t.nom_initiale,
    fullName,
    year: t.annee === 3 ? '3e année' : '2e année',
    program: 'MediaSchool',
    avatar: '',
    initials,
    avatarBg: AVATAR_PALETTE[index % AVATAR_PALETTE.length],
    categoryId: primaryCategory,
    subjects: t.subjects.map((s) => s.name),
    rating: 5.0,
    reviewsCount: 0,
    nextSlotLabel: firstSlot ? formatSlotShort(firstSlot.starts_at) : 'Aucun créneau libre',
    bio: t.bio || 'Tuteur validé PromoTutor.',
    sessionsCompleted: 0,
    responseTime: '< 2 h',
    modes,
    campusRoom: t.campus_room || 'Campus MediaSchool',
    availableSlots: t.slots.map((s) => ({
      id: s.id,
      subjectName: s.subject?.name,
      dayLabel: formatSlotDay(s.starts_at),
      shortDay: formatSlotShort(s.starts_at),
      time: formatSlotTime(s.starts_at),
      endTime: formatSlotTime(s.ends_at),
      mode: s.mode,
      location: s.location || (s.mode === 'visio' ? 'Lien visio' : t.campus_room || 'Campus'),
    })),
    reviews: [],
  };
}

function mapBookingToSession(b: DbBooking, index: number): Session {
  const isPast = new Date(b.ends_at).getTime() <= Date.now();
  let status: Session['status'] = b.status;
  if (isPast && b.status === 'confirmed') {
    status = 'completed';
  }

  const tutorName = b.tutor_nom_initiale
    ? `${b.tutor_prenom ?? 'Tuteur'} ${b.tutor_nom_initiale}`
    : b.tutor_prenom ?? 'Tuteur';
  const initials =
    `${(b.tutor_prenom ?? 'T')[0] ?? 'T'}${(b.tutor_nom_initiale ?? '')[0] ?? ''}`.toUpperCase();

  return {
    id: b.id,
    tutorId: b.tutor_id,
    tutorName,
    tutorYear: b.tutor_annee === 3 ? '3e année' : '2e année',
    tutorAvatar: '',
    tutorInitials: initials,
    tutorAvatarBg: AVATAR_PALETTE[index % AVATAR_PALETTE.length],
    subject: b.subject_name ?? 'Matière',
    dateLabel: formatSlotDay(b.starts_at),
    timeStart: formatSlotTime(b.starts_at),
    timeEnd: formatSlotTime(b.ends_at),
    durationLabel: formatBookingDuration(b.starts_at, b.ends_at),
    countdownBadge:
      !isPast && (b.status === 'confirmed' || b.status === 'pending')
        ? computeCountdownBadge(b.starts_at)
        : undefined,
    mode: b.mode,
    location: b.location || (b.mode === 'visio' ? 'Lien visio' : 'Campus'),
    status,
    startsAtIso: b.starts_at,
    note: b.note || undefined,
    hasReview: false,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useAuth();
  const [student, setStudent] = useState<StudentProfile>(INITIAL_STUDENT);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [tutorsLoading, setTutorsLoading] = useState(true);
  const [followedTutorIds, setFollowedTutorIds] = useState<string[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);

  const refreshTutors = useCallback(async () => {
    if (!session) {
      setTutors([]);
      setTutorsLoading(false);
      return;
    }
    setTutorsLoading(true);
    const verified = await fetchVerifiedTutors();
    setTutors(verified.map(mapVerifiedTutorToUi));
    setTutorsLoading(false);
  }, [session]);

  const refreshSessions = useCallback(async () => {
    if (!session?.user) {
      setSessions([]);
      setSessionsLoading(false);
      return;
    }
    setSessionsLoading(true);
    const rows = await fetchStudentBookings(session.user.id);
    setSessions(rows.map(mapBookingToSession));
    setSessionsLoading(false);
  }, [session?.user]);

  useEffect(() => {
    void refreshTutors();
    void refreshSessions();
  }, [refreshTutors, refreshSessions]);
  const [userReviews, setUserReviews] = useState<Review[]>(INITIAL_USER_REVIEWS);
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [preferences, setPreferences] = useState<Preferences>(INITIAL_PREFERENCES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [tutorRequests, setTutorRequests] = useState<TutorRequest[]>(INITIAL_TUTOR_REQUESTS);
  const [myTutorSlots, setMyTutorSlots] = useState<MyTutorSlot[]>(INITIAL_MY_TUTOR_SLOTS);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (message: string) => {
    const id = Date.now();
    setToast({ id, message });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 2800);
  };

  const updateStudent = (patch: Partial<StudentProfile>) => {
    setStudent((prev) => ({ ...prev, ...patch }));
    showToast('Profil mis à jour');
  };

  const toggleFollowTutor = (tutorId: string) => {
    setFollowedTutorIds((prev) => {
      const exists = prev.includes(tutorId);
      showToast(exists ? 'Tuteur retiré de vos favoris' : 'Tuteur ajouté à vos favoris');
      return exists ? prev.filter((id) => id !== tutorId) : [...prev, tutorId];
    });
  };

  const bookSession: AppContextValue['bookSession'] = ({ tutor, subject, slot, mode, note }) => {
    const newSession: Session = {
      id: `ses-${Date.now()}`,
      tutorId: tutor.id,
      tutorName: tutor.fullName,
      tutorYear: tutor.year,
      tutorAvatar: tutor.avatar,
      tutorInitials: tutor.initials,
      tutorAvatarBg: tutor.avatarBg,
      subject,
      dateLabel: slot.dayLabel,
      timeStart: slot.time,
      timeEnd: slot.endTime,
      durationLabel: `${slot.time} · 1 h`,
      mode,
      location: mode === 'visio' ? 'Lien visio' : tutor.campusRoom,
      status: 'pending',
      note: note?.trim() || undefined,
    };

    setSessions((prev) => [newSession, ...prev]);
    setNotifications((prev) => [
      {
        id: `not-${Date.now()}`,
        title: `Demande envoyée à ${tutor.fullName}`,
        body: `${subject} · ${slot.dayLabel} à ${slot.time}`,
        timeLabel: "À l'instant",
        read: false,
        type: 'reminder',
        targetRoute: '/seances',
      },
      ...prev,
    ]);
    showToast(`Créneau réservé avec ${tutor.firstName} !`);
    return newSession;
  };

  const cancelSession = async (sessionId: string): Promise<{ error: string | null }> => {
    const res = await cancelBookingRpc(sessionId);
    if (res.error) {
      showToast(res.error);
      return res;
    }
    showToast('Séance annulée et créneau libéré');
    await Promise.all([refreshSessions(), refreshTutors()]);
    return { error: null };
  };

  const addReviewForSession = (sessionId: string, rating: number, comment: string) => {
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return;

    const newReview: Review = {
      id: `urev-${Date.now()}`,
      tutorId: target.tutorId,
      tutorName: target.tutorName,
      authorName: `${student.firstName} ${student.lastName}`,
      authorYear: student.year,
      subject: target.subject,
      rating,
      comment: comment.trim() || 'Super séance, merci beaucoup !',
      dateLabel: "Aujourd'hui",
    };

    setUserReviews((prev) => [newReview, ...prev]);
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, hasReview: true } : s))
    );
    setTutors((prev) =>
      prev.map((t) =>
        t.id === target.tutorId
          ? {
              ...t,
              reviewsCount: t.reviewsCount + 1,
              reviews: [newReview, ...t.reviews],
            }
          : t
      )
    );
    showToast('Merci ! Votre avis a été publié');
  };

  const sendMessage = (tutorId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const msg: Message = {
      id: `msg-${Date.now()}`,
      tutorId,
      sender: 'student',
      text: trimmed,
      timestamp: "À l'instant",
    };
    setMessages((prev) => [...prev, msg]);
  };

  const togglePreference = (key: keyof Preferences) => {
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('Toutes les notifications sont lues');
  };

  const respondToTutorRequest = (id: string, decision: 'accepted' | 'declined') => {
    setTutorRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: decision } : r))
    );
    showToast(decision === 'accepted' ? 'Demande acceptée' : 'Demande refusée');
  };

  const addMyTutorSlot = (slot: Omit<MyTutorSlot, 'id'>) => {
    setMyTutorSlots((prev) => [{ ...slot, id: `mslot-${Date.now()}` }, ...prev]);
    showToast('Créneau ajouté à vos disponibilités');
  };

  const removeMyTutorSlot = (id: string) => {
    setMyTutorSlots((prev) => prev.filter((s) => s.id !== id));
    showToast('Créneau supprimé');
  };

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <AppContext.Provider
      value={{
        student,
        updateStudent,
        tutors,
        tutorsLoading,
        refreshTutors,
        followedTutorIds,
        toggleFollowTutor,
        sessions,
        sessionsLoading,
        refreshSessions,
        bookSession,
        cancelSession,
        addReviewForSession,
        userReviews,
        messages,
        sendMessage,
        preferences,
        togglePreference,
        notifications,
        unreadNotificationsCount,
        markNotificationRead,
        markAllNotificationsRead,
        tutorRequests,
        respondToTutorRequest,
        myTutorSlots,
        addMyTutorSlot,
        removeMyTutorSlot,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
