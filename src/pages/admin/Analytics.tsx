import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { CalendarDays, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { adminKpis, aiUsageSummary, coachClients, revenueSeries } from '@/lib/selectors';
import { formatCurrency, formatNumber, toPersianDigits } from '@/lib/format';
import { Badge, Card, PageHeader, StatCard } from '@/components/ui';

const chartTooltip = {
  background: 'rgb(var(--surface-1))',
  border: '1px solid rgb(var(--line) / 0.12)',
  borderRadius: 14,
  fontSize: 11,
  boxShadow: 'var(--float-shadow)',
  color: 'rgb(var(--white) / 0.8)'
};

export default function AdminAnalytics() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const kpis = adminKpis(db);
  const series = revenueSeries(db, 6).map((point) => ({
    ...point,
    label: new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { month: 'short' }).format(new Date(`${point.key}-01`))
  }));
  const usage = aiUsageSummary(db, 30);

  const growth = useMemo(() => {
    const months: { label: string; joined: number; active: number }[] = [];
    for (let index = 5; index >= 0; index -= 1) {
      const date = new Date();
      date.setMonth(date.getMonth() - index, 1);
      const key = date.toISOString().slice(0, 7);
      const joined = db.users.filter((u) => u.role === 'member' && u.joinedAt.slice(0, 7) === key).length;
      const active = db.attendance.filter((a) => a.at.slice(0, 7) === key).length;
      months.push({
        label: new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { month: 'short' }).format(date),
        joined,
        active
      });
    }
    return months;
  }, [db.users, db.attendance, fa]);

  const coachRows = db.users
    .filter((u) => u.role === 'coach')
    .map((coach) => {
      const clients = coachClients(db, coach.id);
      const sessions = db.sessions.filter(
        (session) => session.status === 'completed' && clients.some((client) => client.id === session.userId)
      ).length;
      return { coach, clients: clients.length, sessions };
    })
    .sort((a, b) => b.sessions - a.sessions);

  const classRows = useMemo(() => {
    const titles = new Map<string, { name: string; booked: number; capacity: number; waiting: number }>();
    for (const reservation of db.reservations) {
      const service = db.services.find((s) => s.id === reservation.serviceId);
      if (!service) continue;
      const name = fa ? service.nameFa : service.nameEn;
      const existing = titles.get(name) ?? { name, booked: 0, capacity: 0, waiting: 0 };
      titles.set(name, {
        ...existing,
        booked: existing.booked + (reservation.status === 'waitlisted' ? 0 : 1),
        capacity: Math.max(existing.capacity, service.capacity),
        waiting: existing.waiting + (reservation.status === 'waitlisted' ? 1 : 0)
      });
    }
    return [...titles.values()].sort((a, b) => b.booked - a.booked);
  }, [db.reservations, db.services, fa]);

  const pie = [
    { name: t('admin.statusOk'), value: kpis.activeMembers, color: 'rgb(var(--teal))' },
    { name: t('membership.expired'), value: Math.max(0, kpis.totalMembers - kpis.activeMembers), color: 'rgb(var(--coral))' }
  ];

  return (
    <div className="space-y-5">
      <PageHeader title={t('admin.analyticsTitle')} subtitle={t('admin.memberGrowth')} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('admin.retention')}
          value={`${formatNumber(100 - kpis.churnPct, fa)}${fa ? '٪' : '%'}`}
          hint={`${formatNumber(kpis.activeMembers, fa)} ${t('admin.activeMembers')}`}
          icon={<TrendingUp className="size-5" />}
          tone="teal"
        />
        <StatCard
          label={t('admin.churn')}
          value={`${formatNumber(kpis.churnPct, fa)}${fa ? '٪' : '%'}`}
          hint={t('admin.expiringMemberships')}
          icon={<TrendingDown className="size-5" />}
          tone="coral"
        />
        <StatCard
          label={t('admin.memberGrowth')}
          value={`+${formatNumber(kpis.newMembers, fa)}`}
          hint={t('admin.monthlyRevenue')}
          icon={<Users className="size-5" />}
          tone="lime"
        />
        <StatCard
          label={t('admin.aiUsageTitle')}
          value={`$${usage.cost.toFixed(2)}`}
          hint={`${formatNumber(usage.runs, fa)} ${t('admin.runs')}`}
          icon={<CalendarDays className="size-5" />}
          tone="deep"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{t('admin.revenueByMonth')}</p>
            <Badge tone="neutral">{formatCurrency(kpis.revenue, fa ? 'fa' : 'en')}</Badge>
          </div>
          <div className="h-60" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${toPersianDigits(String(Math.round(v / 1000000)), fa)}${fa ? 'م' : 'M'}`} />
                <Tooltip contentStyle={chartTooltip} formatter={(value: number) => formatCurrency(value, fa ? 'fa' : 'en')} />
                <Area type="monotone" dataKey="revenue" stroke="rgb(var(--lime))" fill="rgb(var(--lime) / 0.12)" strokeWidth={2} />
                <Area type="monotone" dataKey="expenses" stroke="rgb(var(--coral))" fill="rgb(var(--coral) / 0.08)" strokeWidth={1.6} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-2">
          <p className="text-sm font-bold">{t('admin.activeMembers')}</p>
          <div className="h-44" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pie} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={4} stroke="none">
                  {pie.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={chartTooltip} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-3 text-[10px]">
            {pie.map((entry) => (
              <span key={entry.name} className="flex items-center gap-1 text-white/45">
                <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}: {formatNumber(entry.value, fa)}
              </span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-3">
          <p className="text-sm font-bold">{t('admin.memberGrowth')}</p>
          <div className="h-52" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growth} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => toPersianDigits(String(v), fa)} />
                <Tooltip contentStyle={chartTooltip} />
                <Bar dataKey="joined" fill="rgb(var(--lime))" radius={[4, 4, 0, 0]} name={fa ? 'عضو جدید' : 'New members'} />
                <Bar dataKey="active" fill="rgb(var(--teal))" radius={[4, 4, 0, 0]} name={fa ? 'حضور' : 'Visits'} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-3">
          <p className="text-sm font-bold">{t('admin.bookingAnalytics')}</p>
          <div className="space-y-2">
            {classRows.map((row) => {
              const fill = row.capacity ? Math.round((row.booked / row.capacity) * 100) : 0;
              return (
                <div key={row.name} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-white/55">{row.name}</span>
                    <span className="text-white/35">
                      {formatNumber(row.booked, fa)}/{formatNumber(row.capacity, fa)} · {t('coach.waitlist', { defaultValue: fa ? 'انتظار' : 'waitlist' })} {formatNumber(row.waiting, fa)}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                    <div className={fill >= 85 ? 'h-full bg-coral' : fill >= 55 ? 'h-full bg-warn' : 'h-full bg-teal'} style={{ width: `${Math.min(100, fill)}%` }} />
                  </div>
                </div>
              );
            })}
            {classRows.length === 0 && <p className="py-8 text-center text-[11px] text-white/30">{t('admin.noData')}</p>}
          </div>
        </Card>
      </div>

      <Card className="space-y-3">
        <p className="text-sm font-bold">{t('admin.coachPerformance')}</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-right text-[11px]">
            <thead className="text-[10px] text-white/30">
              <tr>
                <th className="px-3 py-2 font-medium">{t('admin.coach')}</th>
                <th className="px-3 py-2 font-medium">{t('admin.clientsCount')}</th>
                <th className="px-3 py-2 font-medium">{t('coach.sessionsDone')}</th>
                <th className="px-3 py-2 font-medium">{t('admin.completion')}</th>
              </tr>
            </thead>
            <tbody>
              {coachRows.map(({ coach, clients, sessions }) => (
                <tr key={coach.id} className="border-t border-white/5">
                  <td className="px-3 py-2 text-white/65">{fa ? coach.nameFa : coach.nameEn}</td>
                  <td className="px-3 py-2 text-white/45">{formatNumber(clients, fa)}</td>
                  <td className="px-3 py-2 text-white/45">{formatNumber(sessions, fa)}</td>
                  <td className="px-3 py-2">
                    <Badge tone={sessions > 20 ? 'teal' : sessions > 5 ? 'amber' : 'muted'}>
                      {sessions > 20 ? (fa ? 'فعال' : 'High') : sessions > 5 ? (fa ? 'متوسط' : 'Medium') : (fa ? 'کم' : 'Low')}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
