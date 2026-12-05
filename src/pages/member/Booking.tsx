import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CalendarClock,
  Check,
  ChevronLeft,
  Clock,
  MapPin,
  Sparkles,
  User,
  Wallet,
  X
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { availableSlots, waitlistPosition } from '@/lib/booking';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select } from '@/components/ui';
import { cn, dayKey } from '@/lib/utils';
import { normalizeCouponCode, validateCoupon } from '@/lib/discounts';
import { walletTotals } from '@/lib/wallet';
import type { Reservation, ServiceCategory, ServiceOffering } from '@/types';

const CATEGORY_LABELS: Record<ServiceCategory, { fa: string; en: string }> = {
  training: { fa: 'تمرین', en: 'Training' },
  pool: { fa: 'استخر', en: 'Pool' },
  snow: { fa: 'اتاق برف', en: 'Snow room' },
  massage: { fa: 'ماساژ', en: 'Massage' },
  salon: { fa: 'آرایشگاه', en: 'Salon' },
  carwash: { fa: 'کارواش', en: 'Carwash' },
  spa: { fa: 'آب‌درمانی', en: 'Spa' },
  recovery: { fa: 'ریکاوری', en: 'Recovery' },
  food: { fa: 'غذا', en: 'Food' }
};

const STATUS_LABELS: Record<Reservation['status'], { fa: string; en: string }> = {
  pending: { fa: 'در انتظار تأیید', en: 'Pending' },
  confirmed: { fa: 'تأیید شده', en: 'Confirmed' },
  accepted: { fa: 'پذیرفته شد', en: 'Accepted' },
  in_progress: { fa: 'در حال انجام', en: 'In progress' },
  completed: { fa: 'انجام شد', en: 'Completed' },
  cancelled: { fa: 'لغو شد', en: 'Cancelled' },
  no_show: { fa: 'عدم حضور', en: 'No show' },
  waitlisted: { fa: 'لیست انتظار', en: 'Waitlisted' }
};

function nextDays(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      iso: dayKey(d),
      dayFa: d.toLocaleDateString('fa-IR', { weekday: 'short' }),
      dayEn: d.toLocaleDateString('en-US', { weekday: 'short' }),
      numFa: d.toLocaleDateString('fa-IR', { day: 'numeric', month: 'short' }),
      numEn: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
    };
  });
}

