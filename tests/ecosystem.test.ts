import { describe, expect, it } from 'vitest';
import type {
  Coupon,
  Database,
  FoodOrderItem,
  GymLocation,
  MenuItem,
  Reservation,
  ServiceOffering,
  WalletCredit,
  WalletTransaction
} from '@/types';
import {
  checkSlot,
  duplicateReservation,
  promoteWaitlist,
  reservationPrice,
  slotOccupancy
} from '@/lib/booking';
import {
  creditBalance,
  findConsumableCredit,
  planConsumption,
  walletLines
} from '@/lib/wallet';
import { buildVisitToken, parseVisitToken, planCheckIn } from '@/lib/attendance';
import { normalizeCouponCode, validateCoupon } from '@/lib/discounts';
import {
  checkStock,
  menuAvailable,
  nextOrderStatus,
  resolveDelivery,
  soldToday
} from '@/lib/food';

const DATE = '2026-12-10';

const service = (patch: Partial<ServiceOffering> = {}): ServiceOffering => ({
  id: 'srv-pool',
  slug: 'pool-swim',
  nameFa: 'شنا',
  nameEn: 'Swim',
  spaceId: 'space-pool',
  category: 'pool',
  descriptionFa: '',
  descriptionEn: '',
  durations: [60],
  price: 250000,
  specialistIds: ['sp-1'],
  capacity: 2,
  slotMinutes: 60,
  prepMinutes: 15,
  active: true,
  ...patch
});

const reservation = (patch: Partial<Reservation> = {}): Reservation => ({
  id: 'res-1',
  code: 'KV-1',
  userId: 'u-1',
  serviceId: 'srv-pool',
  spaceId: 'space-pool',
  specialistId: 'sp-1',
  date: DATE,
  startTime: '10:00',
  durationMin: 60,
  status: 'confirmed',
  createdAt: `${DATE}T06:00:00.000Z`,
  updatedAt: `${DATE}T06:00:00.000Z`,
  history: [],
  ...patch
});

const credit = (patch: Partial<WalletCredit> = {}): WalletCredit => ({
  id: 'credit-1',
  userId: 'u-1',
  serviceType: 'swimming',
  titleFa: 'شنای آزاد',
  titleEn: 'Open swim',
  totalSessions: 8,
  startAt: '2026-11-01T00:00:00.000Z',
  expiresAt: '2027-01-01T00:00:00.000Z',
  status: 'active',
  source: 'membership',
  rulesFa: '',
  rulesEn: '',
  ...patch
});

const txn = (patch: Partial<WalletTransaction> = {}): WalletTransaction => ({
  id: 'txn-1',
  creditId: 'credit-1',
  userId: 'u-1',
  delta: -1,
  kind: 'consume',
  noteFa: '',
  noteEn: '',
  actorId: 'system',
  at: '2026-12-01T00:00:00.000Z',
  ...patch
});

const db = (patch: Partial<Database> = {}): Database =>
  ({
    reservations: [],
    walletCredits: [],
    walletTransactions: [],
    sessionConsumptions: [],
    attendanceEvents: [],
    coupons: [],
    foodOrders: [],
    menuItems: [],
    sessions: [],
    plans: [],
    gymLocation: {
      lat: 29.6103,
      lng: 52.5314,
      radiusM: 150,
      minAccuracyM: 60,
      validMinutes: 10,
      cooldownMinutes: 0
    } as GymLocation,
    ...patch
  }) as unknown as Database;

