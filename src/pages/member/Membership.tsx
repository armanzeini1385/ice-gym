import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BadgeCheck,
  Car,
  Check,
  CreditCard,
  Crown,
  Download,
  Dumbbell,
  KeyRound,
  Lock,
  RefreshCw,
  Sparkles,
  Stamp,
  Utensils,
  Waves,
  Wallet
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { computeMembershipStatus } from '@/lib/selectors';
import {
  VIP_SERVICE_LABELS,
  activeLockerAssignment,
  activeMembershipFor,
  isUnlimited,
  lockerAvailable,
  membershipBalance,
  membershipUsed,
  planSessionsLabel,
  pricePerSession
} from '@/lib/membership';
import { creditBalance, creditExpired } from '@/lib/wallet';
import { downloadFile } from '@/lib/utils';
import { BrandMark } from '@/components/brand';
import { formatDate, formatDateTime, formatNumber, formatPriceToman, toPersianDigits } from '@/lib/format';
import { validateCoupon } from '@/lib/discounts';
import type { MembershipPlan, Payment } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressRing,
  Select,
  Tabs
} from '@/components/ui';
import { cn } from '@/lib/utils';

type PlanTab = 'standard' | 'coach_nutrition';
type HistoryTab = 'consumption' | 'renewals' | 'payments';

const SERVICE_ICONS: Record<string, ReactNode> = {
  carwash: <Car className="size-3.5" />,
  swimming: <Waves className="size-3.5" />,
  massage: <Sparkles className="size-3.5" />,
  towel: <Stamp className="size-3.5" />
};

