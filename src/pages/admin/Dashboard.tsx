import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  Bot,
  CalendarCheck,
  CircleAlert,
  CreditCard,
  Dumbbell,
  Users,
  Workflow
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { adminKpis, aiUsageSummary, revenueSeries, todaysReservations } from '@/lib/selectors';
import { formatCurrency, formatNumber } from '@/lib/format';
import { Badge, Button, Card, PageHeader, StatCard } from '@/components/ui';
import { workflowRegistry } from '@/data/workflows';

export default function AdminDashboard() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const kpis = adminKpis(db);
  const series = revenueSeries(db, 6).map((point) => ({
    ...point,
    label: new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { month: 'short' }).format(new Date(`${point.key}-01`))
  }));
  const usage = aiUsageSummary(db, 30);
  const pendingWorkflows = db.automationLogs.filter((log) => log.status === 'error').length;
  const reservations = todaysReservations(db);
  const recentPayments = db.payments.slice(0, 6);
  const expiring = db.memberships
    .filter((m) => {
      const days = (new Date(m.endAt).getTime() - Date.now()) / 86400000;
      return days >= 0 && days <= 10;
    })
    .slice(0, 5)
    .map((m) => ({
      membership: m,
      user: db.users.find((u) => u.id === m.userId)
    }));

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('admin.dashboard')}
        subtitle={t('admin.greetingSub')}
        action={
          <Link to="/admin/members">
            <Button size="sm">
              <Users className="size-4" /> {t('admin.addMember')}
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:gap-3 xl:grid-cols-4">
        <StatCard
          label={t('admin.totalMembers')}
          value={formatNumber(kpis.totalMembers, fa)}
          hint={`${formatNumber(kpis.activeMembers, fa)} ${t('admin.activeMembers')}`}
          icon={<Users className="size-5" />}
          tone="lime"
        />
        <StatCard
          label={t('admin.dailyVisits')}
          value={formatNumber(kpis.activeToday, fa)}
          hint={`${formatNumber(kpis.monthSessions, fa)} ${fa ? 'جلسه این ماه' : 'sessions this month'}`}
          icon={<Activity className="size-5" />}
          tone="teal"
        />
        <StatCard
          label={t('admin.monthlyRevenue')}
          value={formatCurrency(kpis.revenue, fa ? 'fa' : 'en')}
          hint={`${t('admin.netProfit')}: ${formatCurrency(kpis.profit, fa ? 'fa' : 'en')}`}
          icon={<CreditCard className="size-5" />}
          tone="coral"
        />
        <StatCard
          label={t('admin.aiUsage')}
          value={`$${usage.cost.toFixed(2)}`}
          hint={`${formatNumber(usage.runs, fa)} ${t('admin.runs')} · ${formatNumber(usage.errors, fa)} ${t('admin.errors')}`}
          icon={<Bot className="size-5" />}
          tone="deep"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{t('admin.revenueChart')}</p>
            <Badge tone={kpis.profit >= 0 ? 'teal' : 'coral'}>
              {fa ? 'سود خالص' : 'Net'}: {formatCurrency(kpis.profit, fa ? 'fa' : 'en')}
            </Badge>
          </div>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgb(var(--lime))" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="rgb(var(--lime))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="exp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgb(var(--coral))" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="rgb(var(--coral))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: 'var(--chart-axis)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${Math.round(v / 1000000)}M`}
                />
                <Tooltip
                  contentStyle={{
                    background: 'rgb(var(--surface-1))',
                    border: '1px solid rgb(var(--line) / 0.12)',
                    borderRadius: 14,
                    fontSize: 11,
                    boxShadow: 'var(--float-shadow)'
                  }}
                  formatter={(value: number) => formatCurrency(value, fa ? 'fa' : 'en')}
                />
                <Area type="monotone" dataKey="revenue" stroke="rgb(var(--lime))" strokeWidth={2} fill="url(#rev)" />
                <Area type="monotone" dataKey="expenses" stroke="rgb(var(--coral))" strokeWidth={1.6} fill="url(#exp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-2">
            <p className="text-sm font-bold">{t('admin.quickActions')}</p>
            {[
              ['/admin/members', t('admin.membersTitle'), <Users key="m" className="size-4" />],
              ['/admin/finance', t('admin.financeTitle'), <CreditCard key="f" className="size-4" />],
              ['/admin/crm', t('admin.crmTitle'), <ArrowUpRight key="c" className="size-4" />],
              ['/admin/ai', t('admin.agentsTitle'), <Bot key="a" className="size-4" />],
              ['/admin/workflows', t('admin.workflowsTitle'), <Workflow key="w" className="size-4" />]
            ].map(([to, label, icon]) => (
              <Link key={String(to)} to={String(to)} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2 text-[11px] text-white/60 hover:bg-white/[0.06] hover:text-lime">
                <span className="flex items-center gap-2">{icon}{label}</span>
                <ArrowUpRight className="size-3.5 text-white/20" />
              </Link>
            ))}
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">{t('admin.alerts')}</p>
              <CircleAlert className="size-4 text-warn" />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{t('admin.expiringMemberships')}</span>
              <Badge tone="amber">{formatNumber(expiring.length, fa)}</Badge>
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{t('admin.workflowsTitle')}</span>
              <Badge tone={pendingWorkflows ? 'coral' : 'teal'}>
                {pendingWorkflows ? `${formatNumber(pendingWorkflows, fa)} ${t('admin.errors')}` : t('admin.statusOk')}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{t('admin.workflowStatus')}</span>
              <span className="text-white/65">{formatNumber(workflowRegistry.length, fa)}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{t('admin.churn')}</span>
              <span className="text-coral">{formatNumber(kpis.churnPct, fa)}٪</span>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{t('admin.recentPayments')}</p>
            <Link to="/admin/finance" className="text-[10px] text-lime hover:underline">{t('common.more')}</Link>
          </div>
          <div className="space-y-1.5">
            {recentPayments.map((payment) => {
              const user = db.users.find((u) => u.id === payment.userId);
              return (
                <div key={payment.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] text-white/65">{payment.titleFa}</p>
                    <p className="text-[9px] text-white/30">{user ? (fa ? user.nameFa : user.nameEn) : '—'} · {payment.invoiceNo}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-bold text-lime">{formatCurrency(payment.amount, fa ? 'fa' : 'en')}</p>
                    <p className="text-[9px] text-white/30">{new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short' }).format(new Date(payment.paidAt))}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">{t('admin.memberGrowth')}</p>
              <Dumbbell className="size-4 text-lime" />
            </div>
            <div className="h-28" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'rgb(var(--surface-1))', border: '1px solid rgb(var(--line) / 0.12)', borderRadius: 14, fontSize: 11, boxShadow: 'var(--float-shadow)' }} />
                  <Bar dataKey="revenue" fill="rgb(var(--teal))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[10px] text-white/35">
              {fa ? 'درآمد ماهانه؛ جزئیات در تحلیل و آمار.' : 'Monthly revenue; details in Analytics.'}
            </p>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">{fa ? 'رزروهای امروز' : "Today's reservations"}</p>
              <CalendarCheck className="size-4 text-teal" />
            </div>
            {reservations.slice(0, 3).map((reservation) => {
              const service = db.services.find((s) => s.id === reservation.serviceId);
              return (
                <div key={reservation.id} className="flex items-center justify-between text-[11px] text-white/45">
                  <span className="truncate">{fa ? service?.nameFa : service?.nameEn}</span>
                  <span className="shrink-0 text-white/30">{reservation.startTime} · {reservation.status}</span>
                </div>
              );
            })}
            {reservations.length === 0 && <p className="text-[10px] text-white/30">{t('admin.noData')}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
