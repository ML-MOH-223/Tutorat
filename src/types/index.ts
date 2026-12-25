export type SubjectCategoryId =
  | 'general'
  | 'tronc_commun'
  | 'slam'
  | 'sisr'
  | 'annee3';

export interface SubjectCategory {
  id: SubjectCategoryId;
  name: string;
  shortName: string;
  subtopics: string[];
}

export type SessionMode = 'campus' | 'visio';
export type SessionStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled' | 'rejected';

export interface TimeSlot {
  id: string;
  subjectName?: string;
  dayLabel: string; // e.g., "Jeudi 8 janvier"
  shortDay: string; // e.g., "Jeu. 8 janv."
  time: string;     // e.g., "14h00"
  endTime: string;  // e.g., "15h00"
  mode: SessionMode;
  location: string; // e.g., "Bâtiment B · Salle 204" or "Lien visio"
}

export interface Review {
  id: string;
  tutorId: string;
  tutorName: string;
  authorName: string;
  authorYear: string;
  subject: string;
  rating: number;
  comment: string;
  dateLabel: string;
}

export interface Tutor {
  id: string;
  firstName: string;
  lastNameInitial: string;
  fullName: string;
  year: '2e année' | '3e année';
  program: string;
  avatar: string;
  initials: string;
  avatarBg: string;
  categoryId: SubjectCategoryId;
  categoryIds?: SubjectCategoryId[];
  subjects: string[];
  rating: number;
  reviewsCount: number;
  nextSlotLabel: string;
  bio: string;
  sessionsCompleted: number;
  responseTime: string;
  modes: SessionMode[];
  campusRoom: string;
  availableSlots: TimeSlot[];
  reviews: Review[];
}

export interface Session {
  id: string;
  tutorId: string;
  tutorName: string;
  tutorYear: '2e année' | '3e année';
  tutorAvatar: string;
  tutorInitials: string;
  tutorAvatarBg: string;
  subject: string;
  dateLabel: string;
  timeStart: string;
  timeEnd: string;
  durationLabel: string;
  countdownBadge?: string;
  mode: SessionMode;
  location: string;
  status: SessionStatus;
  startsAtIso?: string;
  note?: string;
  hasReview?: boolean;
}

export interface Message {
  id: string;
  tutorId: string;
  sender: 'student' | 'tutor';
  text: string;
  timestamp: string;
}

export interface StudentProfile {
  firstName: string;
  lastName: string;
  year: string;
  degree: string;
  university: string;
  email: string;
  verified: boolean;
  memberSince: string;
  avatar: string;
  initials: string;
}

export interface Preferences {
  notifications: boolean;
  reminderOneHour: boolean;
  tutorEmailMessages: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
  type: 'confirmed' | 'reminder' | 'message';
  targetRoute: string;
}

export interface TutorRequest {
  id: string;
  studentName: string;
  studentYear: string;
  studentInitials: string;
  subject: string;
  dateLabel: string;
  timeRange: string;
  mode: SessionMode;
  location: string;
  note: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface MyTutorSlot {
  id: string;
  dayLabel: string;
  timeRange: string;
  subject: string;
  mode: SessionMode;
  location: string;
}
