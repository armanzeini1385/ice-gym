import type {
  Database,
  LockerAssignment,
  LockerUnit,
  Membership,
  MembershipPlan,
  MembershipPurchase,
  MembershipTransaction,
  Payment,
  VipPackage,
  VipPurchase,
  WalletCredit,
  WalletTransaction
} from '@/types';
import { nowIso, uid } from '@/lib/utils';

export const VIP_SERVICE_LABELS: Record<'carwash' | 'swimming' | 'massage', { fa: string; en: string }> = {
  carwash: { fa: 'کارواش', en: 'Car wash' },
  swimming: { fa: 'استخر', en: 'Pool' },
  massage: { fa: 'ماساژ', en: 'Massage' }
};

export function isUnlimited(plan: Pick<MembershipPlan, 'sessions'> | Pick<Membership, 'sessionsTotal'>): boolean {
  const sessions = 'sessions' in plan ? plan.sessions : plan.sessionsTotal;
  return sessions === null;
}

export function planIsAvailable(plan: MembershipPlan): boolean {
  return plan.active && plan.price !== null && plan.price > 0;
}

export function pricePerSession(plan: MembershipPlan): number | null {
  if (plan.sessions === null || !plan.price) return null;
  return Math.round(plan.price / plan.sessions);
}

export function planSessionsLabel(plan: Pick<MembershipPlan, 'sessions'>, fa: boolean): string {
  if (plan.sessions === null) return fa ? 'نامحدود' : 'Unlimited';
  return fa ? `${plan.sessions} جلسه` : `${plan.sessions} sessions`;
}

export function activeMembershipFor(db: Database, userId: string, now = new Date()): Membership | undefined {
  return db.memberships
    .filter(
      (m) =>
        m.userId === userId &&
        m.status !== 'frozen' &&
        new Date(m.endAt).getTime() >= now.getTime()
    )
    .sort((a, b) => +new Date(b.endAt) - +new Date(a.endAt))[0];
}

export function membershipBalance(db: Database, membershipId: string): number {
  return db.membershipTransactions
    .filter((t) => t.membershipId === membershipId)
    .reduce((sum, t) => sum + t.delta, 0);
}

export function membershipUsed(db: Database, membershipId: string): number {
  return db.membershipTransactions
    .filter((t) => t.membershipId === membershipId && t.delta < 0)
    .reduce((sum, t) => sum + Math.abs(t.delta), 0);
}

function invoiceNo(prefix: string): string {
  return `${prefix}-${Date.now().toString().slice(-7)}`;
}

export interface MembershipPurchaseInput {
  userId: string;
  planId: string;
  method: Payment['method'];
  discount?: number;
  couponCode?: string;
  now?: Date;
}

export interface MembershipPurchaseResult {
  ok: boolean;
  code: 'ok' | 'missing' | 'inactive' | 'pending_price';
  messageFa: string;
  messageEn: string;
  membership?: Membership;
  purchase?: MembershipPurchase;
  payment?: Payment;
  transaction?: MembershipTransaction;
  replacedMembershipId?: string;
}