describe('booking capacity and specialist conflicts', () => {
  it('counts overlapping reservations against capacity', () => {
    const store = db({
      reservations: [
        reservation({ id: 'a', startTime: '10:00' }),
        reservation({ id: 'b', startTime: '10:30', specialistId: 'sp-2' })
      ]
    });
    expect(slotOccupancy(store, 'srv-pool', DATE, '10:00', 60).taken).toBe(2);
    const check = checkSlot(store, service(), DATE, '10:00', 60);
    expect(check.ok).toBe(false);
    expect(check.code).toBe('capacity');
  });

  it('rejects a slot when the selected specialist is busy', () => {
    const store = db({ reservations: [reservation({ startTime: '10:00' })] });
    const check = checkSlot(store, service({ capacity: 5 }), DATE, '10:30', 60, 'sp-1');
    expect(check.ok).toBe(false);
    expect(check.code).toBe('specialist');
  });

  it('does not count waitlisted reservations as taken capacity', () => {
    const store = db({
      reservations: [
        reservation({ id: 'a', status: 'waitlisted' }),
        reservation({ id: 'b', status: 'waitlisted' })
      ]
    });
    const check = checkSlot(store, service(), DATE, '10:00', 60);
    expect(check.ok).toBe(true);
    expect(check.remaining).toBe(2);
  });

  it('promotes the oldest waitlisted member only when capacity frees up', () => {
    const store = db({
      reservations: [
        reservation({ id: 'w1', userId: 'u-old', status: 'waitlisted', createdAt: `${DATE}T07:00:00.000Z` }),
        reservation({ id: 'w2', userId: 'u-new', status: 'waitlisted', createdAt: `${DATE}T08:00:00.000Z` }),
        reservation({ id: 'taken-1', userId: 'u-2' }),
        reservation({ id: 'taken-2', userId: 'u-3' })
      ]
    });
    expect(promoteWaitlist(store, service(), DATE, '10:00', 60)).toBeUndefined();
    const freed = {
      ...store,
      reservations: store.reservations.filter((r) => r.id !== 'taken-2')
    };
    expect(promoteWaitlist(freed, service(), DATE, '10:00', 60)).toBe('u-old');
  });

  it('flags an exact duplicate booking for the same member', () => {
    const store = db({ reservations: [reservation()] });
    expect(duplicateReservation(store, 'u-1', 'srv-pool', DATE, '10:00')?.id).toBe('res-1');
    expect(duplicateReservation(store, 'u-2', 'srv-pool', DATE, '10:00')).toBeUndefined();
  });

  it('scales the price with duration and rounds to a thousand Toman', () => {
    const svc = service({ durations: [30, 60, 90], price: 300000 });
    expect(reservationPrice(svc, 30)).toBe(300000);
    expect(reservationPrice(svc, 60)).toBe(600000);
    expect(reservationPrice(svc, 90)).toBe(900000);
    expect(reservationPrice(service({ durations: [45], price: 250000 }), 60)).toBe(333000);
  });
});

describe('wallet reconstruction and consumption', () => {
  it('reconstructs the balance from transactions instead of a stored counter', () => {
    const store = db({
      walletCredits: [credit({ totalSessions: 8 })],
      walletTransactions: [
        txn({ id: 't1', delta: 8, kind: 'grant' }),
        txn({ id: 't2', delta: -1 }),
        txn({ id: 't3', delta: -2, kind: 'adjust' })
      ]
    });
    expect(creditBalance(store, 'credit-1')).toBe(5);
    expect(walletLines(store, 'u-1')[0].remaining).toBe(5);
  });

  it('consumes the credit that expires first', () => {
    const store = db({
      walletCredits: [
        credit({ id: 'late', expiresAt: '2027-06-01T00:00:00.000Z' }),
        credit({ id: 'soon', expiresAt: '2027-01-01T00:00:00.000Z' })
      ],
      walletTransactions: [txn({ id: 'g1', creditId: 'late', delta: 4, kind: 'grant' }), txn({ id: 'g2', creditId: 'soon', delta: 4, kind: 'grant' })]
    });
    expect(findConsumableCredit(store, 'u-1', 'swimming')?.id).toBe('soon');
  });

  it('is idempotent for the same user, service and reservation', () => {
    const store = db({
      walletCredits: [credit()],
      walletTransactions: [txn({ id: 'g1', delta: 8, kind: 'grant' })],
      sessionConsumptions: [
        {
          id: 'sc-1',
          userId: 'u-1',
          serviceId: 'srv-pool',
          reservationId: 'res-1',
          creditId: 'credit-1',
          transactionId: 'txn-1',
          attendanceId: 'att-1',
          at: DATE,
          idempotencyKey: 'u-1|srv-pool|res-1'
        }
      ]
    });
    const plan = planConsumption(store, {
      userId: 'u-1',
      serviceType: 'swimming',
      serviceId: 'srv-pool',
      reservationId: 'res-1',
      attendanceId: 'att-1'
    });
    expect(plan.ok).toBe(false);
    expect(plan.code).toBe('duplicate');
  });

  it('never consumes a free service and reports missing credit', () => {
    const store = db({
      walletCredits: [credit({ expiresAt: '2026-01-01T00:00:00.000Z' })],
      walletTransactions: [txn({ delta: 3, kind: 'grant' })]
    });
    const free = planConsumption(store, {
      userId: 'u-1',
      serviceType: 'swimming',
      serviceId: 'srv-pool',
      attendanceId: 'att-1',
      free: true
    });
    expect(free.code).toBe('free_service');
    const expired = planConsumption(store, {
      userId: 'u-1',
      serviceType: 'swimming',
      serviceId: 'srv-pool',
      attendanceId: 'att-2'
    });
    expect(expired.code).toBe('expired');
  });
});

