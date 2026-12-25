import { supabase } from './supabase';

export interface WeeklyPoint {
  weekLabel: string;
  count: number;
}

export interface SubjectDemandPoint {
  subjectId: string;
  subjectName: string;
  count: number;
}

export interface StatusBreakdownItem {
  key: 'completed' | 'planned' | 'pending' | 'cancelled';
  label: string;
  color: string;
  count: number;
  percent: number;
}

export interface OverviewPendingApplication {
  id: string;
  userId: string;
  fullName: string;
  initials: string;
  yearLabel: string;
  subjects: string[];
  createdAtLabel: string;
}

export interface AdminOverviewData {
  studentsCount: number;
  studentsThisMonth: number;
  verifiedTutorsCount: number;
  verifiedTutorsThisMonth: number;
  pendingApplicationsCount: number;
  pendingOver48hCount: number;
  upcomingSessionsCount: number;
  upcomingNext7DaysCount: number;
  weeklySessions: WeeklyPoint[];
  weeklyDeltaPercent: number | null;
  topSubjects: SubjectDemandPoint[];
  totalBookings: number;
  statusBreakdown: StatusBreakdownItem[];
  latestPendingApplications: OverviewPendingApplication[];
}

function getIsoWeekNumber(date: Date): number {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  return Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function getStartOfIsoWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay() || 7;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (day - 1));
  return d;
}

function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export async function fetchPendingApplicationsCount(): Promise<number> {
  const { count, error } = await supabase
    .from('tutor_applications')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending');

  if (error || count === null) return 0;
  return count;
}