export function purchaseMembership(db: Database, input: MembershipPurchaseInput): MembershipPurchaseResult {
  const plan = db.membershipPlans.find((p) => p.id === input.planId);
  if (!plan) {
    return { ok: false, code: 'missing', messageFa: 'طرح اشتراک پیدا نشد.', messageEn: 'Membership plan not found.' };
  }
  if (plan.price === null) {
    return {
      ok: false,
      code: 'pending_price',
      messageFa: 'تعرفه این طرح هنوز تعیین نشده است و قابل خرید نیست.',
      messageEn: 'This plan has no confirmed price yet and cannot be purchased.'
    };
  }
  if (!plan.active || plan.price <= 0) {
    return {
      ok: false,
      code: 'inactive',
      messageFa: 'این طرح در حال حاضر غیرفعال است.',
      messageEn: 'This plan is currently inactive.'
    };
  }
  const now = input.now ?? new Date();
  const discount = Math.max(0, Math.min(input.discount ?? 0, plan.price));
  const paidAmount = plan.price - discount;
  const current = activeMembershipFor(db, input.userId, now);
  const isRenewal = Boolean(current);
  // Renewals extend the existing membership ledger so earlier remaining sessions stay visible.
  const endBase = current && new Date(current.endAt).getTime() > now.getTime() ? new Date(current.endAt) : now;
  const endAt = new Date(endBase.getTime() + plan.durationDays * 86400000).toISOString();
  const startAt = now.toISOString();
  const payment: Payment = {
    id: uid('pay'),
    userId: input.userId,
    type: 'membership',
    titleFa: discount > 0
      ? `${isRenewal ? 'تمدید' : 'خرید'} ${plan.nameFa} با تخفیف`
      : `${isRenewal ? 'تمدید' : 'خرید'} ${plan.nameFa}`,
    amount: paidAmount,
    paidAt: startAt,
    method: input.method,
    status: 'paid',
    invoiceNo: invoiceNo('INV')
  };
  const membershipId = current?.id ?? uid('m');
  const purchaseId = uid('mp');
  const membership: Membership = {
    id: membershipId,
    userId: input.userId,
    planId: plan.id,
    startAt: current?.startAt ?? startAt,
    endAt,
    price: paidAmount,
    paid: true,
    status: 'active',
    sessionsTotal: plan.sessions,
    purchaseId
  };
  const purchase: MembershipPurchase = {
    id: purchaseId,
    userId: input.userId,
    membershipId,
    planId: plan.id,
    planNameFa: plan.nameFa,
    planNameEn: plan.nameEn,
    category: plan.category,
    sessions: plan.sessions,
    listPrice: plan.price,
    discount,
    paidAmount,
    couponCode: input.couponCode,
    purchaseKind: isRenewal ? 'renewal' : 'new',
    purchasedAt: startAt,
    startAt,
    endAt,
    paymentId: payment.id
  };
  const transaction: MembershipTransaction | undefined =
    plan.sessions === null
      ? undefined
      : {
          id: uid('mtx'),
          membershipId,
          userId: input.userId,
          delta: plan.sessions,
          kind: 'grant',
          noteFa: `افزودن ${plan.sessions} جلسه ${plan.nameFa}`,
          noteEn: `${plan.sessions} sessions granted for ${plan.nameEn}`,
          actorId: input.userId,
          at: startAt
        };
  return {
    ok: true,
    code: 'ok',
    messageFa: 'اشتراک با موفقیت ثبت شد.',
    messageEn: 'Membership purchased successfully.',
    membership,
    purchase,
    payment,
    transaction
  };
}

export interface MembershipConsumptionInput {
  userId: string;
  attendanceId: string;
  reservationId?: string;
  now?: Date;
}

export interface MembershipConsumptionPlan {
  ok: boolean;
  code: 'ok' | 'duplicate' | 'no_membership' | 'no_sessions' | 'unlimited';
  membership?: Membership;
  transaction?: MembershipTransaction;
  remaining?: number | null;
  reasonFa: string;
  reasonEn: string;
}