describe('attendance verification', () => {
  it('accepts a timed QR token only inside its validity window', () => {
    const now = new Date(`${DATE}T09:00:00`).getTime();
    const token = buildVisitToken('res-1', 300, now);
    const live = parseVisitToken(token, now + 60_000);
    expect(live.ok).toBe(true);
    expect(live.reservationId).toBe('res-1');
    const expired = parseVisitToken(token, now + 301_000);
    expect(expired.ok).toBe(false);
    expect(parseVisitToken('not-a-token', now).ok).toBe(false);
  });

  it('rejects a QR code outside the booking window but allows manual reception', () => {
    const store = db({ reservations: [reservation()] });
    const early = planCheckIn(store, {
      userId: 'u-1',
      method: 'qr',
      reservationId: 'res-1',
      now: new Date(`${DATE}T07:30:00`)
    });
    expect(early.allowed).toBe(false);
    expect(early.code).toBe('outside_window');
    expect(early.deduct).toBe(false);
    const manual = planCheckIn(store, {
      userId: 'u-1',
      method: 'manual',
      reservationId: 'res-1',
      now: new Date(`${DATE}T07:30:00`)
    });
    expect(manual.verified).toBe(true);
    expect(manual.deduct).toBe(true);
  });

  it('treats a GPS-only signal as unverified and never deducts', () => {
    const plan = planCheckIn(db({ reservations: [reservation()] }), {
      userId: 'u-1',
      method: 'gps',
      position: { lat: 29.6103, lng: 52.5314, accuracyM: 20 },
      now: new Date(`${DATE}T09:00:00`)
    });
    expect(plan.allowed).toBe(true);
    expect(plan.verified).toBe(false);
    expect(plan.deduct).toBe(false);
  });

  it('verifies a QR check-in and deducts one session', () => {
    const plan = planCheckIn(db({ reservations: [reservation()] }), {
      userId: 'u-1',
      method: 'qr',
      reservationId: 'res-1',
      now: new Date(`${DATE}T09:00:00`)
    });
    expect(plan.verified).toBe(true);
    expect(plan.deduct).toBe(true);
    expect(plan.reservation?.id).toBe('res-1');
  });

  it('records a club gate entry without deducting or marking it verified', () => {
    const plan = planCheckIn(db({ reservations: [reservation()] }), {
      userId: 'u-1',
      method: 'gate',
      now: new Date(`${DATE}T09:00:00`)
    });
    expect(plan.verified).toBe(false);
    expect(plan.deduct).toBe(false);
  });

  it('blocks duplicate check-ins inside the cooldown window', () => {
    const plan = planCheckIn(
      db({
        gymLocation: { ...db().gymLocation, cooldownMinutes: 120 },
        attendanceEvents: [
          {
            id: 'att-1',
            userId: 'u-1',
            method: 'qr',
            at: new Date(`${DATE}T08:30:00`).toISOString(),
            verified: true
          }
        ]
      }),
      { userId: 'u-1', method: 'qr', now: new Date(`${DATE}T09:00:00`) }
    );
    expect(plan.allowed).toBe(false);
    expect(plan.code).toBe('cooldown');
    expect(plan.deduct).toBe(false);
  });
});