export async function fetchAdminOverviewData(): Promise<AdminOverviewData> {
  const [profilesRes, tutorsRes, appsRes, bookingsRes, subjectsRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, prenom, nom, annee, role, tuteur_valide, created_at'),
    supabase
      .from('tutor_profiles')
      .select('id, is_active, created_at'),
    supabase
      .from('tutor_applications')
      .select('id, user_id, subject_ids, status, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('bookings')
      .select('id, subject_id, starts_at, ends_at, status, created_at'),
    supabase
      .from('subjects')
      .select('id, name'),
  ]);

  const profiles = (profilesRes.data ?? []) as {
    id: string;
    prenom: string;
    nom: string;
    annee: 1 | 2 | 3;
    role: string;
    tuteur_valide: boolean;
    created_at: string;
  }[];
  const tutorProfiles = (tutorsRes.data ?? []) as {
    id: string;
    is_active: boolean;
    created_at: string;
  }[];
  const applications = (appsRes.data ?? []) as {
    id: string;
    user_id: string;
    subject_ids: string[];
    status: 'pending' | 'approved' | 'rejected';
    created_at: string;
  }[];
  const bookings = (bookingsRes.data ?? []) as {
    id: string;
    subject_id: string;
    starts_at: string;
    ends_at: string;
    status: 'pending' | 'confirmed' | 'rejected' | 'cancelled';
    created_at: string;
  }[];
  const subjects = (subjectsRes.data ?? []) as { id: string; name: string }[];

  const now = new Date();
  const nowMs = now.getTime();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const in7DaysMs = nowMs + 7 * 86400000;
  const minus48hMs = nowMs - 48 * 3600000;

  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  // KPIs
  const studentsCount = profiles.length;
  const studentsThisMonth = profiles.filter(
    (p) => new Date(p.created_at).getTime() >= startOfMonth
  ).length;

  const activeTutors = tutorProfiles.filter((t) => t.is_active);
  const verifiedTutorsCount = activeTutors.length;
  const verifiedTutorsThisMonth = activeTutors.filter(
    (t) => new Date(t.created_at).getTime() >= startOfMonth
  ).length;

  const pendingApps = applications.filter((a) => a.status === 'pending');
  const pendingApplicationsCount = pendingApps.length;
  const pendingOver48hCount = pendingApps.filter(
    (a) => new Date(a.created_at).getTime() <= minus48hMs
  ).length;

  const upcomingBookings = bookings.filter(
    (b) =>
      (b.status === 'confirmed' || b.status === 'pending') &&
      new Date(b.starts_at).getTime() > nowMs
  );
  const upcomingSessionsCount = upcomingBookings.length;
  const upcomingNext7DaysCount = upcomingBookings.filter(
    (b) => new Date(b.starts_at).getTime() <= in7DaysMs
  ).length;

  // Weekly sessions (last 8 ISO weeks)
  const currentWeekStart = getStartOfIsoWeek(now);
  const weekBuckets: { startMs: number; endMs: number; label: string; count: number }[] = [];
  for (let i = 7; i >= 0; i--) {
    const start = new Date(currentWeekStart);
    start.setDate(start.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    weekBuckets.push({
      startMs: start.getTime(),
      endMs: end.getTime(),
      label: `S${getIsoWeekNumber(start)}`,
      count: 0,
    });
  }

  for (const b of bookings) {
    if (b.status === 'cancelled' || b.status === 'rejected') continue;
    const t = new Date(b.starts_at).getTime();
    for (const bucket of weekBuckets) {
      if (t >= bucket.startMs && t < bucket.endMs) {
        bucket.count += 1;
        break;
      }
    }
  }

  const weeklySessions: WeeklyPoint[] = weekBuckets.map((w) => ({
    weekLabel: w.label,
    count: w.count,
  }));

  const firstWeekCount = weeklySessions[0]?.count ?? 0;
  const lastWeekCount = weeklySessions[weeklySessions.length - 1]?.count ?? 0;
  const weeklyDeltaPercent =
    firstWeekCount > 0
      ? Math.round(((lastWeekCount - firstWeekCount) / firstWeekCount) * 100)
      : null;

  // Top subjects by bookings
  const subjectCounts = new Map<string, number>();
  for (const b of bookings) {
    subjectCounts.set(b.subject_id, (subjectCounts.get(b.subject_id) ?? 0) + 1);
  }
  const topSubjects: SubjectDemandPoint[] = Array.from(subjectCounts.entries())
    .map(([subjectId, count]) => ({
      subjectId,
      subjectName: subjectMap.get(subjectId) ?? 'Matière',
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Status breakdown
  let completedCount = 0;
  let plannedCount = 0;
  let pendingCount = 0;
  let cancelledCount = 0;

  for (const b of bookings) {
    const ended = new Date(b.ends_at).getTime() <= nowMs;
    if (b.status === 'confirmed' && ended) {
      completedCount += 1;
    } else if (b.status === 'confirmed' && !ended) {
      plannedCount += 1;
    } else if (b.status === 'pending' && !ended) {
      pendingCount += 1;
    } else {
      cancelledCount += 1;
    }
  }

  const totalBookings = bookings.length;
  const pct = (n: number) => (totalBookings > 0 ? Math.round((n / totalBookings) * 100) : 0);

  const statusBreakdown: StatusBreakdownItem[] = [
    {
      key: 'completed',
      label: 'Terminées',
      color: '#10B981',
      count: completedCount,
      percent: pct(completedCount),
    },
    {
      key: 'planned',
      label: 'Planifiées',
      color: '#2563EB',
      count: plannedCount,
      percent: pct(plannedCount),
    },
    {
      key: 'pending',
      label: 'En attente de confirmation',
      color: '#F97316',
      count: pendingCount,
      percent: pct(pendingCount),
    },
    {
      key: 'cancelled',
      label: 'Annulées / refusées',
      color: '#9CA3AF',
      count: cancelledCount,
      percent: pct(cancelledCount),
    },
  ];

  // Latest pending applications
  const latestPendingApplications: OverviewPendingApplication[] = pendingApps
    .slice(0, 5)
    .map((app) => {
      const p = profileMap.get(app.user_id);
      const prenom = p?.prenom ?? 'Étudiant';
      const nom = p?.nom ?? '';
      return {
        id: app.id,
        userId: app.user_id,
        fullName: `${prenom} ${nom}`.trim(),
        initials: `${prenom[0] ?? ''}${nom[0] ?? ''}`.toUpperCase() || '?',
        yearLabel: p ? (p.annee === 1 ? '1re année' : `${p.annee}e année`) : '—',
        subjects: app.subject_ids.map((id) => subjectMap.get(id) ?? 'Matière'),
        createdAtLabel: formatShortDate(app.created_at),
      };
    });

  return {
    studentsCount,
    studentsThisMonth,
    verifiedTutorsCount,
    verifiedTutorsThisMonth,
    pendingApplicationsCount,
    pendingOver48hCount,
    upcomingSessionsCount,
    upcomingNext7DaysCount,
    weeklySessions,
    weeklyDeltaPercent,
    topSubjects,
    totalBookings,
    statusBreakdown,
    latestPendingApplications,
  };
}

// ============================================================================
// Étape 2 : Demandes, Étudiants & Invitations Admin
// ============================================================================

export interface AdminApplicationDetail {
  id: string;
  userId: string;
  bio: string;
  campusRoom: string;
  subjectIds: string[];
  subjectNames: string[];
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason: string | null;
  createdAt: string;
  createdAtLabel: string;
  candidate: {
    id: string;
    prenom: string;
    nom: string;
    fullName: string;
    initials: string;
    email: string;
    annee: 1 | 2 | 3;
    yearLabel: string;
  };
}

export interface AdminStudentRow {
  id: string;
  prenom: string;
  nom: string;
  fullName: string;
  initials: string;
  email: string;
  annee: 1 | 2 | 3;
  yearLabel: string;
  role: 'etudiant' | 'tuteur' | 'admin';
  tuteurValide: boolean;
  sessionsCount: number;
  createdAt: string;
}

export interface AdminInviteRow {
  id: string;
  email: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export async function checkEmailConfirmationRequired(): Promise<{
  confirmEmailEnabled: boolean;
  checked: boolean;
}> {
  try {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
    });
    if (!res.ok) return { confirmEmailEnabled: false, checked: false };
    const data = (await res.json()) as { mailer_autoconfirm?: boolean };
    // Fail-closed: only true when mailer_autoconfirm is explicitly false
    return {
      confirmEmailEnabled: data.mailer_autoconfirm === false,
      checked: true,
    };
  } catch {
    return { confirmEmailEnabled: false, checked: false };
  }
}

export async function fetchAdminApplicationsDetailed(): Promise<AdminApplicationDetail[]> {
  const [appsRes, profilesRes, subjectsRes] = await Promise.all([
    supabase
      .from('tutor_applications')
      .select('id, user_id, bio, campus_room, subject_ids, status, rejection_reason, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, prenom, nom, email, annee'),
    supabase.from('subjects').select('id, name'),
  ]);

  if (appsRes.error || !appsRes.data) return [];

  const profileMap = new Map(
    ((profilesRes.data ?? []) as {
      id: string;
      prenom: string;
      nom: string;
      email: string;
      annee: 1 | 2 | 3;
    }[]).map((p) => [p.id, p])
  );
  const subjectMap = new Map(
    ((subjectsRes.data ?? []) as { id: string; name: string }[]).map((s) => [s.id, s.name])
  );

  return (
    appsRes.data as {
      id: string;
      user_id: string;
      bio: string;
      campus_room: string;
      subject_ids: string[];
      status: 'pending' | 'approved' | 'rejected';
      rejection_reason: string | null;
      created_at: string;
    }[]
  ).map((app) => {
    const p = profileMap.get(app.user_id);
    const prenom = p?.prenom ?? 'Étudiant';
    const nom = p?.nom ?? '';
    const annee = p?.annee ?? 1;
    return {
      id: app.id,
      userId: app.user_id,
      bio: app.bio,
      campusRoom: app.campus_room,
      subjectIds: app.subject_ids,
      subjectNames: app.subject_ids.map((id) => subjectMap.get(id) ?? 'Matière'),
      status: app.status,
      rejectionReason: app.rejection_reason,
      createdAt: app.created_at,
      createdAtLabel: formatShortDate(app.created_at),
      candidate: {
        id: app.user_id,
        prenom,
        nom,
        fullName: `${prenom} ${nom}`.trim(),
        initials: `${prenom[0] ?? ''}${nom[0] ?? ''}`.toUpperCase() || '?',
        email: p?.email ?? '',
        annee,
        yearLabel: annee === 1 ? '1re année' : `${annee}e année`,
      },
    };
  });
}

export async function fetchAdminStudentsDetailed(): Promise<AdminStudentRow[]> {
  const [profilesRes, bookingsRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, prenom, nom, email, annee, role, tuteur_valide, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('bookings').select('id, student_id'),
  ]);

  if (profilesRes.error || !profilesRes.data) return [];

  const sessionCountByStudent = new Map<string, number>();
  for (const b of (bookingsRes.data ?? []) as { id: string; student_id: string }[]) {
    sessionCountByStudent.set(b.student_id, (sessionCountByStudent.get(b.student_id) ?? 0) + 1);
  }

  return (
    profilesRes.data as {
      id: string;
      prenom: string;
      nom: string;
      email: string;
      annee: 1 | 2 | 3;
      role: 'etudiant' | 'tuteur' | 'admin';
      tuteur_valide: boolean;
      created_at: string;
    }[]
  ).map((p) => ({
    id: p.id,
    prenom: p.prenom,
    nom: p.nom,
    fullName: `${p.prenom} ${p.nom}`.trim(),
    initials: `${p.prenom[0] ?? ''}${p.nom[0] ?? ''}`.toUpperCase() || '?',
    email: p.email,
    annee: p.annee,
    yearLabel: p.annee === 1 ? '1re année' : `${p.annee}e année`,
    role: p.role,
    tuteurValide: p.tuteur_valide,
    sessionsCount: sessionCountByStudent.get(p.id) ?? 0,
    createdAt: p.created_at,
  }));
}

export async function fetchAdminInvites(): Promise<AdminInviteRow[]> {
  const { data, error } = await supabase
    .from('admin_invites')
    .select('id, email, expires_at, used_at, created_at')
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as AdminInviteRow[];
}

export async function createAdminInvite(
  email: string,
  daysValid = 7
): Promise<{ error: string | null }> {
  const { confirmEmailEnabled } = await checkEmailConfirmationRequired();
  if (!confirmEmailEnabled) {
    return {
      error:
        'Impossible de créer une invitation : active d’abord « Confirm email » dans Supabase (Authentication → Providers → Email).',
    };
  }

  const { error } = await supabase.rpc('admin_create_invite', {
    p_email: email.trim().toLowerCase(),
    p_days_valid: daysValid,
  });

  return { error: error ? error.message : null };
}

export async function revokeAdminInvite(inviteId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('admin_revoke_invite', {
    p_invite_id: inviteId,
  });
  return { error: error ? error.message : null };
}

export async function adminSetUserRole(
  targetUserId: string,
  makeAdmin: boolean
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('admin_set_user_role', {
    target_user_id: targetUserId,
    make_admin: makeAdmin,
  });
  return { error: error ? error.message : null };
}

// ============================================================================
// Étape 3 : Tuteurs & Séances
// ============================================================================

export interface AdminTutorRow {
  id: string;
  fullName: string;
  initials: string;
  email: string;
  annee: 2 | 3;
  yearLabel: string;
  subjects: string[];
  ratingAvg: number;
  reviewsCount: number;
  sessionsCount: number;
  pendingFutureCount: number;
  confirmedFutureCount: number;
  isActive: boolean;
}

export type AdminSessionDisplayStatus =
  | 'completed'
  | 'planned'
  | 'pending'
  | 'cancelled'
  | 'rejected';

export interface AdminSessionRow {
  id: string;
  startsAt: string;
  endsAt: string;
  monthShort: string;
  weekdayShort: string;
  timeLabel: string;
  shortDateLabel: string;
  subjectName: string;
  studentName: string;
  studentYearLabel: string;
  tutorName: string;
  mode: 'campus' | 'visio';
  location: string;
  durationLabel: string;
  displayStatus: AdminSessionDisplayStatus;
}

export async function fetchAdminTutorsDetailed(): Promise<{
  tutors: AdminTutorRow[];
  allSubjectNames: string[];
}> {
  const [tutorsRes, profilesRes, linksRes, subjectsRes, bookingsRes] = await Promise.all([
    supabase
      .from('tutor_profiles')
      .select('id, prenom, nom_initiale, annee, is_active, rating_avg, reviews_count')
      .order('is_active', { ascending: false })
      .order('prenom'),
    supabase.from('profiles').select('id, prenom, nom, email, annee'),
    supabase.from('tutor_subjects').select('tutor_id, subject_id'),
    supabase.from('subjects').select('id, name').order('name'),
    supabase.from('bookings').select('id, tutor_id, starts_at, status'),
  ]);

  const subjectMap = new Map(
    ((subjectsRes.data ?? []) as { id: string; name: string }[]).map((s) => [s.id, s.name])
  );
  const allSubjectNames = Array.from(subjectMap.values());

  if (tutorsRes.error || !tutorsRes.data) {
    return { tutors: [], allSubjectNames };
  }

  const profileMap = new Map(
    ((profilesRes.data ?? []) as {
      id: string;
      prenom: string;
      nom: string;
      email: string;
      annee: 1 | 2 | 3;
    }[]).map((p) => [p.id, p])
  );

  const subjectsByTutor = new Map<string, string[]>();
  for (const link of (linksRes.data ?? []) as { tutor_id: string; subject_id: string }[]) {
    const name = subjectMap.get(link.subject_id);
    if (!name) continue;
    const list = subjectsByTutor.get(link.tutor_id) ?? [];
    list.push(name);
    subjectsByTutor.set(link.tutor_id, list);
  }

  const nowMs = Date.now();
  const totalByTutor = new Map<string, number>();
  const pendingFutureByTutor = new Map<string, number>();
  const confirmedFutureByTutor = new Map<string, number>();

  for (const b of (bookingsRes.data ?? []) as {
    id: string;
    tutor_id: string;
    starts_at: string;
    status: string;
  }[]) {
    totalByTutor.set(b.tutor_id, (totalByTutor.get(b.tutor_id) ?? 0) + 1);
    if (new Date(b.starts_at).getTime() > nowMs) {
      if (b.status === 'pending') {
        pendingFutureByTutor.set(b.tutor_id, (pendingFutureByTutor.get(b.tutor_id) ?? 0) + 1);
      } else if (b.status === 'confirmed') {
        confirmedFutureByTutor.set(
          b.tutor_id,
          (confirmedFutureByTutor.get(b.tutor_id) ?? 0) + 1
        );
      }
    }
  }

  const tutors: AdminTutorRow[] = (
    tutorsRes.data as {
      id: string;
      prenom: string;
      nom_initiale: string;
      annee: 2 | 3;
      is_active: boolean;
      rating_avg: number;
      reviews_count: number;
    }[]
  ).map((t) => {
    const p = profileMap.get(t.id);
    const fullName = p ? `${p.prenom} ${p.nom}`.trim() : `${t.prenom} ${t.nom_initiale}`.trim();
    const initials = p
      ? `${p.prenom[0] ?? ''}${p.nom[0] ?? ''}`.toUpperCase() || '?'
      : `${t.prenom[0] ?? ''}${t.nom_initiale[0] ?? ''}`.toUpperCase() || '?';
    return {
      id: t.id,
      fullName,
      initials,
      email: p?.email ?? '',
      annee: t.annee,
      yearLabel: t.annee === 3 ? '3e année' : '2e année',
      subjects: subjectsByTutor.get(t.id) ?? [],
      ratingAvg: Number(t.rating_avg ?? 0),
      reviewsCount: Number(t.reviews_count ?? 0),
      sessionsCount: totalByTutor.get(t.id) ?? 0,
      pendingFutureCount: pendingFutureByTutor.get(t.id) ?? 0,
      confirmedFutureCount: confirmedFutureByTutor.get(t.id) ?? 0,
      isActive: t.is_active,
    };
  });

  return { tutors, allSubjectNames };
}

export async function adminSetTutorActive(
  tutorId: string,
  active: boolean,
  cancelConfirmed = false
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('admin_set_tutor_active', {
    p_tutor_id: tutorId,
    p_active: active,
    p_cancel_confirmed: cancelConfirmed,
  });
  return { error: error ? error.message : null };
}

export async function fetchAdminSessionsDetailed(): Promise<AdminSessionRow[]> {
  const [bookingsRes, profilesRes, subjectsRes] = await Promise.all([
    supabase
      .from('bookings')
      .select(
        'id, student_id, tutor_id, subject_id, starts_at, ends_at, mode, location, student_prenom, student_nom_initiale, student_annee, status'
      )
      .order('starts_at', { ascending: false }),
    supabase.from('profiles').select('id, prenom, nom, annee'),
    supabase.from('subjects').select('id, name'),
  ]);

  if (bookingsRes.error || !bookingsRes.data) return [];

  const profileMap = new Map(
    ((profilesRes.data ?? []) as {
      id: string;
      prenom: string;
      nom: string;
      annee: 1 | 2 | 3;
    }[]).map((p) => [p.id, p])
  );
  const subjectMap = new Map(
    ((subjectsRes.data ?? []) as { id: string; name: string }[]).map((s) => [s.id, s.name])
  );

  const nowMs = Date.now();

  return (
    bookingsRes.data as {
      id: string;
      student_id: string;
      tutor_id: string;
      subject_id: string;
      starts_at: string;
      ends_at: string;
      mode: 'campus' | 'visio';
      location: string;
      student_prenom: string;
      student_nom_initiale: string;
      student_annee: 1 | 2 | 3;
      status: 'pending' | 'confirmed' | 'rejected' | 'cancelled';
    }[]
  ).map((b) => {
    const start = new Date(b.starts_at);
    const end = new Date(b.ends_at);
    const mins = Math.max(15, Math.round((end.getTime() - start.getTime()) / 60000));
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    const durationLabel =
      hours > 0 && remMins > 0
        ? `${hours} h ${String(remMins).padStart(2, '0')}`
        : hours > 0
        ? `${hours} h`
        : `${remMins} min`;

    const ended = end.getTime() <= nowMs;
    let displayStatus: AdminSessionDisplayStatus;
    if (b.status === 'confirmed' && ended) displayStatus = 'completed';
    else if (b.status === 'confirmed') displayStatus = 'planned';
    else if (b.status === 'pending') displayStatus = 'pending';
    else if (b.status === 'rejected') displayStatus = 'rejected';
    else displayStatus = 'cancelled';

    const studentProfile = profileMap.get(b.student_id);
    const tutorProfile = profileMap.get(b.tutor_id);

    const monthShort = new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(start);
    const weekdayRaw = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(start);
    const weekdayShort = weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1);
    const shortDateRaw = new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(start);
    const shortDateLabel = shortDateRaw.charAt(0).toUpperCase() + shortDateRaw.slice(1);
    const timeLabel = `${String(start.getHours()).padStart(2, '0')}:${String(
      start.getMinutes()
    ).padStart(2, '0')}`;

    const studentYear = studentProfile?.annee ?? b.student_annee;

    return {
      id: b.id,
      startsAt: b.starts_at,
      endsAt: b.ends_at,
      monthShort,
      weekdayShort,
      timeLabel,
      shortDateLabel,
      subjectName: subjectMap.get(b.subject_id) ?? 'Matière',
      studentName: studentProfile
        ? `${studentProfile.prenom} ${studentProfile.nom}`.trim()
        : `${b.student_prenom} ${b.student_nom_initiale}`.trim(),
      studentYearLabel: studentYear === 1 ? '1re année' : `${studentYear}e année`,
      tutorName: tutorProfile
        ? `${tutorProfile.prenom} ${tutorProfile.nom}`.trim()
        : 'Tuteur',
      mode: b.mode,
      location: b.location || (b.mode === 'visio' ? 'Visio' : 'Campus'),
      durationLabel,
      displayStatus,
    };
  });
}

// ============================================================================
// Étape 4 : Avis & Matières
// ============================================================================

export interface AdminReviewRow {
  id: string;
  studentName: string;
  studentInitials: string;
  studentYearLabel: string;
  tutorName: string;
  subjectName: string;
  rating: number;
  comment: string;
  dateLabel: string;
}

export interface AdminSubjectRow {
  id: string;
  category: 'general' | 'tronc_commun' | 'slam' | 'sisr' | 'annee3';
  name: string;
  minTutorYear: 2 | 3;
  isActive: boolean;
  tutorsCount: number;
  sessionsCount: number;
}

export async function fetchAdminReviewsDetailed(): Promise<AdminReviewRow[]> {
  const [reviewsRes, profilesRes] = await Promise.all([
    supabase
      .from('reviews')
      .select(
        'id, student_id, tutor_id, subject_name, author_prenom, author_annee, rating, comment, created_at'
      )
      .order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, prenom, nom, annee'),
  ]);

  if (reviewsRes.error || !reviewsRes.data) return [];

  const profileMap = new Map(
    ((profilesRes.data ?? []) as {
      id: string;
      prenom: string;
      nom: string;
      annee: 1 | 2 | 3;
    }[]).map((p) => [p.id, p])
  );

  return (
    reviewsRes.data as {
      id: string;
      student_id: string;
      tutor_id: string;
      subject_name: string;
      author_prenom: string;
      author_annee: 1 | 2 | 3;
      rating: number;
      comment: string;
      created_at: string;
    }[]
  ).map((r) => {
    const sp = profileMap.get(r.student_id);
    const tp = profileMap.get(r.tutor_id);
    const studentName = sp ? `${sp.prenom} ${sp.nom}`.trim() : r.author_prenom || 'Étudiant';
    const studentInitials = sp
      ? `${sp.prenom[0] ?? ''}${sp.nom[0] ?? ''}`.toUpperCase() || '?'
      : (r.author_prenom[0] ?? 'E').toUpperCase();
    const year = sp?.annee ?? r.author_annee;
    return {
      id: r.id,
      studentName,
      studentInitials,
      studentYearLabel: year === 1 ? '1re année' : `${year}e année`,
      tutorName: tp ? `${tp.prenom} ${tp.nom}`.trim() : 'Tuteur',
      subjectName: r.subject_name || 'Séance',
      rating: r.rating,
      comment: r.comment,
      dateLabel: formatShortDate(r.created_at),
    };
  });
}

export async function fetchAdminSubjectsDetailed(): Promise<AdminSubjectRow[]> {
  const [subjectsRes, linksRes, bookingsRes] = await Promise.all([
    supabase
      .from('subjects')
      .select('id, category, name, min_tutor_year, is_active')
      .order('category')
      .order('name'),
    supabase.from('tutor_subjects').select('tutor_id, subject_id'),
    supabase.from('bookings').select('id, subject_id'),
  ]);

  if (subjectsRes.error || !subjectsRes.data) return [];

  const tutorsBySubject = new Map<string, Set<string>>();
  for (const link of (linksRes.data ?? []) as { tutor_id: string; subject_id: string }[]) {
    const set = tutorsBySubject.get(link.subject_id) ?? new Set();
    set.add(link.tutor_id);
    tutorsBySubject.set(link.subject_id, set);
  }

  const sessionsBySubject = new Map<string, number>();
  for (const b of (bookingsRes.data ?? []) as { id: string; subject_id: string }[]) {
    sessionsBySubject.set(b.subject_id, (sessionsBySubject.get(b.subject_id) ?? 0) + 1);
  }

  return (
    subjectsRes.data as {
      id: string;
      category: 'general' | 'tronc_commun' | 'slam' | 'sisr' | 'annee3';
      name: string;
      min_tutor_year: 2 | 3;
      is_active: boolean;
    }[]
  ).map((s) => ({
    id: s.id,
    category: s.category,
    name: s.name,
    minTutorYear: s.min_tutor_year,
    isActive: s.is_active,
    tutorsCount: tutorsBySubject.get(s.id)?.size ?? 0,
    sessionsCount: sessionsBySubject.get(s.id) ?? 0,
  }));
}

export async function adminCreateSubject(
  category: 'general' | 'tronc_commun' | 'slam' | 'sisr' | 'annee3',
  name: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('admin_create_subject', {
    p_category: category,
    p_name: name.trim(),
  });
  if (error) {
    if (error.message.includes('subjects_name_key')) {
      return { error: 'Une matière avec ce nom existe déjà.' };
    }
    return { error: error.message };
  }
  return { error: null };
}

export async function adminRenameSubject(
  subjectId: string,
  newName: string
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('admin_rename_subject', {
    p_subject_id: subjectId,
    p_new_name: newName.trim(),
  });
  if (error) {
    if (error.message.includes('subjects_name_key')) {
      return { error: 'Une matière avec ce nom existe déjà.' };
    }
    return { error: error.message };
  }
  return { error: null };
}

export async function adminSetSubjectActive(
  subjectId: string,
  active: boolean
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('admin_set_subject_active', {
    p_subject_id: subjectId,
    p_active: active,
  });
  return { error: error ? error.message : null };
}



