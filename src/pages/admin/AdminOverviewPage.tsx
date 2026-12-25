import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Clock, UserCheck, Users } from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import {
  fetchAdminOverviewData,
  type AdminOverviewData,
  type WeeklyPoint,
} from '../../lib/adminApi';

export const AdminOverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminOverviewData().then((res) => {
      if (active) {
        setData(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const todayFormatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  const subtitle = todayFormatted.charAt(0).toUpperCase() + todayFormatted.slice(1);

  const maxSubjectCount = Math.max(
    1,
    ...(data?.topSubjects.map((s) => s.count) ?? [1])
  );

  return (
    <AdminShell title="Vue d'ensemble" subtitle={subtitle}>
      {loading || !data ? (
        <div className="bg-white rounded-2xl border border-[#ECEAE4] p-12 text-center text-[14px] text-[#6B7280]">
          Chargement des statistiques PromoTutor...
        </div>
      ) : (
        <div className="space-y-6">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <KpiCard
              label="Étudiants inscrits"
              value={data.studentsCount}
              sublabel={`+${data.studentsThisMonth} ce mois`}
              icon={<Users className="w-5 h-5 text-white" />}
              iconBg="bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] shadow-[0_8px_18px_rgba(37,99,235,0.28)]"
            />
            <KpiCard
              label="Tuteurs validés"
              value={data.verifiedTutorsCount}
              sublabel={`+${data.verifiedTutorsThisMonth} ce mois`}
              icon={<UserCheck className="w-5 h-5 text-white" />}
              iconBg="bg-gradient-to-br from-[#10B981] to-[#0D9488] shadow-[0_8px_18px_rgba(13,148,136,0.28)]"
            />
            <KpiCard
              label="Demandes en attente"
              value={data.pendingApplicationsCount}
              sublabel={`${data.pendingOver48hCount} depuis +48 h`}
              icon={<Clock className="w-5 h-5 text-white" />}
              iconBg="bg-gradient-to-br from-[#FB923C] to-[#EA580C] shadow-[0_8px_18px_rgba(249,115,22,0.28)]"
            />
            <KpiCard
              label="Séances à venir"
              value={data.upcomingSessionsCount}
              sublabel={`${data.upcomingNext7DaysCount} sur les 7 prochains jours`}
              icon={<CalendarDays className="w-5 h-5 text-white" />}
              iconBg="bg-gradient-to-br from-[#6366F1] to-[#2563EB] shadow-[0_8px_18px_rgba(79,70,229,0.28)]"
            />
          </div>

          {/* Row 2: Weekly chart + Top subjects */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Séances par semaine */}
            <section className="bg-white rounded-[26px] border border-[#ECEAE4] p-6 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-[16px] font-extrabold text-[#111827]">
                    Séances par semaine
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">8 dernières semaines</p>
                </div>
                {data.weeklyDeltaPercent !== null && (
                  <span
                    className={`px-2.5 py-1 rounded-full text-[12px] font-bold ${
                      data.weeklyDeltaPercent >= 0
                        ? 'bg-[#E6F7F5] text-[#0D9488]'
                        : 'bg-[#FFF7ED] text-[#C2410C]'
                    }`}
                  >
                    {data.weeklyDeltaPercent >= 0 ? '+' : ''}
                    {data.weeklyDeltaPercent} % vs {data.weeklySessions[0]?.weekLabel}
                  </span>
                )}
              </div>

              <WeeklyAreaChart
                points={data.weeklySessions}
                hoveredIdx={hoveredWeekIdx}
                onHover={setHoveredWeekIdx}
              />
            </section>

            {/* Matières les plus demandées */}
            <section className="bg-white rounded-[26px] border border-[#ECEAE4] p-6 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <div className="mb-5">
                <h2 className="text-[16px] font-extrabold text-[#111827]">
                  Matières les plus demandées
                </h2>
                <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                  Nombre de séances réservées
                </p>
              </div>

              {data.topSubjects.length === 0 ? (
                <div className="h-[220px] flex items-center justify-center text-[13.5px] text-[#6B7280] text-center">
                  Aucune séance réservée pour le moment.
                </div>
              ) : (
                <div className="space-y-4">
                  {data.topSubjects.map((item) => {
                    const widthPct = Math.max(8, Math.round((item.count / maxSubjectCount) * 100));
                    return (
                      <div key={item.subjectId} className="grid grid-cols-[150px_1fr_36px] items-center gap-3">
                        <span className="text-[13px] font-medium text-[#3F3F46] text-right truncate">
                          {item.subjectName}
                        </span>
                        <div className="h-5 bg-[#F7F6F2] rounded-lg overflow-hidden">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-full bg-[#F97316] rounded-lg transition-all"
                          />
                        </div>
                        <span className="text-[13px] font-bold text-[#111827] text-right">
                          {item.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Row 3: Status breakdown + Latest pending applications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Séances par statut */}
            <section className="lg:col-span-5 bg-white rounded-[26px] border border-[#ECEAE4] p-6 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <h2 className="text-[16px] font-extrabold text-[#111827]">Séances par statut</h2>
              <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                {data.totalBookings} séance{data.totalBookings > 1 ? 's' : ''} au total
              </p>

              {/* Segmented bar */}
              <div className="mt-5 h-3 w-full rounded-full bg-[#F1EFEA] overflow-hidden flex gap-0.5">
                {data.totalBookings > 0 &&
                  data.statusBreakdown.map(
                    (s) =>
                      s.count > 0 && (
                        <div
                          key={s.key}
                          style={{ width: `${s.percent}%`, backgroundColor: s.color }}
                          className="h-full first:rounded-l-full last:rounded-r-full"
                          title={`${s.label} : ${s.count}`}
                        />
                      )
                  )}
              </div>

              <div className="mt-5 space-y-3.5">
                {data.statusBreakdown.map((item) => (
                  <div key={item.key} className="flex items-center justify-between text-[13.5px]">
                    <span className="flex items-center gap-2.5 text-[#3F3F46] font-medium">
                      <span
                        style={{ backgroundColor: item.color }}
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                      />
                      {item.label}
                    </span>
                    <span className="flex items-center gap-4">
                      <strong className="text-[#111827]">{item.count}</strong>
                      <span className="text-[#6B7280] w-10 text-right">{item.percent} %</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Dernières demandes de tuteurs */}
            <section className="lg:col-span-7 bg-white rounded-[26px] border border-[#ECEAE4] p-6 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-[16px] font-extrabold text-[#111827]">
                    Dernières demandes de tuteurs
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">Candidatures à valider</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/admin/demandes')}
                  className="text-[13.5px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                >
                  Tout voir
                </button>
              </div>

              {data.latestPendingApplications.length === 0 ? (
                <div className="py-10 text-center text-[13.5px] text-[#6B7280]">
                  Aucune demande de tuteur en attente pour le moment.
                </div>
              ) : (
                <>
                  {/* Mobile cards (no horizontal scroll) */}
                  <div className="md:hidden divide-y divide-[#F1EFEA]">
                    {data.latestPendingApplications.map((app) => (
                      <div key={app.id} className="py-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-extrabold flex items-center justify-center shrink-0">
                            {app.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#111827] text-[14px] truncate">
                              {app.fullName}
                            </p>
                            <p className="text-[12px] text-[#6B7280] truncate">
                              {app.yearLabel} · {app.subjects[0] ?? 'Matière'}
                              {app.subjects.length > 1 ? ` +${app.subjects.length - 1}` : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/demandes?id=${app.id}`)}
                          className="px-3.5 py-1.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[12px] font-bold shrink-0 cursor-pointer"
                        >
                          Examiner
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#F1EFEA] text-[11.5px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                          <th className="pb-2.5 pr-3">Étudiant</th>
                          <th className="pb-2.5 px-3">Année</th>
                          <th className="pb-2.5 px-3">Matières proposées</th>
                          <th className="pb-2.5 px-3">Date</th>
                          <th className="pb-2.5 pl-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EFEA] text-[13.5px]">
                        {data.latestPendingApplications.map((app) => (
                          <tr key={app.id}>
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-2.5">
                                <span className="w-8 h-8 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-extrabold flex items-center justify-center shrink-0">
                                  {app.initials}
                                </span>
                                <span className="font-bold text-[#111827] whitespace-nowrap">
                                  {app.fullName}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-[#52525B] whitespace-nowrap">
                              {app.yearLabel}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-1.5 flex-nowrap">
                                {app.subjects[0] && (
                                  <span
                                    title={app.subjects.join(', ')}
                                    className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[12px] font-semibold truncate max-w-[155px]"
                                  >
                                    {app.subjects[0]}
                                  </span>
                                )}
                                {app.subjects.length > 1 && (
                                  <span
                                    title={app.subjects.slice(1).join(', ')}
                                    className="px-2 py-0.5 rounded-full bg-[#F7F6F2] border border-[#ECEAE4] text-[#52525B] text-[11.5px] font-bold shrink-0"
                                  >
                                    +{app.subjects.length - 1}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-[#6B7280] whitespace-nowrap">
                              {app.createdAtLabel}
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <button
                                type="button"
                                onClick={() => navigate(`/admin/demandes?id=${app.id}`)}
                                className="px-3.5 py-1.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white text-[12.5px] font-bold transition-colors cursor-pointer"
                              >
                                Examiner
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
};

const KpiCard: React.FC<{
  label: string;
  value: number;
  sublabel: string;
  icon: React.ReactNode;
  iconBg: string;
}> = ({ label, value, sublabel, icon, iconBg }) => (
  <div className="bg-white rounded-[26px] border border-[#ECEAE4] p-5 shadow-[0_8px_26px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,23,42,0.07)] transition-all flex flex-col justify-between">
    <div className="flex items-start justify-between gap-2">
      <p className="text-[13.5px] font-semibold text-[#64748B]">{label}</p>
      <div className={`w-11 h-11 rounded-2xl ${iconBg} flex items-center justify-center shrink-0`}>
        {icon}
      </div>
    </div>
    <p className="text-[32px] font-extrabold text-[#0F172A] leading-none mt-3">{value}</p>
    <p className="text-[12.5px] text-[#64748B] mt-2">{sublabel}</p>
  </div>
);

const WeeklyAreaChart: React.FC<{
  points: WeeklyPoint[];
  hoveredIdx: number | null;
  onHover: (idx: number | null) => void;
}> = ({ points, hoveredIdx, onHover }) => {
  const width = 520;
  const height = 210;
  const padLeft = 32;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(4, ...points.map((p) => p.count));
  const stepX = points.length > 1 ? plotW / (points.length - 1) : plotW;

  const coords = points.map((p, idx) => ({
    x: padLeft + idx * stepX,
    y: padTop + plotH - (p.count / maxVal) * plotH,
    ...p,
  }));

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[220px] overflow-visible">
        <defs>
          <linearGradient id="adminAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = padTop + plotH - (tick / maxVal) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#F1EFEA"
                strokeDasharray="4 4"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#9CA3AF"
                fontSize="11"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#adminAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {coords.map((c, idx) => (
          <g
            key={c.weekLabel}
            onMouseEnter={() => onHover(idx)}
            onMouseLeave={() => onHover(null)}
            className="cursor-pointer"
          >
            <circle
              cx={c.x}
              cy={c.y}
              r={hoveredIdx === idx ? 5 : 3}
              fill="#2563EB"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <rect
              x={c.x - stepX / 2}
              y={padTop}
              width={stepX}
              height={plotH + padBottom}
              fill="transparent"
            />
            <text
              x={c.x}
              y={height - 6}
              textAnchor="middle"
              fill="#9CA3AF"
              fontSize="11"
            >
              {c.weekLabel}
            </text>
          </g>
        ))}
      </svg>

      {activePoint && (
        <div
          style={{
            left: `${(activePoint.x / width) * 100}%`,
          }}
          className="pointer-events-none absolute top-2 -translate-x-1/2 bg-white border border-[#ECEAE4] shadow-md rounded-xl px-3 py-1.5 text-[12px] font-bold text-[#2563EB] whitespace-nowrap"
        >
          {activePoint.weekLabel} : {activePoint.count} séance
          {activePoint.count > 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
};
