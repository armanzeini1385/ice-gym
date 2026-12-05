import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  CircleAlert,
  ClipboardCheck,
  Users,
  Wallet
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import {
  activePlanFor,
  adherencePct,
  coachClients,
  computeMembershipStatus,
  membershipFor
} from '@/lib/selectors';
import { dayKey, daysAgo } from '@/lib/utils';
import { formatNumber, toPersianDigits } from '@/lib/format';
import type { User, WorkoutPlan } from '@/types';
import { Avatar, Badge, Button, Card, Modal, PageHeader, StatCard, Textarea } from '@/components/ui';

export default function CoachDashboard() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const setPlanStatus = useDatabase((s) => s.setPlanStatus);
  const activatePlan = useDatabase((s) => s.activatePlan);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const clients = me ? coachClients(db, me.id) : [];
  const [approvePlan, setApprovePlan] = useState<WorkoutPlan | null>(null);
  const [note, setNote] = useState('');

  const stats = useMemo(() => {
    if (!me) return { pending: [], weekSessions: 0, alerts: [] as { user: User; text: string }[] };
    const pending = db.plans.filter(
      (p) => p.status === 'pending_review' && clients.some((c) => c.id === p.userId)
    );
    const weekStart = dayKey(daysAgo(6));
    const weekSessions = db.sessions.filter(
      (s) =>
        s.status === 'completed' &&
        clients.some((c) => c.id === s.userId) &&
        dayKey(new Date(s.startedAt)) >= weekStart
    ).length;
    const alerts: { user: User; text: string }[] = [];
    clients.forEach((client) => {
      const membership = membershipFor(db, client.id);
      const status = membership ? computeMembershipStatus(membership) : 'expired';
      if (status === 'expired' || status === 'expiring') {
        alerts.push({ user: client, text: fa ? 'اشتراک در آستانه پایان' : 'Membership expiring' });
      }
      const last = db.sessions
        .filter((s) => s.userId === client.id && s.status === 'completed')
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
      if (!last || dayKey(new Date(last.startedAt)) < dayKey(daysAgo(10))) {
        alerts.push({ user: client, text: fa ? 'بیش از ۱۰ روز بدون تمرین' : 'No workout for 10+ days' });
      }
    });
    return { pending, weekSessions, alerts };
  }, [db, me, clients, fa]);

  if (!me) return null;

  const approve = () => {
    if (!approvePlan) return;
    setPlanStatus(approvePlan.id, 'approved', me.id, note.trim() || undefined);
    activatePlan(approvePlan.id, me.id, note.trim() || undefined);
    toast(t('coach.planApproved'), 'success');
    setApprovePlan(null);
    setNote('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('coach.dashboard')}
        subtitle={t('coach.greetingSub')}
        action={
          <Link to="/coach/plans">
            <Button size="sm" variant="outline">
              <ClipboardCheck className="size-4" /> {t('coach.reviewPlans')}
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
        <StatCard label={t('coach.activeClients')} value={formatNumber(clients.length, fa)} icon={<Users className="size-4" />} />
        <StatCard label={t('coach.pendingReviews')} value={formatNumber(stats.pending.length, fa)} icon={<ClipboardCheck className="size-4" />} />
        <StatCard label={t('coach.sessionsThisWeek')} value={formatNumber(stats.weekSessions, fa)} icon={<Activity className="size-4" />} />
        <StatCard label={t('coach.alerts')} value={formatNumber(stats.alerts.length, fa)} icon={<CircleAlert className="size-4" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card className="min-w-0 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{t('coach.clientList')}</p>
            <Link to="/coach/clients" className="text-[11px] text-lime hover:underline">{t('member.seeAll')}</Link>
          </div>
          {clients.length === 0 ? (
            <p className="py-8 text-center text-xs text-white/35">{t('coach.noClients')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-right text-[11px]">
                <thead className="text-white/35">
                  <tr>
                    <th className="pb-2 font-normal">{t('coach.clients')}</th>
                    <th className="pb-2 font-normal">{t('coach.adherence')}</th>
                    <th className="pb-2 font-normal">{t('coach.lastActive')}</th>
                    <th className="pb-2 font-normal">{t('admin.status')}</th>
                    <th className="pb-2 font-normal" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {clients.map((client) => {
                    const membership = membershipFor(db, client.id);
                    const status = membership ? computeMembershipStatus(membership) : 'expired';
                    const last = db.sessions
                      .filter((s) => s.userId === client.id && s.status === 'completed')
                      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
                    const plan = activePlanFor(db, client.id);
                    return (
                      <tr key={client.id} className="text-white/60">
                        <td className="py-2">
                          <div className="flex items-center gap-2">
                            <Avatar name={fa ? client.nameFa : client.nameEn} size={30} />
                            <div>
                              <p className="font-bold text-white/75">{fa ? client.nameFa : client.nameEn}</p>
                              <p className="text-[9px] text-white/30">{plan ? plan.titleFa : t('coach.noPending')}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2">{formatNumber(adherencePct(db, client.id, 14), fa)}٪</td>
                        <td className="py-2">
                          {last
                            ? new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short' }).format(new Date(last.startedAt))
                            : '—'}
                        </td>
                        <td className="py-2">
                          <Badge tone={status === 'active' ? 'teal' : status === 'expiring' ? 'amber' : 'coral'}>
                            {status === 'active' ? t('membership.active') : status === 'expiring' ? t('membership.expiring') : t('membership.expired')}
                          </Badge>
                        </td>
                        <td className="py-2 text-left">
                          <Link to={`/coach/clients/${client.id}`}>
                            <Button size="sm" variant="ghost">
                              {t('coach.viewClient')} <ArrowLeft className="size-3.5" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">{t('coach.pendingReviews')}</p>
              <Badge tone="lime">{formatNumber(stats.pending.length, fa)}</Badge>
            </div>
            {stats.pending.length === 0 ? (
              <p className="py-3 text-center text-[11px] text-white/35">{t('coach.noPending')}</p>
            ) : (
              stats.pending.slice(0, 3).map((plan) => {
                const member = db.users.find((u) => u.id === plan.userId);
                return (
                  <div key={plan.id} className="rounded-xl bg-white/5 p-2.5">
                    <p className="text-[11px] font-bold">{fa ? plan.titleFa : plan.titleEn}</p>
                    <p className="mt-0.5 text-[10px] text-white/35">{member ? (fa ? member.nameFa : member.nameEn) : '—'} · {formatNumber(plan.days.length, fa)} {fa ? 'روز' : 'days'}</p>
                    <div className="mt-2 flex gap-1.5">
                      <Button size="sm" className="flex-1" onClick={() => { setApprovePlan(plan); setNote(''); }}>
                        {t('coach.approvePlan')}
                      </Button>
                      <Link to="/coach/plans" className="flex-1">
                        <Button size="sm" variant="outline" className="w-full">{t('workouts.reject')}</Button>
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{t('coach.alerts')}</p>
            {stats.alerts.length === 0 ? (
              <p className="py-2 text-center text-[11px] text-white/35">{t('coach.noFeedback')}</p>
            ) : (
              stats.alerts.slice(0, 5).map((alert, index) => (
                <div key={`${alert.user.id}-${index}`} className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2 py-1.5 text-[11px]">
                  <CircleAlert className="size-3.5 shrink-0 text-warn" />
                  <span className="flex-1 truncate text-white/55">{fa ? alert.user.nameFa : alert.user.nameEn}</span>
                  <span className="text-[9px] text-white/30">{alert.text}</span>
                </div>
              ))
            )}
          </Card>

          <Card className="space-y-2">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <CalendarClock className="size-4 text-teal" /> {t('coach.schedule')}
            </p>
            {db.reservations
              .filter((r) => {
                const spec = db.specialists.find((s) => s.userId === me.id);
                return spec && r.specialistId === spec.id && ['pending', 'confirmed', 'accepted', 'in_progress'].includes(r.status);
              })
              .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
              .slice(0, 4)
              .map((reservation) => {
                const service = db.services.find((s) => s.id === reservation.serviceId);
                return (
                  <div key={reservation.id} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2 py-1.5 text-[11px]">
                    <span className="text-white/60">{fa ? service?.nameFa : service?.nameEn}</span>
                    <span className="text-white/30">{toPersianDigits(reservation.date, fa)} · {toPersianDigits(reservation.startTime, fa)}</span>
                  </div>
                );
              })}
            {db.reservations.filter((r) => {
              const spec = db.specialists.find((s) => s.userId === me.id);
              return spec && r.specialistId === spec.id && ['pending', 'confirmed', 'accepted', 'in_progress'].includes(r.status);
            }).length === 0 && (
              <p className="py-2 text-center text-[11px] text-white/30">{fa ? 'رزرو فعالی ندارید.' : 'No active bookings.'}</p>
            )}
          </Card>
        </div>
      </div>

      <Modal open={Boolean(approvePlan)} onClose={() => setApprovePlan(null)} title={t('coach.approvePlan')}>
        <div className="space-y-4">
          <p className="text-xs leading-6 text-white/60">{t('coach.confirmApprove')}</p>
          {approvePlan && (
            <div className="rounded-xl bg-white/5 p-3 text-[11px]">
              <p className="font-bold">{fa ? approvePlan.titleFa : approvePlan.titleEn}</p>
              <p className="mt-1 text-white/35">
                {db.users.find((u) => u.id === approvePlan.userId)?.nameFa} · {formatNumber(approvePlan.days.length, fa)} {fa ? 'روز' : 'days'} · {formatNumber(approvePlan.days.reduce((a, d) => a + d.exercises.length, 0), fa)} {fa ? 'حرکت' : 'exercises'}
              </p>
            </div>
          )}
          <label className="block text-xs text-white/55">
            {t('coach.planNote')}
            <Textarea rows={2} className="mt-1" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setApprovePlan(null)}>{t('common.cancel')}</Button>
            <Button className="flex-1" onClick={approve}>{t('workouts.approve')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
