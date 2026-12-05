import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarPlus, CheckCircle2, CirclePlay, Filter, UserRound, XCircle } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select } from '@/components/ui';
import { walletTotals } from '@/lib/wallet';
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

const NEXT: Partial<Record<ReservationStatus, ReservationStatus>> = {
  pending: 'confirmed',
  confirmed: 'accepted',
  accepted: 'in_progress',
  in_progress: 'completed'
};

export default function AdminReservations() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const updateReservationStatus = useDatabase((s) => s.updateReservationStatus);
  const cancelReservation = useDatabase((s) => s.cancelReservation);
  const createReservation = useDatabase((s) => s.createReservation);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<'all' | ReservationStatus>('all');
  const [open, setOpen] = useState(false);
  const firstService = db.services.find((s) => s.active);
  const [form, setForm] = useState({
    userId: db.users.find((u) => u.role === 'member')?.id ?? '',
    serviceId: firstService?.id ?? '',
    specialistId: firstService?.specialistIds[0] ?? '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '18:00',
    durationMin: firstService?.durations[0] ?? 60,
    note: '',
    override: true
  });

  const service = db.services.find((s) => s.id === form.serviceId);
  const members = db.users.filter((u) => u.role === 'member');
  const rows = useMemo(
    () =>
      db.reservations
        .filter((r) => (date ? r.date === date : true))
        .filter((r) => (status === 'all' ? true : r.status === status))
        .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)),
    [db.reservations, date, status]
  );

  const serviceName = (id: string) => {
    const sv = db.services.find((s) => s.id === id);
    return sv ? (fa ? sv.nameFa : sv.nameEn) : id;
  };
  const memberName = (id: string) => {
    const u = db.users.find((x) => x.id === id);
    return u ? (fa ? u.nameFa : u.nameEn) : id;
  };
  const specialistName = (id?: string) => {
    const sp = db.specialists.find((s) => s.id === id);
    return sp ? (fa ? sp.nameFa : sp.nameEn) : null;
  };

  const submit = () => {
    const result = createReservation({
      userId: form.userId,
      serviceId: form.serviceId,
      specialistId: form.specialistId || undefined,
      date: form.date,
      startTime: form.startTime,
      durationMin: form.durationMin,
      note: form.note || undefined,
      consent: true,
      actorId: me?.id,
      override: form.override
    });
    toast(fa ? result.messageFa : result.messageEn, result.ok ? 'success' : 'error');
    if (result.ok) setOpen(false);
  };

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'مدیریت رزروها' : 'Reservation control'}
        title={fa ? 'همه رزروهای سرویس' : 'All service reservations'}
        subtitle={fa ? 'وضعیت‌ها، لیست انتظار و رزرو دستی با مجوز مدیر.' : 'Statuses, waitlist and staff overrides in one place.'}
        actions={
          <Button onClick={() => setOpen(true)}>
            <CalendarPlus className="size-4" /> {fa ? 'رزرو دستی' : 'Manual booking'}
          </Button>
        }
      />

      <Card className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <Field label={fa ? 'تاریخ' : 'Date'} className="flex-1">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label={fa ? 'وضعیت' : 'Status'} className="flex-1">
          <Select value={status} onChange={(e) => setStatus(e.target.value as 'all' | ReservationStatus)}>
            <option value="all">{fa ? 'همه وضعیت‌ها' : 'All statuses'}</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {fa ? label.fa : label.en}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-center gap-1 pb-1 text-[11px] text-white/35">
          <Filter className="size-3.5" /> {fa ? `${rows.length} رزرو` : `${rows.length} reservations`}
        </div>
      </Card>

      {rows.length ? (
        <div className="space-y-2">
          {rows.map((reservation) => {
            const next = NEXT[reservation.status];
            const specialist = specialistName(reservation.specialistId);
            return (
              <Card key={reservation.id} className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                    <span className="text-sm font-bold leading-none">{reservation.startTime}</span>
                    <span className="mt-1 text-[10px] text-white/35">{reservation.date.slice(5)}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex items-center gap-1 text-sm font-semibold">
                        <UserRound className="size-3.5 text-white/35" /> {memberName(reservation.userId)}
                      </span>
                      <Badge tone={reservation.status === 'pending' ? 'amber' : reservation.status === 'in_progress' ? 'teal' : reservation.status === 'completed' ? 'lime' : 'neutral'}>
                        {fa ? STATUS_LABELS[reservation.status].fa : STATUS_LABELS[reservation.status].en}
                      </Badge>
                      <span className="font-mono text-[10px] text-white/30">{reservation.code}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-white/45">
                      {serviceName(reservation.serviceId)} · {reservation.durationMin} {fa ? 'دقیقه' : 'min'}
                      {specialist ? ` · ${specialist}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {next ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        updateReservationStatus(reservation.id, next, me?.id ?? 'u-admin');
                        toast(fa ? STATUS_LABELS[next].fa : STATUS_LABELS[next].en);
                      }}
                    >
                      {next === 'in_progress' ? <CirclePlay className="size-3.5" /> : <CheckCircle2 className="size-3.5" />}
                      {fa ? STATUS_LABELS[next].fa : STATUS_LABELS[next].en}
                    </Button>
                  ) : null}
                  {['pending', 'confirmed', 'accepted', 'in_progress'].includes(reservation.status) ? (
                    <>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          updateReservationStatus(reservation.id, 'no_show', me?.id ?? 'u-admin');
                          toast(fa ? 'عدم حضور ثبت شد.' : 'No-show recorded.');
                        }}
                      >
                        <XCircle className="size-3.5" /> {fa ? 'عدم حضور' : 'No show'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          cancelReservation(reservation.id, me?.id ?? 'u-admin');
                          toast(fa ? 'رزرو لغو شد.' : 'Reservation cancelled.');
                        }}
                      >
                        {fa ? 'لغو' : 'Cancel'}
                      </Button>
                    </>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<CalendarPlus className="size-6" />} title={fa ? 'رزروی با این فیلتر نیست' : 'No reservations match'} />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={fa ? 'رزرو دستی برای عضو' : 'Manual member booking'}>
        <div className="grid gap-3">
          <Field label={fa ? 'عضو' : 'Member'}>
            <Select value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {fa ? m.nameFa : m.nameEn} — {m.phone}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={fa ? 'سرویس' : 'Service'}>
            <Select
              value={form.serviceId}
              onChange={(e) => {
                const sv = db.services.find((s) => s.id === e.target.value);
                setForm({
                  ...form,
                  serviceId: e.target.value,
                  specialistId: sv?.specialistIds[0] ?? '',
                  durationMin: sv?.durations[0] ?? 60
                });
              }}
            >
              {db.services.filter((s) => s.active).map((s) => (
                <option key={s.id} value={s.id}>
                  {fa ? s.nameFa : s.nameEn}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={fa ? 'تاریخ' : 'Date'}>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label={fa ? 'ساعت شروع' : 'Start time'}>
              <Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label={fa ? 'مدت (دقیقه)' : 'Duration (min)'}>
              <Select value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: Number(e.target.value) })}>
                {(service?.durations ?? [30, 60, 90]).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={fa ? 'متخصص' : 'Specialist'}>
              <Select value={form.specialistId} onChange={(e) => setForm({ ...form, specialistId: e.target.value })}>
                <option value="">{fa ? 'بدون متخصص' : 'No specialist'}</option>
                {(service?.specialistIds ?? []).map((id) => (
                  <option key={id} value={id}>
                    {specialistName(id) ?? id}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label={fa ? 'یادداشت' : 'Note'}>
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </Field>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px] text-white/45">
            {fa ? 'اعتبار جلسات عضو: ' : 'Member session credit: '}
            <span className="font-bold text-lime">
              {walletTotals(db, form.userId).remaining} {fa ? 'جلسه' : 'sessions'}
            </span>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              className="size-4 accent-lime"
              checked={form.override}
              onChange={(e) => setForm({ ...form, override: e.target.checked })}
            />
            {fa ? 'رزرو با مجوز مدیر، حتی بدون اعتبار کافی' : 'Staff override even without enough credit'}
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {fa ? 'انصراف' : 'Cancel'}
            </Button>
            <Button onClick={submit}>{fa ? 'ثبت رزرو' : 'Create booking'}</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