export default function Booking() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const createReservation = useDatabase((s) => s.createReservation);
  const cancelReservation = useDatabase((s) => s.cancelReservation);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const days = useMemo(() => nextDays(7), []);
  const [category, setCategory] = useState<'all' | ServiceCategory>('all');
  const [selected, setSelected] = useState<ServiceOffering | null>(null);
  const [date, setDate] = useState(days[0].iso);
  const [duration, setDuration] = useState<number>(0);
  const [specialistId, setSpecialistId] = useState('');
  const [slot, setSlot] = useState('');
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [vehicleType, setVehicleType] = useState('sedan');
  const [coupon, setCoupon] = useState('');
  const [params] = useSearchParams();

  useEffect(() => {
    const slug = params.get('service');
    if (!slug) return;
    const service = db.services.find((s) => s.slug === slug && s.active);
    if (!service) return;
    setSelected(service);
    setDuration(service.durations[0] ?? 60);
    setSpecialistId('');
    setSlot('');
    setConsent(false);
    setNote('');
    setCoupon('');
    setDate(days[0].iso);
  }, [params, db.services, days]);

  if (!me) return null;

  const wallet = walletTotals(db, me.id);
  const services = db.services.filter((s) => s.active && (category === 'all' || s.category === category));
  const myReservations = db.reservations
    .filter((r) => r.userId === me.id)
    .sort((a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`))
    .slice(0, 8);

  const openService = (service: ServiceOffering) => {
    setSelected(service);
    setDuration(service.durations[0] ?? 60);
    setSpecialistId('');
    setSlot('');
    setConsent(false);
    setNote('');
    setDate(days[0].iso);
    setVehicleType('sedan');
    setCoupon('');
  };

  const slots = selected
    ? availableSlots(db, selected, date, '07:00', '22:00', specialistId || undefined).filter(
        (s) => s.startTime >= '07:00'
      )
    : [];
  const specialists = selected
    ? db.specialists.filter((sp) => selected.specialistIds.includes(sp.id))
    : [];
  const basePrice = selected
    ? Math.max(0, Math.round((selected.price * duration) / (selected.durations[0] || duration) / 1000) * 1000)
    : 0;
  const couponCheck =
    selected && coupon.trim()
      ? validateCoupon(db, { code: coupon, amount: basePrice, scope: selected.category, userId: me.id })
      : null;
  const discountAmount = couponCheck?.ok ? couponCheck.discount : 0;
  const totalPrice = Math.max(0, basePrice - discountAmount);

  const submit = () => {
    if (!selected) return;
    if (!slot) {
      toast(fa ? 'یک ساعت را انتخاب کنید.' : 'Choose a time slot.', 'error');
      return;
    }
    if (couponCheck && !couponCheck.ok) {
      toast(fa ? couponCheck.reasonFa : couponCheck.reasonEn, 'error');
      return;
    }
    const result = createReservation({
      userId: me.id,
      serviceId: selected.id,
      specialistId: specialistId || undefined,
      date,
      startTime: slot,
      durationMin: duration,
      note: note || undefined,
      vehicleType: selected.category === 'carwash' ? vehicleType : undefined,
      consent: selected.requiresConsent ? consent : undefined,
      couponCode: couponCheck?.ok ? normalizeCouponCode(coupon) : undefined
    });
    toast(fa ? result.messageFa : result.messageEn, result.ok ? (result.waitlisted ? 'info' : 'success') : 'error');
    if (result.ok) {
      setSelected(null);
      setSlot('');
      setCoupon('');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={fa ? 'رزرو خدمات باشگاه' : 'Book a club service'}
        subtitle={
          fa
            ? 'استخر، اتاق برف، ماساژ، آرایشگاه، کارواش، تمرین خصوصی و ریکاوری — همه از یک موتور رزرو.'
            : 'Pool, snow room, massage, salon, carwash, private training and recovery — one booking engine.'
        }
        actions={
          <div className="flex items-center gap-2 rounded-2xl border border-lime/20 bg-lime/5 px-3.5 py-2 text-xs">
            <Wallet className="size-4 text-lime" />
            <span className="text-white/60">{fa ? 'اعتبار فعال' : 'Active credit'}</span>
            <b>{formatNumber(wallet.remaining, fa)}</b>
            <span className="text-white/40">{fa ? 'جلسه' : 'sessions'}</span>
          </div>
        }
      />

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        <button
          onClick={() => setCategory('all')}
          className={cn(
            'shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition',
            category === 'all' ? 'bg-lime text-ink-950' : 'border border-white/10 bg-white/5 text-white/60'
          )}
        >
          {fa ? 'همه خدمات' : 'All services'}
        </button>
        {(Object.keys(CATEGORY_LABELS) as ServiceCategory[]).map((key) => (
          <button
            key={key}
            onClick={() => setCategory(key)}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition',
              category === key ? 'bg-lime text-ink-950' : 'border border-white/10 bg-white/5 text-white/60'
            )}
          >
            {fa ? CATEGORY_LABELS[key].fa : CATEGORY_LABELS[key].en}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-3 sm:grid-cols-2">
          {services.map((service) => {
            const space = db.spaces.find((sp) => sp.id === service.spaceId);
            const myActive = db.reservations.find(
              (r) =>
                r.userId === me.id &&
                r.serviceId === service.id &&
                ['pending', 'confirmed', 'accepted', 'waitlisted'].includes(r.status)
            );
            return (
              <Card key={service.id} hover className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                      <Sparkles className="size-4.5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold leading-6">{fa ? service.nameFa : service.nameEn}</p>
                      <p className="text-[11px] text-white/40">{fa ? space?.nameFa : space?.nameEn}</p>
                    </div>
                  </div>
                  <Badge tone={service.requiresConsent ? 'amber' : 'neutral'}>
                    {fa ? CATEGORY_LABELS[service.category].fa : CATEGORY_LABELS[service.category].en}
                  </Badge>
                </div>
                <p className="line-clamp-2 text-[11px] leading-6 text-white/45">
                  {fa ? service.descriptionFa : service.descriptionEn}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <div className="text-[11px] text-white/45">
                    <b className="text-white/80">{formatNumber(service.price, fa)}</b> {fa ? 'تومان' : 'Toman'}
                    <span className="mx-1">·</span>
                    {formatNumber(service.durations[0] ?? 0, fa)} {fa ? 'دقیقه' : 'min'}
                  </div>
                  <Button size="sm" onClick={() => openService(service)}>
                    {myActive ? (fa ? 'رزرو دیگر' : 'Book again') : fa ? 'رزرو' : 'Book'}
                    <ChevronLeft className="size-4" />
                  </Button>
                </div>
                {myActive ? (
                  <p className="rounded-lg bg-teal/10 px-2.5 py-1.5 text-[11px] text-teal">
                    {fa ? 'رزرو فعال:' : 'Active:'} {toPersianDigits(myActive.date, fa)} · {toPersianDigits(myActive.startTime, fa)} ·{' '}
                    {fa ? STATUS_LABELS[myActive.status].fa : STATUS_LABELS[myActive.status].en}
                  </p>
                ) : null}
              </Card>
            );
          })}
        </div>

        <div className="space-y-4">
          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <CalendarClock className="size-4 text-lime" /> {fa ? 'رزروهای من' : 'My reservations'}
            </p>
            {myReservations.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-white/35">{fa ? 'هنوز رزروی ندارید.' : 'No reservations yet.'}</p>
            ) : (
              myReservations.map((reservation) => {
                const service = db.services.find((s) => s.id === reservation.serviceId);
                const active = ['pending', 'confirmed', 'accepted', 'in_progress', 'waitlisted'].includes(reservation.status);
                return (
                  <div key={reservation.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold text-white/80">{fa ? service?.nameFa : service?.nameEn}</p>
                        <p className="mt-0.5 text-[10px] text-white/35">
                          {toPersianDigits(reservation.date, fa)} · {toPersianDigits(reservation.startTime, fa)} ·{' '}
                          {formatNumber(reservation.durationMin, fa)} {fa ? 'دقیقه' : 'min'}
                        </p>
                      </div>
                      <Badge
                        tone={
                          reservation.status === 'cancelled'
                            ? 'coral'
                            : reservation.status === 'completed'
                              ? 'teal'
                              : reservation.status === 'waitlisted'
                                ? 'amber'
                                : 'lime'
                        }
                      >
                        {fa ? STATUS_LABELS[reservation.status].fa : STATUS_LABELS[reservation.status].en}
                      </Badge>
                    </div>
                    {reservation.status === 'waitlisted' ? (
                      <p className="mt-1 text-[10px] text-warn/80">
                        {fa ? 'جایگاه' : 'Position'} {formatNumber(waitlistPosition(db, reservation), fa)}
                      </p>
                    ) : null}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-white/25">{reservation.code}</span>
                      {active ? (
                        <button
                          onClick={() => {
                            cancelReservation(reservation.id, me.id);
                            toast(fa ? 'رزرو لغو شد.' : 'Reservation cancelled.', 'info');
                          }}
                          className="flex items-center gap-1 text-[10px] text-coral/80 hover:text-coral"
                        >
                          <X className="size-3" /> {fa ? 'لغو' : 'Cancel'}
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{fa ? 'قواعد رزرو' : 'Booking rules'}</p>
            <ul className="space-y-1.5 text-[11px] leading-6 text-white/45">
              <li>{fa ? '• هر رزرو تأییدشده هنگام ورود یک جلسه از اعتبار کسر می‌کند.' : '• Each verified visit deducts one session from your credit.'}</li>
              <li>{fa ? '• لغو پیش از شروع، جلسه‌ای کسر نمی‌کند.' : '• Cancelling before start never deducts a session.'}</li>
              <li>{fa ? '• ظرفیت و تداخل متخصص به‌صورت خودکار کنترل می‌شود.' : '• Capacity and specialist conflicts are checked automatically.'}</li>
              <li>{fa ? '• خدمات نیازمند فرم سلامت، بدون تأیید چک‌لیست رزرو نمی‌شوند.' : '• Services with health requirements cannot be booked without checklist consent.'}</li>
            </ul>
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? (fa ? selected.nameFa : selected.nameEn) : ''}
        wide
      >
        {selected ? (
          <div className="space-y-4">
            <p className="rounded-xl bg-white/5 p-3 text-[11px] leading-6 text-white/55">
              {fa ? selected.descriptionFa : selected.descriptionEn}
            </p>

            <div>
              <p className="label">{fa ? 'تاریخ' : 'Date'}</p>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {days.map((d) => (
                  <button
                    key={d.iso}
                    onClick={() => {
                      setDate(d.iso);
                      setSlot('');
                    }}
                    className={cn(
                      'min-w-[74px] shrink-0 rounded-xl border px-2 py-2 text-center transition',
                      date === d.iso ? 'border-lime/40 bg-lime/10 text-lime' : 'border-white/10 bg-white/[0.03] text-white/55'
                    )}
                  >
                    <span className="block text-[10px]">{fa ? d.dayFa : d.dayEn}</span>
                    <span className="block text-xs font-bold">{fa ? d.numFa : d.numEn}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={fa ? 'مدت' : 'Duration'}>
                <div className="flex flex-wrap gap-1.5">
                  {selected.durations.map((d) => (
                    <button
                      key={d}
                      onClick={() => setDuration(d)}
                      className={cn(
                        'rounded-lg border px-3 py-2 text-xs transition',
                        duration === d ? 'border-lime/40 bg-lime/10 text-lime' : 'border-white/10 bg-white/[0.03] text-white/55'
                      )}
                    >
                      {formatNumber(d, fa)} {fa ? 'دقیقه' : 'min'}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={fa ? 'متخصص' : 'Specialist'}>
                <Select value={specialistId} onChange={(e) => setSpecialistId(e.target.value)}>
                  <option value="">{fa ? 'بدون ترجیح' : 'No preference'}</option>
                  {specialists.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {fa ? sp.nameFa : sp.nameEn} — {fa ? sp.titleFa : sp.titleEn}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            {selected.category === 'carwash' ? (
              <Field label={fa ? 'نوع خودرو' : 'Vehicle type'}>
                <Select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                  <option value="sedan">{fa ? 'سدان' : 'Sedan'}</option>
                  <option value="suv">{fa ? 'شاسی‌بلند' : 'SUV'}</option>
                  <option value="pickup">{fa ? 'وانت' : 'Pickup'}</option>
                </Select>
              </Field>
            ) : null}

            <div>
              <p className="label">{fa ? 'ساعت خالی' : 'Available times'}</p>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                {slots.map((s) => (
                  <button
                    key={s.startTime}
                    disabled={s.full || s.specialistBusy}
                    onClick={() => setSlot(s.startTime)}
                    className={cn(
                      'rounded-lg border px-1 py-2 text-[11px] transition',
                      slot === s.startTime
                        ? 'border-lime bg-lime text-ink-950'
                        : s.full || s.specialistBusy
                          ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-white/20 line-through'
                          : 'border-white/10 bg-white/[0.03] text-white/60 hover:border-lime/30'
                    )}
                  >
                    {toPersianDigits(s.startTime, fa)}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[10px] text-white/35">
                {fa ? 'ساعت‌های خط‌خورده پر یا متخصص مشغول است.' : 'Struck times are full or the specialist is busy.'}
              </p>
            </div>

            {selected.requiresConsent && (selected.contraindicationsFa?.length || selected.contraindicationsEn?.length) ? (
              <div className="rounded-xl border border-warn/20 bg-warn/5 p-3">
                <p className="text-[11px] font-semibold text-warn">{fa ? 'چک‌لیست سلامت' : 'Health checklist'}</p>
                <ul className="mt-1 list-inside list-disc text-[10px] leading-5 text-white/45">
                  {(fa ? selected.contraindicationsFa : selected.contraindicationsEn)?.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <label className="mt-2 flex items-start gap-2 text-[11px] text-white/60">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 accent-lime"
                  />
                  {fa
                    ? 'هیچ‌کدام از موارد بالا را ندارم و قواعد ایمنی را می‌پذیرم.'
                    : 'I have none of the above and accept the safety rules.'}
                </label>
              </div>
            ) : null}

            <Field label={fa ? 'یادداشت (اختیاری)' : 'Note (optional)'}>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={fa ? 'مثلاً ترجیح اتاق آرام' : 'e.g. quiet room'} />
            </Field>

            <Field label={fa ? 'کد تخفیف (اختیاری)' : 'Discount code (optional)'}>
              <Input
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                placeholder="KEIVAN..."
                dir="ltr"
                className={cn(couponCheck && !couponCheck.ok && 'border-coral/50')}
              />
              {couponCheck ? (
                <p className={cn('mt-1 text-[10px]', couponCheck.ok ? 'text-lime' : 'text-coral')}>
                  {couponCheck.ok
                    ? fa
                      ? `تخفیف ${formatNumber(couponCheck.discount, fa)} تومان اعمال می‌شود.`
                      : `${couponCheck.discount.toLocaleString()} Toman discount applied.`
                    : fa
                      ? couponCheck.reasonFa
                      : couponCheck.reasonEn}
                </p>
              ) : null}
            </Field>

            <div className="flex flex-col gap-2 rounded-xl bg-white/[0.04] p-3 text-[11px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-1.5">
                <Clock className="size-3.5" /> {formatNumber(duration, fa)} {fa ? 'دقیقه' : 'min'}
                <span className="mx-1">·</span>
                <MapPin className="size-3.5" /> {selected ? (fa ? db.spaces.find((s) => s.id === selected.spaceId)?.nameFa : db.spaces.find((s) => s.id === selected.spaceId)?.nameEn) : ''}
              </span>
              <span className="flex items-center gap-1.5">
                <User className="size-3.5" /> {fa ? 'ظرفیت' : 'Capacity'} {formatNumber(selected.capacity, fa)}
              </span>
            </div>

            <div className="rounded-xl border border-lime/20 bg-lime/5 p-3 text-[11px]">
              <div className="flex items-center justify-between text-white/60">
                <span>{fa ? 'مبلغ خدمت' : 'Service price'}</span>
                <span>{formatNumber(basePrice, fa)} {fa ? 'تومان' : 'Toman'}</span>
              </div>
              {discountAmount > 0 ? (
                <div className="mt-1 flex items-center justify-between text-lime">
                  <span>{fa ? 'تخفیف' : 'Discount'}</span>
                  <span>− {formatNumber(discountAmount, fa)}</span>
                </div>
              ) : null}
              <div className="mt-1.5 flex items-center justify-between border-t border-white/10 pt-1.5 text-sm font-bold text-white">
                <span>{fa ? 'قابل پرداخت' : 'Total'}</span>
                <span>{formatNumber(totalPrice, fa)} {fa ? 'تومان' : 'Toman'}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setSelected(null)}>
                {fa ? 'انصراف' : 'Dismiss'}
              </Button>
              <Button onClick={submit}>
                <Check className="size-4" /> {fa ? 'ثبت رزرو' : 'Confirm booking'}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
