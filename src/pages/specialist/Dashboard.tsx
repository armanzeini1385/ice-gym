import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, CheckCircle2, CirclePlay, Clock3, Scissors, UserRound, XCircle } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, EmptyState, PageHeader, StatCard, Tabs } from '@/components/ui';
import type { ReservationStatus } from '@/types';

const STATUS_LABELS: Record<ReservationStatus, { fa: string; en: string }> = {
  pending: { fa: 'در انتظار تأیید', en: 'Pending' },
  confirmed: { fa: 'تأیید شده', en: 'Confirmed' },
  accepted: { fa: 'پذیرش شده', en: 'Accepted' },
  in_progress: { fa: 'در حال انجام', en: 'In progress' },
  completed: { fa: 'تکمیل شده', en: 'Completed' },
  cancelled: { fa: 'لغو شده', en: 'Cancelled' },
  no_show: { fa: 'عدم حضور', en: 'No show' },
  waitlisted: { fa: 'لیست انتظار', en: 'Waitlisted' }
};

export default function SpecialistDashboard() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const updateReservationStatus = useDatabase((s) => s.updateReservationStatus);
  const [tab, setTab] = useState<'today' | 'upcoming'>('today');

  const specialist = db.specialists.find((s) => s.userId === me?.id);
  const today = new Date().toISOString().slice(0, 10);

  const mine = useMemo(
    () => db.reservations.filter((r) => specialist && r.specialistId === specialist.id),
    [db.reservations, specialist]
  );
  const todayRows = mine.filter((r) => r.date === today).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const upcoming = mine
    .filter((r) => r.date > today && !['cancelled', 'no_show'].includes(r.status))
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
    .slice(0, 15);

  const serviceName = (id: string) => {
    const service = db.services.find((s) => s.id === id);
    return service ? (fa ? service.nameFa : service.nameEn) : id;
  };
  const memberName = (id: string) => {
    const user = db.users.find((u) => u.id === id);
    return user ? (fa ? user.nameFa : user.nameEn) : id;
  };

  const setStatus = (id: string, status: ReservationStatus) => {
    updateReservationStatus(id, status, me?.id ?? specialist?.id ?? 'specialist');
    toast(fa ? STATUS_LABELS[status].fa : STATUS_LABELS[status].en);
  };

  const rows = tab === 'today' ? todayRows : upcoming;

  if (!specialist) {
    return (
      <>
        <PageHeader title={fa ? 'پنل متخصص' : 'Specialist panel'} />
        <EmptyState
          icon={<Scissors className="size-6" />}
          title={fa ? 'پروفایل متخصص به این حساب متصل نیست' : 'No specialist profile linked to this account'}
          description={fa ? 'برای فعال‌سازی، مدیر باید پروفایل متخصص را به این کاربر متصل کند.' : 'An admin must link a specialist profile to this user to enable the panel.'}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'پنل متخصص' : 'Specialist panel'}
        title={fa ? specialist.nameFa : specialist.nameEn}
        subtitle={fa ? specialist.titleFa : specialist.titleEn}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={fa ? 'نوبت‌های امروز' : "Today's appointments"} value={todayRows.length} icon={<CalendarDays className="size-5" />} />
        <StatCard
          label={fa ? 'در انتظار تأیید' : 'Pending'}
          value={mine.filter((r) => r.status === 'pending').length}
          tone="amber"
        />
        <StatCard
          label={fa ? 'در حال انجام' : 'In progress'}
          value={mine.filter((r) => r.status === 'in_progress').length}
          icon={<CirclePlay className="size-5" />}
          tone="teal"
        />
        <StatCard
          label={fa ? 'تکمیل شده' : 'Completed'}
          value={mine.filter((r) => r.status === 'completed').length}
          icon={<CheckCircle2 className="size-5" />}
        />
      </div>

      <Tabs
        className="mb-4"
        value={tab}
        onChange={(key) => setTab(key as 'today' | 'upcoming')}
        tabs={[
          { key: 'today', label: fa ? 'برنامه امروز' : "Today's schedule", count: todayRows.length },
          { key: 'upcoming', label: fa ? 'نوبت‌های آینده' : 'Upcoming', count: upcoming.length }
        ]}
      />

      {rows.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((reservation) => (
            <Card key={reservation.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Clock3 className="size-4 text-teal" />
                    <span className="text-sm font-bold">
                      {reservation.startTime} — {reservation.durationMin} {fa ? 'دقیقه' : 'min'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-white/45">
                    {reservation.date} · {serviceName(reservation.serviceId)}
                  </p>
                </div>
                <Badge tone={reservation.status === 'pending' ? 'amber' : reservation.status === 'in_progress' ? 'teal' : 'neutral'}>
                  {fa ? STATUS_LABELS[reservation.status].fa : STATUS_LABELS[reservation.status].en}
                </Badge>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs">
                <UserRound className="size-4 text-white/40" />
                <span className="font-medium">{memberName(reservation.userId)}</span>
                <span className="font-mono text-[10px] text-white/30">{reservation.code}</span>
              </div>

              {reservation.note ? (
                <p className="rounded-lg bg-warn/[0.06] px-2.5 py-2 text-[11px] text-warn/80">{reservation.note}</p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                {reservation.status === 'pending' ? (
                  <Button size="sm" onClick={() => setStatus(reservation.id, 'accepted')}>
                    <CheckCircle2 className="size-4" /> {fa ? 'پذیرش نوبت' : 'Accept'}
                  </Button>
                ) : null}
                {['confirmed', 'accepted'].includes(reservation.status) ? (
                  <Button size="sm" variant="teal" onClick={() => setStatus(reservation.id, 'in_progress')}>
                    <CirclePlay className="size-4" /> {fa ? 'شروع خدمت' : 'Start'}
                  </Button>
                ) : null}
                {reservation.status === 'in_progress' ? (
                  <Button size="sm" onClick={() => setStatus(reservation.id, 'completed')}>
                    <CheckCircle2 className="size-4" /> {fa ? 'پایان و تکمیل' : 'Complete'}
                  </Button>
                ) : null}
                {['pending', 'confirmed', 'accepted'].includes(reservation.status) ? (
                  <Button size="sm" variant="danger" onClick={() => setStatus(reservation.id, 'no_show')}>
                    <XCircle className="size-4" /> {fa ? 'عدم حضور' : 'No show'}
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<CalendarDays className="size-6" />}
          title={fa ? 'نوبتی در این بخش نیست' : 'No appointments here'}
          description={fa ? 'نوبت‌های جدید پس از رزرو اعضا در این صفحه نمایش داده می‌شوند.' : 'New appointments appear here after members book.'}
        />
      )}
    </>
  );
}
