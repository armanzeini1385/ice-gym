import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { QRCodeSVG } from 'qrcode.react';
import { CalendarCheck, Clock, MapPin, QrCode, RefreshCw, ShieldCheck, Ticket, WalletCards } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { creditBalance, creditExpired, walletLines, walletTotals } from '@/lib/wallet';
import { formatDate, formatDateTime, formatNumber, toPersianDigits } from '@/lib/format';
import { buildVisitToken, parseVisitToken, todayReservation } from '@/lib/attendance';
import { Badge, Button, Card, EmptyState, PageHeader, StatCard } from '@/components/ui';
import type { WalletCredit } from '@/types';

export default function WalletPage() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const recordCheckIn = useDatabase((s) => s.recordCheckIn);
  const me = db.users.find((u) => u.id === db.currentUserId);
  const reservation = me ? todayReservation(db, me.id) : undefined;
  const [gpsConsent, setGpsConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [visitToken, setVisitToken] = useState<string | null>(null);
  const [tick, setTick] = useState(() => Date.now());

  const refreshToken = () => {
    setVisitToken(reservation ? buildVisitToken(reservation.id) : null);
    setTick(Date.now());
  };

  useEffect(() => {
    setVisitToken(reservation ? buildVisitToken(reservation.id) : null);
    setTick(Date.now());
  }, [reservation?.id]);

  useEffect(() => {
    const timer = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!me) return null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayBooking = db.reservations
    .filter(
      (r) =>
        r.userId === me.id &&
        r.date === todayKey &&
        ['confirmed', 'accepted', 'in_progress', 'pending'].includes(r.status)
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];

  const totals = walletTotals(db, me.id);
  const lines = walletLines(db, me.id);
  const credits = db.walletCredits
    .filter((c) => c.userId === me.id)
    .sort((a, b) => b.expiresAt.localeCompare(a.expiresAt));
  const transactions = db.walletTransactions
    .filter((t) => t.userId === me.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const token = visitToken ? parseVisitToken(visitToken, tick) : null;
  const remainingSec = token?.expiresAt ? Math.max(0, Math.ceil((token.expiresAt - tick) / 1000)) : 0;
  const tokenLive = token?.ok === true && remainingSec > 0;
  const countdown = `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(remainingSec % 60).padStart(2, '0')}`;

  const creditLabel = (credit: WalletCredit) => (fa ? credit.titleFa : credit.titleEn);

  const checkIn = () => {
    if (!gpsConsent) {
      toast(fa ? 'برای بررسی موقعیت، رضایت لازم است.' : 'Consent is required to check your location.', 'error');
      return;
    }
    if (!navigator.geolocation) {
      toast(fa ? 'مرورگر شما موقعیت مکانی را پشتیبانی نمی‌کند.' : 'Geolocation is not supported by this browser.', 'error');
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const result = recordCheckIn({
          userId: me.id,
          method: 'gps',
          position: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracyM: position.coords.accuracy
          }
        });
        setBusy(false);
        toast(fa ? result.messageFa : result.messageEn, result.ok ? (result.deducted ? 'success' : 'info') : 'error');
      },
      () => {
        setBusy(false);
        toast(fa ? 'دسترسی به موقعیت مکانی رد شد.' : 'Location access was denied.', 'error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={fa ? 'کیف جلسات و باشگاه' : 'Sessions wallet'}
        subtitle={
          fa
            ? 'اعتبار جلسات همه خدمات باشگاه در یک کیف؛ موجودی از روی تراکنش‌ها محاسبه می‌شود و هرگز ذخیره نمی‌شود.'
            : 'Credits for every club service in one wallet; balance is derived from transactions, never stored.'
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
        <StatCard label={fa ? 'اعتبارهای فعال' : 'Active credits'} value={formatNumber(credits.filter((c) => !creditExpired(c) && c.status !== 'expired').length, fa)} icon={<Ticket className="size-4" />} tone="lime" />
        <StatCard label={fa ? 'جلسات باقی‌مانده' : 'Sessions left'} value={formatNumber(totals.remaining, fa)} icon={<WalletCards className="size-4" />} tone="teal" />
        <StatCard label={fa ? 'مصرف‌شده' : 'Used'} value={formatNumber(totals.used, fa)} icon={<ShieldCheck className="size-4" />} tone="deep" />
        <StatCard label={fa ? 'رزرو امروز' : "Today's booking"} value={todayBooking ? toPersianDigits(todayBooking.startTime, fa) : '—'} icon={<CalendarCheck className="size-4" />} tone="amber" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card className="space-y-3">
          <p className="text-sm font-bold">{fa ? 'اعتبارهای جلسه' : 'Session credits'}</p>
          {credits.length === 0 ? (
            <EmptyState title={fa ? 'اعتباری ثبت نشده است' : 'No credits yet'} />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {credits.map((credit) => {
                const balance = creditBalance(db, credit.id);
                const expired = creditExpired(credit) || credit.status === 'expired';
                const used = credit.totalSessions - balance;
                const pct = Math.max(0, Math.min(100, (balance / credit.totalSessions) * 100));
                return (
                  <div key={credit.id} className="rounded-2xl border border-white/5 bg-white/[0.03] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-bold leading-5 text-white/75">{creditLabel(credit)}</p>
                      <Badge tone={expired ? 'coral' : credit.status === 'frozen' ? 'amber' : 'teal'}>
                        {expired ? (fa ? 'منقضی' : 'Expired') : credit.status === 'frozen' ? (fa ? 'فریز' : 'Frozen') : fa ? 'فعال' : 'Active'}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-end justify-between">
                      <span className="text-2xl font-extrabold text-lime">{formatNumber(balance, fa)}</span>
                      <span className="text-[9px] text-white/30">
                        {fa ? 'از' : 'of'} {formatNumber(credit.totalSessions, fa)} · {fa ? 'مصرف' : 'used'} {formatNumber(used, fa)}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <div className="h-full rounded-full bg-gradient-to-l from-lime to-teal" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-2 text-[9px] text-white/30">
                      {fa ? 'انقضا:' : 'Expires:'} {formatDate(credit.expiresAt, fa ? 'fa' : 'en')}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[9px] leading-4 text-white/25">{fa ? credit.rulesFa : credit.rulesEn}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="divider" />
          <p className="text-sm font-bold">{fa ? 'تاریخچه تراکنش‌ها' : 'Transaction history'}</p>
          {transactions.length === 0 ? (
            <p className="py-4 text-center text-[11px] text-white/35">{fa ? 'تراکنشی وجود ندارد.' : 'No transactions.'}</p>
          ) : (
            <div className="space-y-1">
              {transactions.slice(0, 14).map((tx) => {
                const credit = db.walletCredits.find((c) => c.id === tx.creditId);
                return (
                  <div key={tx.id} className="flex items-center justify-between rounded-lg bg-white/[0.02] px-2.5 py-2 text-[10px]">
                    <div className="min-w-0">
                      <p className="truncate text-white/60">{credit ? creditLabel(credit) : tx.creditId}</p>
                      <p className="text-[9px] text-white/25">
                        {tx.kind} · {formatDateTime(tx.at, fa ? 'fa' : 'en')}
                      </p>
                    </div>
                    <span className={tx.delta > 0 ? 'text-teal' : 'text-coral'}>
                      {tx.delta > 0 ? '+' : ''}
                      {toPersianDigits(tx.delta, fa)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <div className="order-first space-y-4 lg:order-none">
          {reservation ? (
            <Card className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <QrCode className="size-4 text-lime" /> {fa ? 'QR ورود زمان‌دار' : 'Timed entry QR'}
                </p>
                <Badge tone={tokenLive ? 'teal' : 'coral'}>
                  <Clock className="size-3" /> {tokenLive ? toPersianDigits(countdown, fa) : fa ? 'منقضی' : 'Expired'}
                </Badge>
              </div>
              <div className="mx-auto w-fit rounded-2xl bg-white p-3">
                {visitToken ? <QRCodeSVG value={visitToken} size={168} bgColor="#ffffff" fgColor="#061F30" /> : null}
              </div>
              <p className="text-center text-[11px] leading-6 text-white/45">
                {fa
                  ? `برای رزرو ${toPersianDigits(reservation.startTime, fa)} · ${reservation.code}؛ در پذیرش باشگاه اسکن کنید.`
                  : `For your ${reservation.startTime} booking · ${reservation.code}; scan it at club reception.`}
              </p>
              <Button className="w-full" variant="outline" onClick={refreshToken}>
                <RefreshCw className="size-4" /> {fa ? 'ساخت QR تازه' : 'Refresh QR'}
              </Button>
              {!tokenLive ? (
                <p className="text-center text-[10px] text-coral">
                  {fa ? 'این کد منقضی شده است؛ QR تازه بسازید.' : 'This code expired; generate a fresh QR.'}
                </p>
              ) : null}
            </Card>
          ) : null}

          <Card className="space-y-3">
            <p className="flex items-center gap-2 text-sm font-bold">
              <MapPin className="size-4 text-teal" /> {fa ? 'ثبت حضور با موقعیت مکانی' : 'Geofence check-in'}
            </p>
            <p className="text-[11px] leading-6 text-white/45">
              {fa
                ? 'موقعیت فقط سیگنال است و به‌تنهایی جلسه کسر نمی‌کند. کسر جلسه نیازمند تأیید ورود (QR یا پذیرش) است.'
                : 'Location is only a signal and never deducts alone. A session is consumed only after entry confirmation (QR or reception).'}
            </p>
            <label className="flex items-start gap-2 rounded-xl bg-white/[0.03] p-2.5 text-[10px] leading-5 text-white/50">
              <input type="checkbox" className="mt-0.5" checked={gpsConsent} onChange={(e) => setGpsConsent(e.target.checked)} />
              <span>
                {fa
                  ? 'رضایت می‌دهم موقعیت فعلی من فقط برای بررسی محدوده باشگاه در همین مرورگر خوانده شود.'
                  : 'I consent to reading my current location in this browser only to verify the club geofence.'}
              </span>
            </label>
            <Button className="w-full" variant="outline" onClick={checkIn} disabled={busy}>
              <MapPin className="size-4" /> {busy ? (fa ? 'در حال بررسی…' : 'Checking…') : fa ? 'بررسی موقعیت' : 'Check location'}
            </Button>
          </Card>

          <Card className="space-y-2">
            <p className="flex items-center gap-2 text-sm font-bold">
              <QrCode className="size-4 text-lime" /> {fa ? 'روش‌های تأیید ورود' : 'Entry verification'}
            </p>
            <ul className="space-y-1.5 text-[10px] leading-5 text-white/45">
              <li>{fa ? '• QR زمان‌دار: در پذیرش باشگاه اسکن می‌شود.' : '• Timed QR: scanned at club reception.'}</li>
              <li>{fa ? '• کیوسک ورودی: با کد ملی/موبایل.' : '• Entry kiosk: by phone or national ID.'}</li>
              <li>{fa ? '• پذیرش دستی: توسط کارشناس پذیرش با ثبت در لاگ.' : '• Manual reception: recorded by staff with audit log.'}</li>
              <li>{fa ? '• اسکن تکراری در همان رزرو، جلسه دوم کسر نمی‌کند.' : '• A repeat scan for the same booking never deducts twice.'}</li>
            </ul>
          </Card>

          {lines.length > 0 ? (
            <Card className="space-y-2">
              <p className="text-sm font-bold">{fa ? 'نوع اعتبارها' : 'Credit types'}</p>
              {lines.map((line) => (
                <div key={line.credit.id} className="flex items-center justify-between text-[10px] text-white/45">
                  <span>{creditLabel(line.credit)}</span>
                  <span className="text-lime">{formatNumber(line.remaining, fa)}</span>
                </div>
              ))}
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