export default function Membership() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const purchaseOrder = useDatabase((s) => s.purchaseMembershipOrder);
  const purchaseVipPackage = useDatabase((s) => s.purchaseVipPackage);
  const purchaseLockerUnit = useDatabase((s) => s.purchaseLockerUnit);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const membership = me ? activeMembershipFor(db, me.id) : undefined;
  const plan = db.membershipPlans.find((p) => p.id === membership?.planId);
  const status = membership ? computeMembershipStatus(membership) : 'expired';

  const [planTab, setPlanTab] = useState<PlanTab>('standard');
  const [historyTab, setHistoryTab] = useState<HistoryTab>('consumption');
  const [checkoutPlanId, setCheckoutPlanId] = useState<string | null>(null);
  const [addVip, setAddVip] = useState(false);
  const [lockerId, setLockerId] = useState('');
  const [method, setMethod] = useState<Payment['method']>('online');
  const [coupon, setCoupon] = useState('');
  const [invoice, setInvoice] = useState<Payment | null>(null);
  const [resultNotice, setResultNotice] = useState<string | null>(null);

  const myMembershipIds = useMemo(
    () => new Set(db.memberships.filter((m) => m.userId === me?.id).map((m) => m.id)),
    [db.memberships, me?.id]
  );
  const purchases = useMemo(
    () =>
      db.membershipPurchases
        .filter((p) => p.userId === me?.id)
        .sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt)),
    [db.membershipPurchases, me?.id]
  );
  const consumptions = useMemo(
    () =>
      db.membershipTransactions
        .filter((tx) => myMembershipIds.has(tx.membershipId) && tx.delta < 0)
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 30),
    [db.membershipTransactions, myMembershipIds]
  );
  const payments = useMemo(
    () =>
      db.payments
        .filter((p) => p.userId === me?.id)
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt)),
    [db.payments, me?.id]
  );

  const vipCredits = useMemo(
    () =>
      db.walletCredits
        .filter(
          (c) =>
            c.userId === me?.id &&
            ['carwash', 'swimming', 'massage'].includes(c.serviceType) &&
            !creditExpired(c)
        )
        .map((c) => ({ credit: c, remaining: creditBalance(db, c.id) })),
    [db, me?.id]
  );
  const locker = me ? activeLockerAssignment(db, me.id) : undefined;
  const lockerUnit = locker ? db.lockerUnits.find((l) => l.id === locker.lockerId) : undefined;
  const availableLockers = db.lockerUnits.filter((l) => lockerAvailable(db, l.id));
  const vipPackage = db.vipPackages.find((p) => p.active);
  const vipValidityDays = db.settings.vipValidityDays;

  if (!me) return null;

  const daysLeft = membership
    ? Math.max(0, Math.ceil((new Date(membership.endAt).getTime() - Date.now()) / 86400000))
    : 0;
  const unlimited = membership ? isUnlimited(membership) : false;
  const remaining = membership && !unlimited ? membershipBalance(db, membership.id) : null;
  const used = membership ? membershipUsed(db, membership.id) : 0;
  const purchasedSessions = membership
    ? db.membershipTransactions
        .filter((tx) => tx.membershipId === membership.id && tx.delta > 0)
        .reduce((sum, tx) => sum + tx.delta, 0)
    : 0;

  const statusLabel =
    status === 'active'
      ? t('membership.active')
      : status === 'expiring'
        ? t('membership.expiring')
        : status === 'frozen'
          ? t('membership.frozen')
          : t('membership.expired');

  const plans = db.membershipPlans
    .filter((p) => p.category === planTab)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const checkoutPlan = checkoutPlanId
    ? db.membershipPlans.find((p) => p.id === checkoutPlanId)
    : undefined;
  const couponCheck =
    checkoutPlan && checkoutPlan.price !== null && coupon.trim()
      ? validateCoupon(db, { code: coupon, amount: checkoutPlan.price, scope: 'membership', userId: me.id })
      : null;
  const discount = couponCheck?.ok ? couponCheck.discount : 0;
  const vipSelected = addVip && vipPackage && vipValidityDays ? vipPackage : undefined;
  const lockerSelected = lockerId ? db.lockerUnits.find((l) => l.id === lockerId) : undefined;
  const checkoutTotal =
    (checkoutPlan?.price ?? 0) +
    (vipSelected?.price ?? 0) +
    (lockerSelected ? db.settings.lockerPrice : 0) -
    discount;

  const openCheckout = (planId: string) => {
    setCheckoutPlanId(planId);
    setAddVip(false);
    setLockerId('');
    setCoupon('');
    setMethod('online');
  };

  const closeCheckout = () => {
    setCheckoutPlanId(null);
    setAddVip(false);
    setLockerId('');
    setCoupon('');
  };

  const confirmOrder = () => {
    if (!checkoutPlan) return;
    const result = purchaseOrder({
      userId: me.id,
      planId: checkoutPlan.id,
      method,
      couponCode: coupon.trim() || undefined,
      vipPackageId: vipSelected?.id,
      lockerId: lockerId || undefined
    });
    if (!result.ok) {
      toast(result.messageFa, 'error');
      return;
    }
    toast(result.messageFa, 'success');
    setResultNotice(fa ? result.messageFa : result.messageEn);
    closeCheckout();
  };

  const buyVipAlone = () => {
    if (!vipPackage) return;
    const result = purchaseVipPackage(me.id, vipPackage.id, 'online');
    toast(result.messageFa, result.ok ? 'success' : 'error');
  };

  const buyLockerAlone = () => {
    if (!lockerId) {
      toast(fa ? 'ابتدا یک کمد آزاد انتخاب کنید.' : 'Choose an available locker first.', 'error');
      return;
    }
    const result = purchaseLockerUnit(me.id, lockerId, 'online');
    toast(result.messageFa, result.ok ? 'success' : 'error');
    if (result.ok) setLockerId('');
  };

  const downloadInvoice = (payment: Payment) => {
    const lines = [
      fa ? 'فاکتور K1 GYM SPORT' : 'K1 GYM SPORT invoice',
      `${t('membership.invoiceNo')}: ${payment.invoiceNo}`,
      `${fa ? 'تاریخ' : 'Date'}: ${formatDate(payment.paidAt, fa ? 'fa' : 'en')}`,
      `${fa ? 'شرح' : 'Item'}: ${payment.titleFa}`,
      `${t('membership.amount')}: ${formatPriceToman(payment.amount, fa ? 'fa' : 'en')}`,
      `${t('membership.paymentMethod')}: ${payment.method}`,
      `${t('membership.status')}: ${payment.status}`,
      '',
      fa ? 'آدرس: شیراز، صدرا، مجموعه ورزشی کیوان' : 'Address: Keivan Sports Complex, Sadra, Shiraz',
      fa ? 'تلفن: ۰۹۱۷۳۳۹۰۰۳۲' : 'Phone: +98 917 339 0032'
    ];
    downloadFile(`k1-invoice-${payment.invoiceNo}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
    toast(t('membership.downloadInvoice'), 'success');
  };

  const planCard = (item: MembershipPlan) => {
    const perSession = pricePerSession(item);
    const purchasable = item.active && item.price !== null && item.price > 0;
    return (
      <div
        key={item.id}
        className={cn(
          'relative flex flex-col overflow-hidden rounded-2xl border p-4',
          item.popular
            ? 'border-lime/45 bg-lime/[0.05] shadow-brand'
            : 'border-white/10 bg-white/[0.02]',
          !purchasable && 'opacity-70'
        )}
      >
        {item.popular ? (
          <span className="absolute -top-2 right-3 rounded-full bg-lime px-2 py-0.5 text-[9px] font-bold text-ink-950">
            {fa ? 'پیشنهاد باشگاه' : 'Club pick'}
          </span>
        ) : null}
        <div className="flex items-center gap-1.5 text-[11px] text-white/40">
          {item.category === 'coach_nutrition' ? <Utensils className="size-3.5" /> : <Dumbbell className="size-3.5" />}
          {item.category === 'coach_nutrition'
            ? fa
              ? 'برنامه غذایی + مربی اختصاصی'
              : 'Nutrition + dedicated coach'
            : fa
              ? 'اشتراک استاندارد'
              : 'Standard membership'}
        </div>
        <p className="mt-1.5 text-sm font-bold">{fa ? item.nameFa : item.nameEn}</p>
        <p className="mt-2 text-xl font-extrabold text-lime">
          {item.price !== null ? formatPriceToman(item.price, fa ? 'fa' : 'en') : fa ? 'تعرفه به‌زودی' : 'Price pending'}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-white/40">
          <span>{planSessionsLabel(item, fa)}</span>
          {perSession !== null ? (
            <span>
              {fa ? 'هر جلسه' : 'per session'}: {formatPriceToman(perSession, fa ? 'fa' : 'en')}
            </span>
          ) : null}
        </div>
        <div className="mt-3 flex-1 space-y-1">
          {(fa ? item.featuresFa : item.featuresEn).map((feature) => (
            <p key={feature} className="flex items-start gap-1.5 text-[11px] leading-5 text-white/55">
              <Check className="mt-0.5 size-3.5 shrink-0 text-teal" /> {feature}
            </p>
          ))}
        </div>
        <Button
          size="sm"
          variant={item.popular ? 'primary' : 'outline'}
          className="mt-3 w-full"
          disabled={!purchasable}
          onClick={() => openCheckout(item.id)}
        >
          {purchasable ? t('membership.choosePlan') : fa ? 'تعرفه تعیین نشده' : 'Price not set'}
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={fa ? 'کیف اشتراک و خدمات' : 'Membership wallet'}
        title={t('membership.title')}
        subtitle={
          fa
            ? 'اشتراک، جلسات مصرف‌شده، اعتبار خدمات VIP و کمد اختصاصی را یک‌جا ببینید.'
            : 'See your subscription, consumed sessions, VIP service credits and private locker in one place.'
        }
      />

      {resultNotice ? (
        <div className="rounded-2xl border border-lime/25 bg-lime/10 px-4 py-3 text-xs text-lime">
          {resultNotice}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-lime/15 via-teal/10 to-transparent p-5">
          <div className="absolute -left-16 -top-20 size-56 rounded-full bg-lime/10 blur-3xl" />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] text-white/45">{t('membership.currentPlan')}</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight">
                {plan ? (fa ? plan.nameFa : plan.nameEn) : fa ? 'اشتراک فعالی ندارید' : 'No active plan'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {membership ? (
                  <>
                    <Badge tone={status === 'active' ? 'lime' : status === 'expiring' ? 'amber' : 'coral'}>{statusLabel}</Badge>
                    <Badge tone={unlimited ? 'teal' : 'neutral'}>
                      {unlimited ? (fa ? 'نامحدود' : 'Unlimited') : fa ? `${formatNumber(purchasedSessions, fa)} جلسه` : `${purchasedSessions} sessions`}
                    </Badge>
                    {plan?.category === 'coach_nutrition' ? (
                      <Badge tone="deep">{fa ? 'مربی + تغذیه' : 'Coach + nutrition'}</Badge>
                    ) : null}
                  </>
                ) : (
                  <Badge tone="coral">{fa ? 'خرید لازم است' : 'Purchase required'}</Badge>
                )}
              </div>
            </div>
            {membership ? (
              <div className="text-center">
                <ProgressRing
                  value={unlimited ? 100 : Math.min(100, Math.round((used / Math.max(1, purchasedSessions)) * 100))}
                  size={92}
                  stroke={9}
                  tone="rgb(var(--lime))"
                >
                  <span className="text-lg font-extrabold">{unlimited ? '∞' : formatNumber(Math.max(0, remaining ?? 0), fa)}</span>
                  <span className="text-[9px] text-white/45">{unlimited ? (fa ? 'نامحدود' : 'unlimited') : fa ? 'باقی‌مانده' : 'left'}</span>
                </ProgressRing>
              </div>
            ) : null}
          </div>

          <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              [t('membership.started'), membership ? formatDate(membership.startAt, fa ? 'fa' : 'en') : '—'],
              [t('membership.expires'), membership ? formatDate(membership.endAt, fa ? 'fa' : 'en') : '—'],
              [t('membership.daysLeft'), membership ? formatNumber(daysLeft, fa) : '—'],
              [fa ? 'مصرف‌شده' : 'Used', membership ? (unlimited ? (fa ? 'نامحدود' : 'Unlimited') : formatNumber(used, fa)) : '—']
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border border-white/10 bg-ink-950/20 p-2.5 text-center">
                <p className="text-[10px] text-white/35">{label}</p>
                <p className="mt-1 text-sm font-bold">{value}</p>
              </div>
            ))}
          </div>

          {membership && membership.status === 'expiring' ? (
            <p className="relative mt-3 rounded-xl border border-warn/25 bg-warn/10 px-3 py-2 text-[11px] text-warn">
              {t('membership.expiringDesc')}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <Crown className="size-4 text-teal" /> {fa ? 'اعتبار خدمات VIP' : 'VIP service credits'}
              </p>
              <Badge tone="deep">{formatNumber(vipCredits.length, fa)}</Badge>
            </div>
            {vipCredits.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-[11px] text-white/35">
                {fa
                  ? 'هنوز اعتبار استخر، ماساژ یا کارواش ندارید. پکیج ویژه پایین صفحه را ببینید.'
                  : 'No pool, massage or car-wash credit yet. See the VIP package below.'}
              </p>
            ) : (
              <div className="space-y-2">
                {vipCredits.map(({ credit, remaining: creditRemaining }) => {
                  const label = VIP_SERVICE_LABELS[credit.serviceType as 'carwash' | 'swimming' | 'massage'];
                  return (
                    <div key={credit.id} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-teal/15 p-1.5 text-teal">
                          {SERVICE_ICONS[credit.serviceType] ?? <Sparkles className="size-3.5" />}
                        </span>
                        <div>
                          <p className="text-[11px] font-semibold">{fa ? label?.fa ?? credit.titleFa : label?.en ?? credit.titleEn}</p>
                          <p className="text-[10px] text-white/30">
                            {fa ? 'اعتبار' : 'valid until'} {formatDate(credit.expiresAt, fa ? 'fa' : 'en')}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-extrabold text-teal">{formatNumber(creditRemaining, fa)}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-[10px] leading-5 text-white/30">
              {fa
                ? 'استفاده از استخر، ماساژ یا کارواش فقط از اعتبار همان خدمت کم می‌کند و جلسه تمرین را مصرف نمی‌کند.'
                : 'Using pool, massage or car wash only consumes that service credit and never a training session.'}
            </p>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <KeyRound className="size-4 text-teal" /> {fa ? 'کمد اختصاصی' : 'Private locker'}
              </p>
              <Badge tone={locker ? 'teal' : 'muted'}>{locker ? (fa ? 'فعال' : 'Active') : fa ? 'ندارد' : 'None'}</Badge>
            </div>
            {locker && lockerUnit ? (
              <div className="rounded-xl border border-teal/20 bg-teal/5 p-3 text-[11px] text-white/60">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-teal">{fa ? `کمد ${lockerUnit.number}` : `Locker ${lockerUnit.number}`}</span>
                  <span>{formatPriceToman(locker.pricePaid, fa ? 'fa' : 'en')}</span>
                </div>
                <p className="mt-1">
                  {fa ? 'تاریخ تخصیص' : 'Assigned'}: {formatDate(locker.assignedAt, fa ? 'fa' : 'en')}
                </p>
                <p className="mt-1 text-[10px] text-white/35">{db.settings.lockerCancellationNoteFa}</p>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-[11px] text-white/35">
                {fa ? 'کمد اختصاصی فعالی ندارید.' : 'You have no active private locker.'}
              </p>
            )}
          </Card>
        </div>
      </div>

      <Tabs
        tabs={[
          { key: 'consumption', label: fa ? 'تاریخچه مصرف جلسات' : 'Session consumption', count: consumptions.length },
          { key: 'renewals', label: fa ? 'تاریخچه خرید و تمدید' : 'Purchase history', count: purchases.length },
          { key: 'payments', label: t('membership.paymentHistory'), count: payments.length }
        ]}
        value={historyTab}
        onChange={(key) => setHistoryTab(key as HistoryTab)}
      />

      <Card className="space-y-2">
        {historyTab === 'consumption' ? (
          consumptions.length === 0 ? (
            <p className="py-8 text-center text-[11px] text-white/35">
              {fa ? 'هنوز جلسه‌ای از اشتراک کسر نشده است.' : 'No membership session has been consumed yet.'}
            </p>
          ) : (
            <div className="max-h-80 space-y-1.5 overflow-y-auto">
              {consumptions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                  <div>
                    <p className="text-[11px] text-white/65">{fa ? tx.noteFa : tx.noteEn}</p>
                    <p className="mt-0.5 text-[10px] text-white/30">{formatDateTime(tx.at, fa ? 'fa' : 'en')}</p>
                  </div>
                  <Badge tone="coral">{toPersianDigits(tx.delta, fa ? 'fa' : 'en')}</Badge>
                </div>
              ))}
            </div>
          )
        ) : historyTab === 'renewals' ? (
          purchases.length === 0 ? (
            <p className="py-8 text-center text-[11px] text-white/35">{t('membership.noPayments')}</p>
          ) : (
            <div className="max-h-80 space-y-1.5 overflow-y-auto">
              {purchases.map((purchase) => (
                <div key={purchase.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/70">
                      {purchase.purchaseKind === 'renewal' ? <RefreshCw className="size-3" /> : <BadgeCheck className="size-3" />}
                      {fa ? purchase.planNameFa : purchase.planNameEn}
                    </p>
                    <p className="mt-0.5 text-[10px] text-white/30">
                      {formatDate(purchase.purchasedAt, fa ? 'fa' : 'en')} — {purchase.sessions === null ? (fa ? 'نامحدود' : 'Unlimited') : planSessionsLabel({ sessions: purchase.sessions }, fa)}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-xs font-bold text-lime">{formatPriceToman(purchase.paidAmount, fa ? 'fa' : 'en')}</p>
                    {purchase.discount > 0 ? (
                      <p className="text-[10px] text-white/30">
                        {fa ? 'تخفیف' : 'Discount'}: {formatPriceToman(purchase.discount, fa ? 'fa' : 'en')}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : payments.length === 0 ? (
          <p className="py-8 text-center text-[11px] text-white/35">{t('membership.noPayments')}</p>
        ) : (
          <div className="max-h-80 space-y-1.5 overflow-y-auto">
            {payments.map((payment) => (
              <div key={payment.id} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                <div>
                  <p className="text-[11px] text-white/65">{payment.titleFa}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/30">
                    <Wallet className="size-3" />
                    {formatPriceToman(payment.amount, fa ? 'fa' : 'en')} · {payment.invoiceNo}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone={payment.status === 'paid' ? 'teal' : 'amber'}>
                    {payment.status === 'paid' ? t('membership.paid') : t('membership.pendingPayment')}
                  </Badge>
                  <button onClick={() => setInvoice(payment)} className="text-white/30 hover:text-lime" aria-label={t('membership.invoice')}>
                    <Download className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold">{fa ? 'خرید و تمدید اشتراک' : 'Buy or renew membership'}</p>
            <p className="mt-0.5 text-[11px] text-white/40">
              {fa
                ? 'قیمت خریدهای قبلی با تغییر تعرفه تغییر نمی‌کند؛ هر خرید نسخه خود را نگه می‌دارد.'
                : 'Past purchases keep their price; changing tariffs never alters them.'}
            </p>
          </div>
          <Tabs
            tabs={[
              { key: 'standard', label: fa ? 'استاندارد' : 'Standard' },
              { key: 'coach_nutrition', label: fa ? 'مربی + تغذیه' : 'Coach + nutrition' }
            ]}
            value={planTab}
            onChange={(key) => setPlanTab(key as PlanTab)}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{plans.map(planCard)}</div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="relative overflow-hidden space-y-3">
          <div className="absolute -right-10 -top-10 size-40 rounded-full bg-teal/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <Crown className="size-4 text-teal" /> {fa ? 'پکیج ویژه VIP' : 'VIP package'}
              </p>
              <p className="mt-0.5 text-[11px] text-white/40">
                {vipPackage ? (fa ? vipPackage.nameFa : vipPackage.nameEn) : fa ? 'پکیج فعالی وجود ندارد' : 'No active package'}
              </p>
            </div>
            {vipPackage ? (
              <p className="text-lg font-extrabold text-teal">{formatPriceToman(vipPackage.price, fa ? 'fa' : 'en')}</p>
            ) : null}
          </div>
          {vipPackage ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {vipPackage.items.map((item) => (
                  <span
                    key={item.serviceType}
                    className="inline-flex items-center gap-1 rounded-full border border-teal/25 bg-teal/10 px-2.5 py-1 text-[10px] text-teal"
                  >
                    {SERVICE_ICONS[item.serviceType]}
                    {item.serviceType === 'towel'
                      ? fa
                        ? 'حوله اختصاصی'
                        : 'Dedicated towel'
                      : `${fa ? VIP_SERVICE_LABELS[item.serviceType].fa : VIP_SERVICE_LABELS[item.serviceType].en} × ${toPersianDigits(item.sessions, fa ? 'fa' : 'en')}`}
                  </span>
                ))}
              </div>
              <p className={cn('text-[10px] leading-5', vipValidityDays ? 'text-white/35' : 'text-warn')}>
                {vipValidityDays
                  ? fa
                    ? `مدت اعتبار: ${toPersianDigits(vipValidityDays, 'fa')} روز از تاریخ خرید.`
                    : `Valid for ${vipValidityDays} days from purchase.`
                  : fa
                    ? 'مدت اعتبار هنوز توسط مدیریت تعیین نشده است؛ تا تعیین مدت، خرید این پکیج فعال نیست.'
                    : 'Validity is not set by the club yet; the package cannot be purchased until it is.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!vipValidityDays} onClick={buyVipAlone}>
                  <Crown className="size-4" /> {fa ? 'خرید پکیج ویژه' : 'Buy VIP package'}
                </Button>
                {vipValidityDays ? (
                  <Button size="sm" variant="ghost" onClick={() => { openCheckout(plans[0]?.id ?? ''); setAddVip(true); }}>
                    {fa ? 'افزودن به سفارش اشتراک' : 'Add to subscription order'}
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <Lock className="size-4 text-teal" /> {fa ? 'کمد اختصاصی' : 'Private locker'}
              </p>
              <p className="mt-0.5 text-[11px] text-white/40">
                {fa ? 'اجاره دائمی و مستقل از اشتراک ماهانه' : 'Permanent rental, separate from the monthly plan'}
              </p>
            </div>
            <p className="text-lg font-extrabold text-teal">{formatPriceToman(db.settings.lockerPrice, fa ? 'fa' : 'en')}</p>
          </div>
          <p className="text-[10px] leading-5 text-white/35">{db.settings.lockerCancellationNoteFa}</p>
          {locker && lockerUnit ? (
            <p className="rounded-xl border border-teal/20 bg-teal/5 px-3 py-2 text-[11px] text-teal">
              {fa ? `کمد شماره ${lockerUnit.number} به شما تخصیص یافته است.` : `Locker ${lockerUnit.number} is assigned to you.`}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={lockerId} onChange={(e) => setLockerId(e.target.value)} className="max-w-52">
                  <option value="">{fa ? 'انتخاب کمد آزاد' : 'Choose a free locker'}</option>
                  {availableLockers.map((unit) => (
                    <option key={unit.id} value={unit.id}>{unit.number}</option>
                  ))}
                </Select>
                <Button size="sm" onClick={buyLockerAlone} disabled={!lockerId}>
                  <KeyRound className="size-4" /> {fa ? 'تخصیص کمد' : 'Assign locker'}
                </Button>
              </div>
              <p className="text-[10px] text-white/30">
                {fa
                  ? `${toPersianDigits(availableLockers.length, 'fa')} کمد آزاد موجود است. هر کمد فقط به یک عضو تخصیص می‌یابد.`
                  : `${availableLockers.length} lockers are free. Each locker is assigned to one member only.`}
              </p>
            </>
          )}
        </Card>
      </div>

      {membership ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <div className="flex items-center gap-2 text-[11px] text-white/45">
            <Avatar name={fa ? me.nameFa : me.nameEn} size={30} />
            {fa ? 'برای تمدید، پلن مورد نظر را انتخاب کنید.' : 'Choose a plan to renew.'}
          </div>
          <Button size="sm" variant="outline" onClick={() => openCheckout(membership.planId)}>
            <RefreshCw className="size-4" /> {t('membership.renew')}
          </Button>
        </div>
      ) : (
        <EmptyState
          icon={<CreditCard />}
          title={fa ? 'هنوز اشتراک فعالی ندارید' : 'No active membership yet'}
          description={fa ? 'یکی از پلن‌های بالا را انتخاب کنید تا اشتراک و کیف جلسات شما فعال شود.' : 'Choose a plan above to activate your membership wallet.'}
        />
      )}

      <Modal
        open={Boolean(checkoutPlanId)}
        onClose={closeCheckout}
        title={fa ? 'تأیید سفارش' : 'Confirm order'}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={closeCheckout}>{fa ? 'انصراف' : 'Cancel'}</Button>
            <Button onClick={confirmOrder} disabled={!checkoutPlan}>
              <CreditCard className="size-4" /> {fa ? 'پرداخت و ثبت سفارش' : 'Pay & place order'}
            </Button>
          </>
        }
      >
        {checkoutPlan ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-lime/20 bg-lime/5 p-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">{fa ? checkoutPlan.nameFa : checkoutPlan.nameEn}</p>
                <p className="text-sm font-bold text-lime">
                  {checkoutPlan.price !== null ? formatPriceToman(checkoutPlan.price, fa ? 'fa' : 'en') : '—'}
                </p>
              </div>
              <p className="mt-1 text-[10px] text-white/40">
                {planSessionsLabel(checkoutPlan, fa)} •{' '}
                {checkoutPlan.category === 'coach_nutrition'
                  ? fa
                    ? 'مربی اختصاصی و برنامه غذایی'
                    : 'Dedicated coach and nutrition plan'
                  : fa
                    ? 'دسترسی استاندارد به باشگاه'
                    : 'Standard club access'}
              </p>
            </div>

            <div className="space-y-2">
              {vipPackage ? (
                <label className={cn('flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5', addVip ? 'border-teal/40 bg-teal/10' : 'border-white/10 bg-white/[0.02]', !vipValidityDays && 'cursor-not-allowed opacity-60')}>
                  <span className="flex items-center gap-2 text-[11px]">
                    <input
                      type="checkbox"
                      checked={addVip}
                      disabled={!vipValidityDays}
                      onChange={(e) => setAddVip(e.target.checked)}
                      className="accent-lime"
                    />
                    <Crown className="size-4 text-teal" />
                    {fa ? 'افزودن پکیج ویژه VIP' : 'Add VIP package'}
                  </span>
                  <span className="text-[11px] text-teal">
                    {vipValidityDays ? formatPriceToman(vipPackage.price, fa ? 'fa' : 'en') : fa ? 'اعتبار تعیین نشده' : 'Validity not set'}
                  </span>
                </label>
              ) : null}
              {!locker && availableLockers.length ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[11px]">
                      <Lock className="size-4 text-teal" />
                      {fa ? 'افزودن کمد اختصاصی' : 'Add private locker'}
                    </span>
                    <span className="text-[11px] text-teal">{formatPriceToman(db.settings.lockerPrice, fa ? 'fa' : 'en')}</span>
                  </div>
                  <Select value={lockerId} onChange={(e) => setLockerId(e.target.value)} className="mt-2 h-9 text-xs">
                    <option value="">{fa ? 'بدون کمد' : 'No locker'}</option>
                    {availableLockers.map((unit) => (
                      <option key={unit.id} value={unit.id}>{unit.number}</option>
                    ))}
                  </Select>
                </div>
              ) : null}
            </div>

            <div>
              <p className="mb-1.5 text-xs text-white/55">{t('membership.paymentMethod')}</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['online', fa ? 'آنلاین' : 'Online', <CreditCard className="size-4" />],
                    ['card', fa ? 'کارت‌خوان' : 'Card', <CreditCard className="size-4" />],
                    ['cash', fa ? 'نقدی' : 'Cash', <Wallet className="size-4" />]
                  ] as const
                ).map(([key, label, icon]) => (
                  <button
                    key={key}
                    onClick={() => setMethod(key)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px]',
                      method === key ? 'border-lime/40 bg-lime/10 text-lime' : 'border-white/10 text-white/45'
                    )}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs text-white/55">{fa ? 'کد تخفیف (اختیاری)' : 'Discount code (optional)'}</p>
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
            </div>

            <div className="space-y-1 rounded-xl border border-lime/20 bg-lime/5 p-3 text-[11px]">
              <div className="flex items-center justify-between text-white/60">
                <span>{fa ? 'اشتراک' : 'Membership'}</span>
                <span>{checkoutPlan.price !== null ? formatPriceToman(checkoutPlan.price, fa ? 'fa' : 'en') : '—'}</span>
              </div>
              {vipSelected ? (
                <div className="flex items-center justify-between text-teal">
                  <span>{fa ? 'پکیج ویژه' : 'VIP package'}</span>
                  <span>{formatPriceToman(vipSelected.price, fa ? 'fa' : 'en')}</span>
                </div>
              ) : null}
              {lockerSelected ? (
                <div className="flex items-center justify-between text-teal">
                  <span>{fa ? `کمد ${lockerSelected.number}` : `Locker ${lockerSelected.number}`}</span>
                  <span>{formatPriceToman(db.settings.lockerPrice, fa ? 'fa' : 'en')}</span>
                </div>
              ) : null}
              {discount > 0 ? (
                <div className="flex items-center justify-between text-lime">
                  <span>{fa ? 'تخفیف' : 'Discount'}</span>
                  <span>− {formatNumber(discount, fa)}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-white/10 pt-1.5 text-sm font-bold text-white">
                <span>{fa ? 'قابل پرداخت' : 'Total'}</span>
                <span>{formatPriceToman(Math.max(0, checkoutTotal), fa ? 'fa' : 'en')}</span>
              </div>
            </div>
            <p className="text-[10px] leading-5 text-white/35">
              {fa
                ? 'خرید اشتراک یک نسخه ثابت از تعرفه و مشخصات را ذخیره می‌کند؛ تغییرات بعدی تعرفه روی این خرید اثر ندارد.'
                : 'Each purchase stores a fixed snapshot of price and specs; later tariff changes do not affect it.'}
            </p>
          </div>
        ) : null}
      </Modal>

      <Modal open={Boolean(invoice)} onClose={() => setInvoice(null)} title={t('membership.invoice')}>
        {invoice ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 rounded-xl bg-white/5 p-3">
              <BrandMark height={34} />
              <span className="text-[10px] font-semibold text-white/45">{fa ? 'رسید K1 GYM SPORT' : 'K1 GYM SPORT receipt'}</span>
            </div>
            <div className="space-y-1.5 rounded-xl bg-white/5 p-3 text-xs">
              <div className="flex justify-between"><span className="text-white/40">{t('membership.invoiceNo')}</span><span dir="ltr">{invoice.invoiceNo}</span></div>
              <div className="flex justify-between"><span className="text-white/40">{t('membership.amount')}</span><span>{formatPriceToman(invoice.amount, fa ? 'fa' : 'en')}</span></div>
              <div className="flex justify-between"><span className="text-white/40">{t('membership.paymentMethod')}</span><span>{invoice.method}</span></div>
              <div className="flex justify-between"><span className="text-white/40">{t('membership.status')}</span><span>{invoice.status}</span></div>
              <div className="flex justify-between"><span className="text-white/40">{t('membership.started')}</span><span>{formatDate(invoice.paidAt, fa ? 'fa' : 'en')}</span></div>
            </div>
            <Button className="w-full" onClick={() => downloadInvoice(invoice)}>
              <Download className="size-4" /> {t('membership.downloadInvoice')}
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