export function planMembershipConsumption(
  db: Database,
  input: MembershipConsumptionInput
): MembershipConsumptionPlan {
  const now = input.now ?? new Date();
  const membership = activeMembershipFor(db, input.userId, now);
  if (!membership) {
    return {
      ok: false,
      code: 'no_membership',
      reasonFa: 'اشتراک فعالی وجود ندارد؛ حضور ثبت شد اما جلسه‌ای کسر نشد و مدیر مطلع شد.',
      reasonEn: 'No active membership; attendance was recorded without a deduction and the manager was notified.'
    };
  }
  const ref = input.reservationId ?? input.attendanceId;
  const key = `membership|${input.userId}|${ref}`;
  if (db.membershipTransactions.some((t) => t.idempotencyKey === key)) {
    return {
      ok: false,
      code: 'duplicate',
      membership,
      reasonFa: 'این حضور قبلاً از اشتراک کسر شده و دوباره کسر نمی‌شود.',
      reasonEn: 'This visit was already deducted from the membership; it will not be deducted again.'
    };
  }
  if (membership.sessionsTotal === null) {
    return {
      ok: true,
      code: 'unlimited',
      membership,
      remaining: null,
      reasonFa: 'حضور ثبت شد. اشتراک شما نامحدود است و شمارش جلسه ندارد.',
      reasonEn: 'Attendance recorded. Your membership is unlimited and has no session counter.'
    };
  }
  const balance = membershipBalance(db, membership.id);
  if (balance <= 0) {
    return {
      ok: false,
      code: 'no_sessions',
      membership,
      remaining: 0,
      reasonFa: 'جلسات اشتراک شما به پایان رسیده است؛ برای تمدید با پذیرش تماس بگیرید.',
      reasonEn: 'Your membership sessions are used up. Contact reception to renew.'
    };
  }
  const transaction: MembershipTransaction = {
    id: uid('mtx'),
    membershipId: membership.id,
    userId: input.userId,
    delta: -1,
    kind: 'consume',
    refId: input.reservationId,
    attendanceId: input.attendanceId,
    idempotencyKey: key,
    noteFa: 'کسر یک جلسه با حضور تأییدشده',
    noteEn: 'One session consumed after verified attendance',
    actorId: 'system',
    at: now.toISOString()
  };
  return {
    ok: true,
    code: 'ok',
    membership,
    transaction,
    remaining: balance - 1,
    reasonFa: `حضور تأیید و یک جلسه کسر شد. باقی‌مانده: ${balance - 1}`,
    reasonEn: `Attendance verified and one session deducted. Remaining: ${balance - 1}`
  };
}

export interface VipPurchaseInput {
  userId: string;
  packageId: string;
  method: Payment['method'];
  now?: Date;
}

export interface VipPurchaseResult {
  ok: boolean;
  code: 'ok' | 'missing' | 'inactive' | 'validity_unset';
  messageFa: string;
  messageEn: string;
  vipPurchase?: VipPurchase;
  credits?: WalletCredit[];
  transactions?: WalletTransaction[];
  payment?: Payment;
}

export function purchaseVip(db: Database, input: VipPurchaseInput): VipPurchaseResult {
  const pkg = db.vipPackages.find((p) => p.id === input.packageId);
  if (!pkg) {
    return { ok: false, code: 'missing', messageFa: 'پکیج ویژه پیدا نشد.', messageEn: 'VIP package not found.' };
  }
  if (!pkg.active || pkg.price <= 0) {
    return {
      ok: false,
      code: 'inactive',
      messageFa: 'پکیج ویژه در حال حاضر غیرفعال است.',
      messageEn: 'The VIP package is currently inactive.'
    };
  }
  const days = db.settings.vipValidityDays;
  if (!days || !Number.isFinite(days) || days <= 0) {
    return {
      ok: false,
      code: 'validity_unset',
      messageFa: 'مدت اعتبار پکیج ویژه هنوز توسط مدیریت تعیین نشده است.',
      messageEn: 'The VIP validity period has not been set by the club yet.'
    };
  }
  const now = input.now ?? new Date();
  const expiresAt = new Date(now.getTime() + days * 86400000).toISOString();
  const purchaseId = uid('vip');
  const payment: Payment = {
    id: uid('pay'),
    userId: input.userId,
    type: 'other',
    titleFa: `خرید ${pkg.nameFa}`,
    amount: pkg.price,
    paidAt: now.toISOString(),
    method: input.method,
    status: 'paid',
    invoiceNo: invoiceNo('VIP')
  };
  const credits: WalletCredit[] = [];
  const transactions: WalletTransaction[] = [];
  for (const item of pkg.items) {
    if (item.serviceType === 'towel' || item.sessions <= 0) continue;
    const label = VIP_SERVICE_LABELS[item.serviceType];
    const creditId = uid('wc');
    credits.push({
      id: creditId,
      userId: input.userId,
      serviceType: item.serviceType,
      titleFa: `${label.fa} — پکیج ویژه`,
      titleEn: `${label.en} — VIP package`,
      totalSessions: item.sessions,
      startAt: now.toISOString(),
      expiresAt,
      status: 'active',
      source: pkg.nameFa,
      rulesFa: 'هر استفاده یک واحد از اعتبار همین خدمت کم می‌کند و جلسات تمرین را مصرف نمی‌کند.',
      rulesEn: 'Each use consumes one unit of this service credit only and never consumes training sessions.'
    });
    transactions.push({
      id: uid('wtx'),
      creditId,
      userId: input.userId,
      delta: item.sessions,
      kind: 'grant',
      refId: purchaseId,
      noteFa: `افزایش ${item.sessions} ${label.fa}`,
      noteEn: `${item.sessions} ${label.en} granted`,
      actorId: input.userId,
      at: now.toISOString()
    });
  }
  const vipPurchase: VipPurchase = {
    id: purchaseId,
    userId: input.userId,
    packageId: pkg.id,
    pricePaid: pkg.price,
    purchasedAt: now.toISOString(),
    expiresAt,
    towelDelivered: false,
    creditIds: credits.map((c) => c.id),
    paymentId: payment.id
  };
  return {
    ok: true,
    code: 'ok',
    messageFa: 'پکیج ویژه ثبت شد و اعتبار خدمات در کیف شما قرار گرفت.',
    messageEn: 'VIP package purchased; service credits were added to your wallet.',
    vipPurchase,
    credits,
    transactions,
    payment
  };
}