describe('discount rules', () => {
  const coupon = (patch: Partial<Coupon> = {}): Coupon => ({
    id: 'c-1',
    code: 'WELCOME20',
    kind: 'percentage',
    value: 20,
    minAmount: 100000,
    maxDiscount: 80000,
    startsAt: '2026-11-01T00:00:00.000Z',
    endsAt: '2027-01-01T00:00:00.000Z',
    totalLimit: 100,
    perUserLimit: 1,
    scopes: ['pool', 'food'],
    active: true,
    descriptionFa: '',
    descriptionEn: '',
    usages: [],
    ...patch
  });

  it('normalizes Persian digits, Arabic letters and spaces', () => {
    expect(normalizeCouponCode('  wel come۲۰ ')).toBe('WELCOME20');
    expect(normalizeCouponCode('يك')).toBe('یک');
  });

  it('applies a percentage discount capped by maxDiscount', () => {
    const result = validateCoupon(db({ coupons: [coupon()] }), {
      code: 'welcome20',
      amount: 1000000,
      scope: 'pool',
      userId: 'u-1',
      at: new Date('2026-12-01T00:00:00')
    });
    expect(result.ok).toBe(true);
    expect(result.discount).toBe(80000);
  });

  it('enforces minimum spend, scope, user limit and total limit', () => {
    const store = db({ coupons: [coupon()] });
    expect(validateCoupon(store, { code: coupon().code, amount: 50000, scope: 'pool', userId: 'u-1' }).code).toBe('min_amount');
    expect(validateCoupon(store, { code: coupon().code, amount: 200000, scope: 'massage', userId: 'u-1' }).code).toBe('scope');
    const used = db({
      coupons: [coupon({ usages: [{ userId: 'u-1', refId: 'r1', amount: 1000, at: DATE }] })]
    });
    expect(validateCoupon(used, { code: 'WELCOME20', amount: 200000, scope: 'pool', userId: 'u-1' }).code).toBe('user_limit');
    const full = db({ coupons: [coupon({ totalLimit: 1, usages: [{ userId: 'u-2', refId: 'r1', amount: 1000, at: DATE }] })] });
    expect(validateCoupon(full, { code: 'WELCOME20', amount: 200000, scope: 'pool', userId: 'u-1' }).code).toBe('total_limit');
  });

  it('rejects expired and future coupons', () => {
    const between = new Date('2026-12-01T00:00:00');
    const expired = db({ coupons: [coupon({ endsAt: '2026-11-15T00:00:00.000Z' })] });
    expect(validateCoupon(expired, { code: 'WELCOME20', amount: 200000, scope: 'pool', userId: 'u-1', at: between }).code).toBe('expired');
    const future = db({ coupons: [coupon({ startsAt: '2026-12-20T00:00:00.000Z' })] });
    expect(validateCoupon(future, { code: 'WELCOME20', amount: 200000, scope: 'pool', userId: 'u-1', at: between }).code).toBe('not_started');
  });

  it('applies a membership coupon only when the membership scope is granted', () => {
    const store = db({ coupons: [coupon({ scopes: ['membership'], value: 10, maxDiscount: 100000 })] });
    const check = validateCoupon(store, { code: 'welcome20', amount: 900000, scope: 'membership', userId: 'u-1' });
    expect(check.ok).toBe(true);
    expect(check.discount).toBe(90000);
    expect(validateCoupon(store, { code: 'WELCOME20', amount: 900000, scope: 'pool', userId: 'u-1' }).code).toBe('scope');
  });

  it('never discounts more than the payable amount', () => {
    const store = db({ coupons: [coupon({ kind: 'fixed', value: 500000, minAmount: 0, maxDiscount: undefined, scopes: ['membership'] })] });
    const check = validateCoupon(store, { code: 'WELCOME20', amount: 120000, scope: 'membership', userId: 'u-1' });
    expect(check.ok).toBe(true);
    expect(check.discount).toBe(120000);
  });
});

