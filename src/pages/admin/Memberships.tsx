import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BadgeCheck,
  Crown,
  KeyRound,
  Lock,
  PencilLine,
  Plus,
  RefreshCw,
  Stamp,
  Trash2,
  TrendingUp,
  UserCheck
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import {
  VIP_SERVICE_LABELS,
  lockerAvailable,
  membershipBalance,
  membershipUsed,
  planSessionsLabel,
  pricePerSession
} from '@/lib/membership';
import { formatDate, formatDateTime, formatNumber, formatPriceToman } from '@/lib/format';
import type { LockerUnit, MembershipPlan, VipPackage } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs
} from '@/components/ui';
import { cn } from '@/lib/utils';

type TabKey = 'plans' | 'vip' | 'lockers' | 'reports';

const emptyPlan = (): MembershipPlan => ({
  id: `plan-custom-${Date.now()}`,
  nameFa: '',
  nameEn: '',
  category: 'standard',
  sessions: 10,
  price: null,
  durationDays: 30,
  featuresFa: [],
  featuresEn: [],
  active: true,
  sortOrder: 99
});

export default function AdminMemberships() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const saveMembershipPlan = useDatabase((s) => s.saveMembershipPlan);
  const toggleMembershipPlan = useDatabase((s) => s.toggleMembershipPlan);
  const saveVipPackage = useDatabase((s) => s.saveVipPackage);
  const saveLockerUnit = useDatabase((s) => s.saveLockerUnit);
  const assignLockerToMember = useDatabase((s) => s.assignLockerToMember);
  const releaseLocker = useDatabase((s) => s.releaseLocker);
  const markTowelDelivered = useDatabase((s) => s.markTowelDelivered);
  const updateSettings = useDatabase((s) => s.updateSettings);

  const actorId = db.currentUserId ?? 'u-admin';

  const [tab, setTab] = useState<TabKey>('plans');
  const [planDraft, setPlanDraft] = useState<MembershipPlan | null>(null);
  const [newPlan, setNewPlan] = useState<MembershipPlan | null>(null);
  const [vipDraft, setVipDraft] = useState<VipPackage | null>(null);
  const [validityInput, setValidityInput] = useState(String(db.settings.vipValidityDays ?? ''));
  const [newLockerNumber, setNewLockerNumber] = useState('');
  const [assignLockerId, setAssignLockerId] = useState('');
  const [assignUserId, setAssignUserId] = useState('');

  const members = db.users.filter((u) => u.role === 'member');
  const plans = [...db.membershipPlans].sort((a, b) => a.sortOrder - b.sortOrder);
  const vipPackage = db.vipPackages[0];
  const lockerAssignments = [...db.lockerAssignments].sort((a, b) => b.assignedAt.localeCompare(a.assignedAt));
  const activeAssignments = lockerAssignments.filter((a) => a.active);
  const availableLockers = db.lockerUnits.filter((l) => lockerAvailable(db, l.id));

  const report = useMemo(() => {
    const planRows = plans.map((plan) => {
      const rows = db.membershipPurchases.filter((p) => p.planId === plan.id);
      return {
        plan,
        count: rows.length,
        revenue: rows.reduce((sum, p) => sum + p.paidAmount, 0),
        sessionsSold: rows.reduce((sum, p) => sum + (p.sessions ?? 0), 0)
      };
    });
    const membershipRevenue = db.membershipPurchases.reduce((sum, p) => sum + p.paidAmount, 0);
    const vipRevenue = db.vipPurchases.reduce((sum, p) => sum + p.pricePaid, 0);
    const lockerRevenue = db.lockerAssignments.reduce((sum, a) => sum + a.pricePaid, 0);
    const consumed = db.membershipTransactions
      .filter((tx) => tx.delta < 0)
      .reduce((sum, tx) => sum + Math.abs(tx.delta), 0);
    const perMember = members
      .map((member) => ({
        member,
        used: db.memberships
          .filter((m) => m.userId === member.id)
          .reduce((sum, m) => sum + membershipUsed(db, m.id), 0),
        active: db.memberships.find((m) => m.userId === member.id && new Date(m.endAt).getTime() >= Date.now())
      }))
      .sort((a, b) => b.used - a.used)
      .slice(0, 10);
    return { planRows, membershipRevenue, vipRevenue, lockerRevenue, consumed, perMember };
  }, [db, plans, members]);

  const savePlan = () => {
    if (!planDraft) return;
    if (!planDraft.nameFa.trim() || planDraft.nameEn.trim() === '') {
      toast(fa ? 'نام فارسی و لاتین پلن الزامی است.' : 'Persian and English plan names are required.', 'error');
      return;
    }
    saveMembershipPlan(planDraft, actorId);
    toast(fa ? 'پلن ذخیره شد. تغییر تعرفه فقط روی خریدهای بعدی اثر دارد.' : 'Plan saved. Tariff changes only affect future purchases.', 'success');
    setPlanDraft(null);
    setNewPlan(null);
  };

  const saveVip = () => {
    if (!vipDraft) return;
    saveVipPackage(vipDraft, actorId);
    toast(fa ? 'پکیج ویژه ذخیره شد.' : 'VIP package saved.', 'success');
    setVipDraft(null);
  };

  const saveValidity = () => {
    const parsed = validityInput.trim() === '' ? null : Number(validityInput);
    if (parsed !== null && (!Number.isFinite(parsed) || parsed <= 0)) {
      toast(fa ? 'مدت اعتبار باید عددی مثبت باشد.' : 'Validity must be a positive number.', 'error');
      return;
    }
    updateSettings({ vipValidityDays: parsed });
    toast(
      parsed === null
        ? fa
          ? 'مدت اعتبار پکیج ویژه خالی شد؛ خرید پکیج غیرفعال می‌شود.'
          : 'VIP validity cleared; the package cannot be purchased.'
        : fa
          ? 'مدت اعتبار پکیج ویژه ذخیره شد.'
          : 'VIP validity saved.',
      'success'
    );
  };

  const addLocker = () => {
    const number = newLockerNumber.trim();
    if (!number) {
      toast(fa ? 'شماره کمد را وارد کنید.' : 'Enter a locker number.', 'error');
      return;
    }
    if (db.lockerUnits.some((l) => l.number.toLowerCase() === number.toLowerCase())) {
      toast(fa ? 'این شماره کمد قبلاً ثبت شده است.' : 'This locker number already exists.', 'error');
      return;
    }
    const unit: LockerUnit = {
      id: `locker-${Date.now()}`,
      number,
      status: 'available',
      active: true
    };
    saveLockerUnit(unit, actorId);
    setNewLockerNumber('');
    toast(fa ? 'کمد اضافه شد.' : 'Locker added.', 'success');
  };

  const toggleLockerStatus = (unit: LockerUnit) => {
    if (unit.status === 'assigned') return;
    saveLockerUnit({ ...unit, status: unit.status === 'maintenance' ? 'available' : 'maintenance' }, actorId);
  };

  const doAssign = () => {
    if (!assignLockerId || !assignUserId) {
      toast(fa ? 'کمد و عضو را انتخاب کنید.' : 'Choose a locker and a member.', 'error');
      return;
    }
    const result = assignLockerToMember(assignLockerId, assignUserId, actorId);
    toast(result.messageFa, result.ok ? 'success' : 'error');
    if (result.ok) {
      setAssignLockerId('');
      setAssignUserId('');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={fa ? 'تعرفه‌ها، پکیج ویژه و کمدها' : 'Tariffs, VIP and lockers'}
        title={fa ? 'مدیریت اشتراک و خدمات' : 'Membership & services admin'}
        subtitle={
          fa
            ? 'تعرفه‌ها، پکیج VIP، کمدهای اختصاصی و گزارش فروش و مصرف جلسات را مدیریت کنید.'
            : 'Manage tariffs, the VIP package, private lockers, and sales/consumption reports.'
        }
      />

      <Tabs
        tabs={[
          { key: 'plans', label: fa ? 'تعرفه‌ها' : 'Tariffs', count: plans.length },
          { key: 'vip', label: fa ? 'پکیج ویژه' : 'VIP package' },
          { key: 'lockers', label: fa ? 'کمدها' : 'Lockers', count: db.lockerUnits.length },
          { key: 'reports', label: fa ? 'فروش و مصرف' : 'Sales & usage' }
        ]}
        value={tab}
        onChange={(key) => setTab(key as TabKey)}
      />

      {tab === 'plans' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-white/40">
              {fa
                ? 'تغییر قیمت فقط روی خریدهای بعدی اثر دارد؛ هر خرید نسخه ثابت خود را نگه می‌دارد.'
                : 'Price changes only affect future purchases; every purchase keeps its own snapshot.'}
            </p>
            <Button size="sm" onClick={() => setNewPlan(emptyPlan())}>
              <Plus className="size-4" /> {fa ? 'پلن جدید' : 'New plan'}
            </Button>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {plans.map((plan) => (
              <Card key={plan.id} className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{fa ? plan.nameFa : plan.nameEn}</p>
                    <p className="mt-0.5 text-[10px] text-white/35">
                      {plan.category === 'coach_nutrition' ? (fa ? 'مربی + تغذیه' : 'Coach + nutrition') : fa ? 'استاندارد' : 'Standard'} •{' '}
                      {planSessionsLabel(plan, fa)} • {formatNumber(plan.durationDays, fa)} {fa ? 'روز' : 'days'}
                    </p>
                  </div>
                  <Badge tone={plan.active ? 'teal' : 'muted'}>{plan.active ? (fa ? 'فعال' : 'Active') : fa ? 'غیرفعال' : 'Inactive'}</Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-lg font-extrabold text-lime">
                      {plan.price !== null ? formatPriceToman(plan.price, fa ? 'fa' : 'en') : fa ? 'تعرفه ثبت نشده' : 'Price pending'}
                    </p>
                    {pricePerSession(plan) !== null ? (
                      <p className="text-[10px] text-white/30">
                        {fa ? 'هر جلسه' : 'per session'}: {formatPriceToman(pricePerSession(plan)!, fa ? 'fa' : 'en')}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => setPlanDraft({ ...plan })}>
                      <PencilLine className="size-3.5" /> {fa ? 'ویرایش' : 'Edit'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleMembershipPlan(plan.id, !plan.active, actorId)}
                    >
                      {plan.active ? fa ? 'غیرفعال کردن' : 'Deactivate' : fa ? 'فعال کردن' : 'Activate'}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{fa ? 'تاریخچه تغییر تعرفه' : 'Pricing history'}</p>
            {db.pricingHistory.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-white/30">{fa ? 'تغییری ثبت نشده است.' : 'No price change recorded yet.'}</p>
            ) : (
              <div className="max-h-56 space-y-1 overflow-y-auto">
                {db.pricingHistory.map((entry) => {
                  const p = db.membershipPlans.find((x) => x.id === entry.planId);
                  return (
                    <div key={entry.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-[11px]">
                      <span className="text-white/60">{p ? (fa ? p.nameFa : p.nameEn) : entry.planId}</span>
                      <span className="text-white/40">
                        {entry.oldPrice !== null ? formatPriceToman(entry.oldPrice, fa ? 'fa' : 'en') : '—'} →{' '}
                        {entry.newPrice !== null ? formatPriceToman(entry.newPrice, fa ? 'fa' : 'en') : '—'}
                      </span>
                      <span className="text-white/30">{formatDate(entry.at, fa ? 'fa' : 'en')}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </>
      ) : null}

      {tab === 'vip' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <Crown className="size-4 text-teal" /> {fa ? 'پکیج ویژه VIP' : 'VIP package'}
              </p>
              {vipPackage ? (
                <Badge tone={vipPackage.active ? 'deep' : 'muted'}>
                  {vipPackage.active ? (fa ? 'فعال' : 'Active') : fa ? 'غیرفعال' : 'Inactive'}
                </Badge>
              ) : null}
            </div>
            {vipPackage ? (
              <>
                <p className="text-lg font-extrabold text-teal">{formatPriceToman(vipPackage.price, fa ? 'fa' : 'en')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {vipPackage.items.map((item) => (
                    <span key={item.serviceType} className="rounded-full border border-teal/25 bg-teal/10 px-2.5 py-1 text-[10px] text-teal">
                      {item.serviceType === 'towel'
                        ? fa ? 'حوله اختصاصی' : 'Dedicated towel'
                        : `${fa ? VIP_SERVICE_LABELS[item.serviceType].fa : VIP_SERVICE_LABELS[item.serviceType].en} × ${formatNumber(item.sessions, fa)}`}
                    </span>
                  ))}
                </div>
                <Button size="sm" variant="outline" onClick={() => setVipDraft({ ...vipPackage, items: vipPackage.items.map((i) => ({ ...i })) })}>
                  <PencilLine className="size-3.5" /> {fa ? 'ویرایش پکیج و اعتبارها' : 'Edit package & credits'}
                </Button>
              </>
            ) : (
              <p className="text-[11px] text-white/35">{fa ? 'پکیجی ثبت نشده است.' : 'No package yet.'}</p>
            )}

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <Field
                label={fa ? 'مدت اعتبار پکیج (روز)' : 'Package validity (days)'}
                hint={
                  fa
                    ? 'تا زمانی که این مقدار تعیین نشود، خرید پکیج ویژه غیرفعال است و هیچ مقدار فرضی جای آن قرار نمی‌گیرد.'
                    : 'Until this value is set, the VIP package cannot be purchased and no assumed value is used.'
                }
              >
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={1}
                    value={validityInput}
                    onChange={(e) => setValidityInput(e.target.value)}
                    placeholder={fa ? 'مثلاً ۹۰' : 'e.g. 90'}
                    dir="ltr"
                  />
                  <Button size="sm" onClick={saveValidity}>
                    {fa ? 'ذخیره' : 'Save'}
                  </Button>
                </div>
              </Field>
              <p className={cn('mt-2 text-[10px]', db.settings.vipValidityDays ? 'text-teal' : 'text-warn')}>
                {db.settings.vipValidityDays
                  ? fa
                    ? `اعتبار فعلی: ${formatNumber(db.settings.vipValidityDays, fa)} روز از تاریخ خرید.`
                    : `Current validity: ${db.settings.vipValidityDays} days from purchase.`
                  : fa
                    ? 'وضعیت: تعیین‌نشده — خرید پکیج مسدود است.'
                    : 'Status: not set — purchases are blocked.'}
              </p>
            </div>
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{fa ? 'خریدهای پکیج ویژه' : 'VIP purchases'}</p>
            {db.vipPurchases.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-white/30">{fa ? 'هنوز خریدی ثبت نشده است.' : 'No purchase yet.'}</p>
            ) : (
              <div className="max-h-80 space-y-1.5 overflow-y-auto">
                {db.vipPurchases.map((purchase) => {
                  const buyer = db.users.find((u) => u.id === purchase.userId);
                  const pkg = db.vipPackages.find((p) => p.id === purchase.packageId);
                  return (
                    <div key={purchase.id} className="rounded-xl bg-white/5 px-3 py-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[11px] text-white/65">
                          <Avatar name={buyer ? (fa ? buyer.nameFa : buyer.nameEn) : '?'} size={22} />
                          {buyer ? (fa ? buyer.nameFa : buyer.nameEn) : purchase.userId}
                        </span>
                        <span className="text-[11px] font-bold text-teal">{formatPriceToman(purchase.pricePaid, fa ? 'fa' : 'en')}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[10px] text-white/35">
                        <span>
                          {pkg ? (fa ? pkg.nameFa : pkg.nameEn) : purchase.packageId} •{' '}
                          {purchase.expiresAt ? (fa ? 'تا' : 'until') + ' ' + formatDate(purchase.expiresAt, fa ? 'fa' : 'en') : fa ? 'بدون انقضا' : 'no expiry'}
                        </span>
                        <button
                          onClick={() => markTowelDelivered(purchase.id, !purchase.towelDelivered, actorId)}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5',
                            purchase.towelDelivered ? 'border-teal/30 bg-teal/10 text-teal' : 'border-white/15 text-white/45'
                          )}
                        >
                          <Stamp className="size-3" /> {purchase.towelDelivered ? (fa ? 'حوله تحویل شد' : 'Towel delivered') : fa ? 'حوله تحویل نشده' : 'Towel pending'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      ) : null}

      {tab === 'lockers' ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label={fa ? 'کمدهای آزاد' : 'Free lockers'} value={formatNumber(availableLockers.length, fa)} tone="teal" icon={<Lock className="size-4" />} />
            <StatCard label={fa ? 'کمدهای تخصیص‌یافته' : 'Assigned lockers'} value={formatNumber(activeAssignments.length, fa)} tone="lime" icon={<UserCheck className="size-4" />} />
            <StatCard label={fa ? 'هزینه کمد' : 'Locker price'} value={formatPriceToman(db.settings.lockerPrice, fa ? 'fa' : 'en')} tone="deep" icon={<KeyRound className="size-4" />} />
          </div>

          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold">{fa ? 'مدیریت کمدها' : 'Locker units'}</p>
              <div className="flex items-center gap-2">
                <Input
                  value={newLockerNumber}
                  onChange={(e) => setNewLockerNumber(e.target.value)}
                  placeholder={fa ? 'شماره کمد جدید' : 'New locker no.'}
                  className="h-9 w-36 text-xs"
                  dir="ltr"
                />
                <Button size="sm" variant="outline" onClick={addLocker}>
                  <Plus className="size-4" /> {fa ? 'افزودن' : 'Add'}
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {db.lockerUnits.map((unit) => {
                const holder = db.lockerAssignments.find((a) => a.lockerId === unit.id && a.active);
                const holderUser = holder ? db.users.find((u) => u.id === holder.userId) : undefined;
                return (
                  <button
                    key={unit.id}
                    onClick={() => toggleLockerStatus(unit)}
                    disabled={unit.status === 'assigned'}
                    className={cn(
                      'rounded-xl border p-2.5 text-start text-[11px] transition',
                      unit.status === 'available' && 'border-teal/25 bg-teal/5 text-teal hover:bg-teal/10',
                      unit.status === 'assigned' && 'border-lime/25 bg-lime/5 text-lime',
                      unit.status === 'maintenance' && 'border-warn/25 bg-warn/5 text-warn'
                    )}
                  >
                    <p className="font-bold">{unit.number}</p>
                    <p className="mt-0.5 text-[9px] opacity-80">
                      {unit.status === 'available' ? (fa ? 'آزاد' : 'Free') : unit.status === 'assigned' ? (holderUser ? (fa ? holderUser.nameFa : holderUser.nameEn) : fa ? 'تخصیص‌یافته' : 'Assigned') : fa ? 'تعمیرات' : 'Maintenance'}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-white/30">
              {fa
                ? 'با کلیک روی کمد آزاد آن را به تعمیرات ببرید؛ کمد تخصیص‌یافته تا آزادسازی قابل تغییر نیست.'
                : 'Click a free locker to mark maintenance; assigned lockers cannot change until released.'}
            </p>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-3">
              <p className="text-sm font-bold">{fa ? 'تخصیص کمد به عضو' : 'Assign a locker'}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label={fa ? 'کمد آزاد' : 'Free locker'}>
                  <Select value={assignLockerId} onChange={(e) => setAssignLockerId(e.target.value)}>
                    <option value="">{fa ? 'انتخاب کمد' : 'Choose locker'}</option>
                    {availableLockers.map((unit) => (
                      <option key={unit.id} value={unit.id}>{unit.number}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={fa ? 'عضو' : 'Member'}>
                  <Select value={assignUserId} onChange={(e) => setAssignUserId(e.target.value)}>
                    <option value="">{fa ? 'انتخاب عضو' : 'Choose member'}</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>{fa ? member.nameFa : member.nameEn}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Button size="sm" onClick={doAssign} disabled={!assignLockerId || !assignUserId}>
                <KeyRound className="size-4" /> {fa ? 'تخصیص و ثبت پرداخت' : 'Assign & record payment'}
              </Button>
              <p className="text-[10px] text-white/30">
                {fa ? 'هر کمد فقط به یک عضو تخصیص می‌یابد و مبلغ کمد در فاکتور ثبت می‌شود.' : 'A locker is assigned to one member only and its fee is recorded.'}
              </p>
            </Card>

            <Card className="space-y-2">
              <p className="text-sm font-bold">{fa ? 'تخصیص‌های فعال' : 'Active assignments'}</p>
              {activeAssignments.length === 0 ? (
                <p className="py-6 text-center text-[11px] text-white/30">{fa ? 'تخصیص فعالی وجود ندارد.' : 'No active assignment.'}</p>
              ) : (
                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {activeAssignments.map((assignment) => {
                    const unit = db.lockerUnits.find((l) => l.id === assignment.lockerId);
                    const member = db.users.find((u) => u.id === assignment.userId);
                    return (
                      <div key={assignment.id} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                        <div>
                          <p className="text-[11px] font-semibold text-white/70">
                            {unit ? (fa ? `کمد ${unit.number}` : `Locker ${unit.number}`) : assignment.lockerId} — {member ? (fa ? member.nameFa : member.nameEn) : assignment.userId}
                          </p>
                          <p className="text-[10px] text-white/30">
                            {formatDate(assignment.assignedAt, fa ? 'fa' : 'en')} • {formatPriceToman(assignment.pricePaid, fa ? 'fa' : 'en')}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            releaseLocker(assignment.id, actorId, fa ? 'آزادسازی توسط مدیریت' : 'Released by admin');
                            toast(fa ? 'کمد آزاد شد.' : 'Locker released.', 'success');
                          }}
                        >
                          <Trash2 className="size-3.5" /> {fa ? 'آزادسازی' : 'Release'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : null}

      {tab === 'reports' ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={fa ? 'فروش اشتراک' : 'Membership sales'} value={formatPriceToman(report.membershipRevenue, fa ? 'fa' : 'en')} tone="lime" icon={<TrendingUp className="size-4" />} />
            <StatCard label={fa ? 'فروش پکیج ویژه' : 'VIP sales'} value={formatPriceToman(report.vipRevenue, fa ? 'fa' : 'en')} tone="deep" icon={<Crown className="size-4" />} />
            <StatCard label={fa ? 'درآمد کمدها' : 'Locker revenue'} value={formatPriceToman(report.lockerRevenue, fa ? 'fa' : 'en')} tone="teal" icon={<Lock className="size-4" />} />
            <StatCard label={fa ? 'جلسات مصرف‌شده' : 'Sessions consumed'} value={formatNumber(report.consumed, fa)} tone="coral" icon={<RefreshCw className="size-4" />} />
          </div>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{fa ? 'فروش به تفکیک پلن' : 'Sales by plan'}</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-right text-[11px]">
                <thead className="text-[10px] text-white/35">
                  <tr>
                    <th className="px-3 py-2 font-medium">{fa ? 'پلن' : 'Plan'}</th>
                    <th className="px-3 py-2 font-medium">{fa ? 'تعداد فروش' : 'Sales'}</th>
                    <th className="px-3 py-2 font-medium">{fa ? 'جلسات فروخته‌شده' : 'Sessions sold'}</th>
                    <th className="px-3 py-2 font-medium">{fa ? 'درآمد' : 'Revenue'}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.planRows.map((row) => (
                    <tr key={row.plan.id} className="border-t border-white/5">
                      <td className="px-3 py-2 text-white/65">{fa ? row.plan.nameFa : row.plan.nameEn}</td>
                      <td className="px-3 py-2 text-white/50">{formatNumber(row.count, fa)}</td>
                      <td className="px-3 py-2 text-white/50">
                        {row.plan.sessions === null ? (fa ? 'نامحدود' : 'Unlimited') : formatNumber(row.sessionsSold, fa)}
                      </td>
                      <td className="px-3 py-2 font-semibold text-lime">{formatPriceToman(row.revenue, fa ? 'fa' : 'en')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{fa ? 'مصرف جلسات اعضا' : 'Member consumption'}</p>
            {report.perMember.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-white/30">{fa ? 'داده‌ای موجود نیست.' : 'No data.'}</p>
            ) : (
              <div className="space-y-1.5">
                {report.perMember.map(({ member, used, active }) => {
                  const balance = active ? membershipBalance(db, active.id) : null;
                  return (
                    <div key={member.id} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                      <span className="flex items-center gap-2 text-[11px] text-white/65">
                        <Avatar name={fa ? member.nameFa : member.nameEn} size={24} />
                        {fa ? member.nameFa : member.nameEn}
                      </span>
                      <span className="flex items-center gap-3 text-[10px] text-white/40">
                        <span>{fa ? 'مصرف' : 'used'}: {formatNumber(used, fa)}</span>
                        <span>{fa ? 'باقی‌مانده' : 'left'}: {active ? (active.sessionsTotal === null ? (fa ? 'نامحدود' : 'Unlimited') : formatNumber(Math.max(0, balance ?? 0), fa)) : fa ? 'بدون اشتراک' : 'none'}</span>
                        <Badge tone={active ? 'teal' : 'coral'}>{active ? (fa ? 'فعال' : 'active') : fa ? 'غیرفعال' : 'inactive'}</Badge>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{fa ? 'آخرین مصرف‌ها' : 'Recent consumption'}</p>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {db.membershipTransactions
                .filter((tx) => tx.delta < 0)
                .sort((a, b) => b.at.localeCompare(a.at))
                .slice(0, 20)
                .map((tx) => {
                  const member = db.users.find((u) => u.id === tx.userId);
                  return (
                    <div key={tx.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-1.5 text-[10px]">
                      <span className="text-white/55">{member ? (fa ? member.nameFa : member.nameEn) : tx.userId}</span>
                      <span className="text-white/30">{fa ? tx.noteFa : tx.noteEn}</span>
                      <span className="text-white/30">{formatDateTime(tx.at, fa ? 'fa' : 'en')}</span>
                    </div>
                  );
                })}
            </div>
          </Card>
        </div>
      ) : null}

      <Modal
        open={Boolean(planDraft || newPlan)}
        onClose={() => { setPlanDraft(null); setNewPlan(null); }}
        title={newPlan ? (fa ? 'پلن جدید' : 'New plan') : fa ? 'ویرایش پلن' : 'Edit plan'}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={() => { setPlanDraft(null); setNewPlan(null); }}>{fa ? 'انصراف' : 'Cancel'}</Button>
            <Button onClick={savePlan}><BadgeCheck className="size-4" /> {fa ? 'ذخیره' : 'Save'}</Button>
          </>
        }
      >
        {(() => {
          const draft = planDraft ?? newPlan;
          if (!draft) return null;
          const patch = (partial: Partial<MembershipPlan>) => {
            const next = { ...draft, ...partial };
            if (planDraft) setPlanDraft(next);
            else setNewPlan(next);
          };
          return (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={fa ? 'نام فارسی' : 'Persian name'}>
                <Input value={draft.nameFa} onChange={(e) => patch({ nameFa: e.target.value })} />
              </Field>
              <Field label={fa ? 'نام لاتین' : 'English name'}>
                <Input value={draft.nameEn} onChange={(e) => patch({ nameEn: e.target.value })} dir="ltr" />
              </Field>
              <Field label={fa ? 'دسته' : 'Category'}>
                <Select value={draft.category} onChange={(e) => patch({ category: e.target.value as MembershipPlan['category'] })}>
                  <option value="standard">{fa ? 'استاندارد' : 'Standard'}</option>
                  <option value="coach_nutrition">{fa ? 'مربی + تغذیه' : 'Coach + nutrition'}</option>
                </Select>
              </Field>
              <Field label={fa ? 'تعداد جلسه (خالی = نامحدود)' : 'Sessions (empty = unlimited)'}>
                <Input
                  type="number"
                  value={draft.sessions === null ? '' : draft.sessions}
                  onChange={(e) => patch({ sessions: e.target.value.trim() === '' ? null : Number(e.target.value) })}
                  dir="ltr"
                />
              </Field>
              <Field label={fa ? 'قیمت (تومان)' : 'Price (Toman)'} hint={fa ? 'خالی بگذارید تا «تعرفه تعیین نشده» بماند.' : 'Leave empty to keep the price pending.'}>
                <Input
                  type="number"
                  value={draft.price === null ? '' : draft.price}
                  onChange={(e) => patch({ price: e.target.value.trim() === '' ? null : Number(e.target.value) })}
                  dir="ltr"
                />
              </Field>
              <Field label={fa ? 'مدت اعتبار (روز)' : 'Duration (days)'}>
                <Input
                  type="number"
                  value={draft.durationDays}
                  onChange={(e) => patch({ durationDays: Number(e.target.value) || 30 })}
                  dir="ltr"
                />
              </Field>
              <label className="flex items-center gap-2 text-[11px] text-white/55 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => patch({ active: e.target.checked })}
                  className="accent-lime"
                />
                {fa ? 'این پلن برای فروش فعال باشد' : 'This plan is available for sale'}
              </label>
              <p className="text-[10px] leading-5 text-white/30 sm:col-span-2">
                {fa
                  ? 'مشخصات و امکانات این پلن در خریدهای قبلی ثابت می‌ماند؛ تغییر قیمت فقط برای خریدهای بعدی اعمال می‌شود.'
                  : 'Specs and features stay fixed for past purchases; price changes only apply to future purchases.'}
              </p>
            </div>
          );
        })()}
      </Modal>

      <Modal
        open={Boolean(vipDraft)}
        onClose={() => setVipDraft(null)}
        title={fa ? 'ویرایش پکیج ویژه' : 'Edit VIP package'}
        wide
        footer={
          <>
            <Button variant="ghost" onClick={() => setVipDraft(null)}>{fa ? 'انصراف' : 'Cancel'}</Button>
            <Button onClick={saveVip}><BadgeCheck className="size-4" /> {fa ? 'ذخیره' : 'Save'}</Button>
          </>
        }
      >
        {vipDraft ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={fa ? 'نام فارسی' : 'Persian name'}>
                <Input value={vipDraft.nameFa} onChange={(e) => setVipDraft({ ...vipDraft, nameFa: e.target.value })} />
              </Field>
              <Field label={fa ? 'نام لاتین' : 'English name'}>
                <Input value={vipDraft.nameEn} onChange={(e) => setVipDraft({ ...vipDraft, nameEn: e.target.value })} dir="ltr" />
              </Field>
              <Field label={fa ? 'قیمت (تومان)' : 'Price (Toman)'}>
                <Input type="number" value={vipDraft.price} onChange={(e) => setVipDraft({ ...vipDraft, price: Number(e.target.value) || 0 })} dir="ltr" />
              </Field>
              <label className="flex items-center gap-2 text-[11px] text-white/55">
                <input
                  type="checkbox"
                  checked={vipDraft.active}
                  onChange={(e) => setVipDraft({ ...vipDraft, active: e.target.checked })}
                  className="accent-lime"
                />
                {fa ? 'پکیج فعال باشد' : 'Package is active'}
              </label>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {(['carwash', 'swimming', 'massage'] as const).map((service) => {
                const item = vipDraft.items.find((i) => i.serviceType === service);
                return (
                  <Field key={service} label={fa ? VIP_SERVICE_LABELS[service].fa : VIP_SERVICE_LABELS[service].en}>
                    <Input
                      type="number"
                      min={0}
                      value={item?.sessions ?? 0}
                      onChange={(e) => {
                        const sessions = Math.max(0, Number(e.target.value) || 0);
                        const others = vipDraft.items.filter((i) => i.serviceType !== service);
                        setVipDraft({
                          ...vipDraft,
                          items: sessions > 0 ? [...others, { serviceType: service, sessions }] : others
                        });
                      }}
                      dir="ltr"
                    />
                  </Field>
                );
              })}
            </div>
            <p className="text-[10px] text-white/30">
              {fa
                ? 'هر خدمت اعتبار مستقل دارد؛ استفاده از آن جلسه تمرین را کم نمی‌کند. حوله اختصاصی به‌صورت اقلام تحویلی ثبت می‌شود.'
                : 'Each service has an independent credit and never consumes a training session. The dedicated towel is tracked as a delivered item.'}
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
