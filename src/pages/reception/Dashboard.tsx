import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarCheck, CheckCircle2, QrCode, ScanLine, Search, UserRound } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { walletTotals } from '@/lib/wallet';
import { parseVisitToken } from '@/lib/attendance';
import { Badge, Button, Card, EmptyState, Input, PageHeader, StatCard } from '@/components/ui';
import type { Reservation, ReservationStatus } from '@/types';
import { cn } from '@/lib/utils';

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

const NEXT: Partial<Record<ReservationStatus, ReservationStatus>> = {
  pending: 'confirmed',
  confirmed: 'accepted',
  accepted: 'in_progress',
  in_progress: 'completed'
};

function tone(status: ReservationStatus) {
  if (status === 'confirmed' || status === 'accepted') return 'teal' as const;
  if (status === 'in_progress') return 'amber' as const;
  if (status === 'completed') return 'lime' as const;
  if (status === 'cancelled' || status === 'no_show') return 'coral' as const;
  return 'neutral' as const;
}

export default function ReceptionDashboard() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const updateReservationStatus = useDatabase((s) => s.updateReservationStatus);
  const recordCheckIn = useDatabase((s) => s.recordCheckIn);

  const [query, setQuery] = useState('');
  const [code, setCode] = useState('');

  const today = new Date().toISOString().slice(0, 10);
  const todays = useMemo(
    () =>
      db.reservations
        .filter((r) => r.date === today)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [db.reservations, today]
  );

  const serviceName = (id: string) => {
    const service = db.services.find((s) => s.id === id);
    return service ? (fa ? service.nameFa : service.nameEn) : id;
  };
  const userName = (id: string) => {
    const user = db.users.find((u) => u.id === id);
    return user ? (fa ? user.nameFa : user.nameEn) : id;
  };

  const checkIn = (reservation: Reservation, method: 'manual' | 'qr' = 'manual') => {
    const result = recordCheckIn({
      userId: reservation.userId,
      method,
      reservationId: reservation.id,
      actorId: me?.id
    });
    toast(fa ? result.messageFa : result.messageEn, result.ok ? 'success' : 'error');
  };

  const scanCode = () => {
    const raw = code.trim();
    if (!raw) return;
    let reservation = db.reservations.find((r) => r.code.toLowerCase() === raw.toLowerCase());
    let method: 'manual' | 'qr' = 'manual';
    if (!reservation && raw.startsWith('KV1.')) {
      const token = parseVisitToken(raw);
      if (!token.ok) {
        toast(fa ? token.messageFa : token.messageEn, 'error');
        setCode('');
        return;
      }
      reservation = db.reservations.find((r) => r.id === token.reservationId);
      method = 'qr';
    }
    if (!reservation) {
      toast(fa ? 'رزروی با این کد پیدا نشد.' : 'No reservation found with this code.', 'error');
      return;
    }
    checkIn(reservation, method);
    setCode('');
  };

  const members = useMemo(() => {
    const term = query.trim().toLowerCase();
    return db.users
      .filter((u) => u.role === 'member')
      .filter((u) => !term || u.nameFa.includes(term) || u.nameEn.toLowerCase().includes(term) || u.phone.includes(term))
      .slice(0, 8);
  }, [db.users, query]);

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'میز پذیرش' : 'Reception desk'}
        title={fa ? 'پذیرش و ورود اعضا' : 'Reception & member check-in'}
        subtitle={
          fa
            ? 'رزروهای امروز را مدیریت کنید، ورود را دستی یا با کد تأیید کنید. کسر جلسه فقط پس از تأیید انجام می‌شود.'
            : 'Manage today’s reservations and verify entry manually or by code. A session is deducted only after verification.'
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={fa ? 'رزرو امروز' : "Today's bookings"} value={todays.length} icon={<CalendarCheck className="size-5" />} />
        <StatCard
          label={fa ? 'در انتظار تأیید' : 'Awaiting approval'}
          value={todays.filter((r) => r.status === 'pending').length}
          tone="amber"
        />
        <StatCard
          label={fa ? 'در حال انجام' : 'In progress'}
          value={todays.filter((r) => r.status === 'in_progress').length}
          tone="teal"
        />
        <StatCard label={fa ? 'تکمیل شده' : 'Completed'} value={todays.filter((r) => r.status === 'completed').length} tone="lime" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div>
          <Card className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="label" htmlFor="scan">
                {fa ? 'کد رزرو / بارکد QR' : 'Reservation code / QR'}
              </label>
              <Input
                id="scan"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && scanCode()}
                placeholder="RS-..."
              />
            </div>
            <Button onClick={scanCode} className="shrink-0">
              <ScanLine className="size-4" /> {fa ? 'تأیید ورود' : 'Verify entry'}
            </Button>
          </Card>

          {todays.length ? (
            <div className="space-y-3">
              {todays.map((reservation) => {
                const next = NEXT[reservation.status];
                return (
                  <Card key={reservation.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-white/[0.05] text-xs font-bold">
                        {reservation.startTime}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{userName(reservation.userId)}</span>
                          <Badge tone={tone(reservation.status)}>
                            {fa ? STATUS_LABELS[reservation.status].fa : STATUS_LABELS[reservation.status].en}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-white/45">
                          {serviceName(reservation.serviceId)} · {reservation.durationMin} {fa ? 'دقیقه' : 'min'} ·{' '}
                          <span className="font-mono">{reservation.code}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => checkIn(reservation)}>
                        <QrCode className="size-4" /> {fa ? 'ثبت ورود' : 'Check in'}
                      </Button>
                      {next ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            updateReservationStatus(reservation.id, next, me?.id ?? 'u-reception');
                            toast(fa ? STATUS_LABELS[next].fa : STATUS_LABELS[next].en);
                          }}
                        >
                          {fa ? STATUS_LABELS[next].fa : STATUS_LABELS[next].en}
                        </Button>
                      ) : null}
                      {['pending', 'confirmed', 'accepted'].includes(reservation.status) ? (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            updateReservationStatus(reservation.id, 'no_show', me?.id ?? 'u-reception');
                            toast(fa ? 'عدم حضور ثبت شد.' : 'No-show recorded.');
                          }}
                        >
                          {fa ? 'عدم حضور' : 'No show'}
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={<CalendarCheck className="size-6" />} title={fa ? 'رزروی برای امروز نیست' : 'No bookings today'} />
          )}
        </div>

        <Card className="h-fit">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
            <UserRound className="size-4 text-teal" />
            {fa ? 'جستجوی عضو' : 'Member lookup'}
          </h3>
          <div className="relative">
            <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={fa ? 'نام یا شماره تلفن' : 'Name or phone'}
              className="pe-9"
            />
          </div>
          <div className="mt-3 space-y-2">
            {members.map((member) => {
              const totals = walletTotals(db, member.id);
              return (
                <div key={member.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{fa ? member.nameFa : member.nameEn}</span>
                    <span className={cn('text-[11px] font-bold', totals.remaining > 0 ? 'text-lime' : 'text-coral')}>
                      {fa ? `${totals.remaining} جلسه` : `${totals.remaining} sessions`}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-white/35">
                    {member.phone} · {fa ? 'مصرف‌شده' : 'used'} {totals.used}
                    {totals.expiringSoon ? (fa ? ' · اعتبار در حال انقضا' : ' · expiring soon') : ''}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        const result = recordCheckIn({ userId: member.id, method: 'gate', actorId: me?.id });
                        toast(fa ? result.messageFa : result.messageEn, result.ok ? 'success' : 'error');
                      }}
                    >
                      <CheckCircle2 className="size-3.5" /> {fa ? 'ورود باشگاه' : 'Club entry'}
                    </Button>
                  </div>
                </div>
              );
            })}
            {!members.length ? <p className="text-center text-xs text-white/35">{fa ? 'عضوی پیدا نشد.' : 'No member found.'}</p> : null}
          </div>
        </Card>
      </div>
    </>
  );
}