describe('food timing and stock', () => {
  const item = (patch: Partial<MenuItem> = {}): MenuItem => ({
    id: 'm-1',
    nameFa: 'املت',
    nameEn: 'Omelette',
    descFa: '',
    descEn: '',
    price: 120000,
    kcal: 350,
    protein: 20,
    carbs: 10,
    fat: 22,
    servingFa: '',
    servingEn: '',
    prepMinutes: 15,
    stockDaily: 10,
    category: 'main',
    tags: [],
    active: true,
    ...patch
  });

  const line = (patch: Partial<FoodOrderItem> = {}): FoodOrderItem => ({
    itemId: 'm-1',
    qty: 2,
    nameFa: 'املت',
    nameEn: 'Omelette',
    unitPrice: 120000,
    kcal: 350,
    protein: 20,
    carbs: 10,
    fat: 22,
    ...patch
  });

  it('schedules a start-of-workout delivery before the session', () => {
    const plan = resolveDelivery(
      'start',
      { startTime: '18:00', endTime: '19:15', source: 'reservation' },
      20,
      { now: new Date('2026-12-10T12:00:00') }
    );
    expect(plan.ok).toBe(true);
    const scheduled = new Date(plan.scheduledAt as string);
    expect(scheduled.getHours()).toBe(17);
    expect(scheduled.getMinutes()).toBe(35);
  });

  it('rejects a custom time inside the preparation window', () => {
    const plan = resolveDelivery(
      'custom',
      { startTime: '', endTime: '', source: 'none' },
      30,
      { customTime: '12:10', now: new Date('2026-12-10T12:00:00') }
    );
    expect(plan.ok).toBe(false);
    expect(plan.code).toBe('too_soon');
    expect(plan.suggestedTime).toBe('12:30');
  });

  it('subtracts sold quantities from daily stock', () => {
    const store = db({
      menuItems: [item()],
      foodOrders: [
        {
          id: 'o-1',
          code: 'FD-1',
          userId: 'u-1',
          items: [line({ qty: 3 })],
          fulfillment: 'dine_in',
          timing: 'end',
          scheduledAt: `${DATE}T12:00:00.000Z`,
          status: 'preparing',
          subtotal: 360000,
          discountAmount: 0,
          total: 360000,
          createdAt: `${DATE}T11:00:00.000Z`,
          updatedAt: `${DATE}T11:00:00.000Z`
        },
        {
          id: 'o-2',
          code: 'FD-2',
          userId: 'u-2',
          items: [line({ qty: 5 })],
          fulfillment: 'takeaway',
          timing: 'end',
          scheduledAt: `${DATE}T12:00:00.000Z`,
          status: 'cancelled',
          subtotal: 600000,
          discountAmount: 0,
          total: 600000,
          createdAt: `${DATE}T10:00:00.000Z`,
          updatedAt: `${DATE}T11:00:00.000Z`
        }
      ]
    });
    expect(soldToday(store, 'm-1', DATE)).toBe(3);
    expect(menuAvailable(item(), 3)).toBe(7);
    expect(checkStock(store, [line({ qty: 7 })], DATE).ok).toBe(true);
    const tooMany = checkStock(store, [line({ qty: 8 })], DATE);
    expect(tooMany.ok).toBe(false);
    expect(tooMany.failed[0].remaining).toBe(7);
  });

  it('advances orders only along the kitchen state machine', () => {
    expect(nextOrderStatus('new')).toBe('accepted');
    expect(nextOrderStatus('ready')).toBe('served');
    expect(nextOrderStatus('completed')).toBeUndefined();
    expect(nextOrderStatus('cancelled')).toBeUndefined();
  });
});
