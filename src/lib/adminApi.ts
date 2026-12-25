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