export interface LockerPurchaseInput {
  userId: string;
  lockerId: string;
  method: Payment['method'];
  now?: Date;
}

export interface LockerPurchaseResult {
  ok: boolean;
  code: 'ok' | 'missing' | 'unavailable' | 'already_assigned' | 'price_unset';
  messageFa: string;
  messageEn: string;
  unit?: LockerUnit;
  assignment?: LockerAssignment;
  payment?: Payment;
}

export function lockerAvailable(db: Database, lockerId: string): boolean {
  const unit = db.lockerUnits.find((l) => l.id === lockerId);
  if (!unit || !unit.active || unit.status !== 'available') return false;
  return !db.lockerAssignments.some((a) => a.lockerId === lockerId && a.active);
}

export function activeLockerAssignment(db: Database, userId: string): LockerAssignment | undefined {
  return db.lockerAssignments.find((a) => a.userId === userId && a.active);
}

export function purchaseLocker(db: Database, input: LockerPurchaseInput): LockerPurchaseResult {
  const unit = db.lockerUnits.find((l) => l.id === input.lockerId);
  if (!unit) {
    return { ok: false, code: 'missing', messageFa: 'کمد پیدا نشد.', messageEn: 'Locker not found.' };
  }
  const price = db.settings.lockerPrice;
  if (!price || price <= 0) {
    return {
      ok: false,
      code: 'price_unset',
      messageFa: 'هزینه کمد اختصاصی هنوز تعیین نشده است.',
      messageEn: 'The locker price has not been set yet.'
    };
  }
  if (activeLockerAssignment(db, input.userId)) {
    return {
      ok: false,
      code: 'already_assigned',
      messageFa: 'شما یک کمد اختصاصی فعال دارید.',
      messageEn: 'You already have an active private locker.'
    };
  }
  if (!lockerAvailable(db, unit.id)) {
    return {
      ok: false,
      code: 'unavailable',
      messageFa: 'این کمد آزاد نیست یا به عضو دیگری تخصیص یافته است.',
      messageEn: 'This locker is not free or is assigned to another member.'
    };
  }
  const now = input.now ?? new Date();
  const payment: Payment = {
    id: uid('pay'),
    userId: input.userId,
    type: 'other',
    titleFa: `کمد اختصاصی شماره ${unit.number}`,
    amount: price,
    paidAt: now.toISOString(),
    method: input.method,
    status: 'paid',
    invoiceNo: invoiceNo('LCK')
  };
  const assignment: LockerAssignment = {
    id: uid('la'),
    lockerId: unit.id,
    userId: input.userId,
    assignedAt: now.toISOString(),
    active: true,
    pricePaid: price,
    paymentId: payment.id
  };
  return {
    ok: true,
    code: 'ok',
    messageFa: `کمد شماره ${unit.number} به شما تخصیص یافت.`,
    messageEn: `Locker ${unit.number} was assigned to you.`,
    unit,
    assignment,
    payment
  };
}
