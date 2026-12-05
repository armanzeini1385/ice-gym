import { describe, expect, it } from 'vitest';
import type {
  ClubSettings,
  Database,
  LockerUnit,
  Membership,
  VipPackage
} from '@/types';
import { seedMembershipPlans } from '@/data/catalog';
import {
  activeMembershipFor,
  lockerAvailable,
  membershipBalance,
  membershipUsed,
  planIsAvailable,
  planMembershipConsumption,
  pricePerSession,
  purchaseLocker,
  purchaseMembership,
  purchaseVip
} from '@/lib/membership';
import { creditBalance, findConsumableCredit, planConsumption } from '@/lib/wallet';

const NOW = new Date('2026-12-05T10:00:00.000Z');

const plan = (id: string) => {
  const found = seedMembershipPlans.find((p) => p.id === id);
  if (!found) throw new Error(`plan ${id} missing`);
  return found;
};

const settings = (patch: Partial<ClubSettings> = {}): ClubSettings =>
  ({
    vipValidityDays: null,
    lockerPrice: 2_000_000,
    lockerRefundAllowed: false,
    lockerTransferAllowed: true,
    lockerCancellationNoteFa: '',
    ...patch
  }) as ClubSettings;

const vipPackage: VipPackage = {
  id: 'vip-test',
  nameFa: 'پکیج ویژه',
  nameEn: 'VIP package',
  price: 6_500_000,
  items: [
    { serviceType: 'carwash', sessions: 4 },
    { serviceType: 'swimming', sessions: 2 },
    { serviceType: 'massage', sessions: 1 },
    { serviceType: 'towel', sessions: 1 }
  ],
  active: true,
  updatedAt: NOW.toISOString()
};

const locker = (patch: Partial<LockerUnit> = {}): LockerUnit => ({
  id: 'locker-1',
  number: 'L-01',
  status: 'available',
  active: true,
  ...patch
});

const db = (patch: Partial<Database> = {}): Database =>
  ({
    membershipPlans: seedMembershipPlans.map((p) => ({ ...p })),
    memberships: [],
    membershipPurchases: [],
    membershipTransactions: [],
    walletCredits: [],
    walletTransactions: [],
    sessionConsumptions: [],
    vipPackages: [{ ...vipPackage, items: vipPackage.items.map((i) => ({ ...i })) }],
    vipPurchases: [],
    lockerUnits: [],
    lockerAssignments: [],
    payments: [],
    settings: settings(),
    ...patch
  }) as unknown as Database;

const membership = (patch: Partial<Membership> = {}): Membership => ({
  id: 'm-test',
  userId: 'u-1',
  planId: 'plan-std-12',
  startAt: new Date(NOW.getTime() - 5 * 86400000).toISOString(),
  endAt: new Date(NOW.getTime() + 25 * 86400000).toISOString(),
  price: 6_500_000,
  paid: true,
  status: 'active',
  sessionsTotal: 12,
  ...patch
});

function apply(store: Database, planId: string, userId = 'u-1') {
  const result = purchaseMembership(store, { userId, planId, method: 'online', now: NOW });
  if (result.ok) {
    store.memberships.push(result.membership!);
    store.membershipPurchases.push(result.purchase!);
    store.payments.push(result.payment!);
    if (result.transaction) store.membershipTransactions.push(result.transaction);
  }
  return result;
}

function consume(store: Database, input: Parameters<typeof planMembershipConsumption>[1]) {
  const result = planMembershipConsumption(store, input);
  if (result.transaction) store.membershipTransactions.push(result.transaction);
  return result;
}

describe('membership tariffs and purchases', () => {
  it('charges exact real Toman tariffs for all standard plans', () => {
    const tariffs: Array<[string, number, number | null]> = [
      ['plan-std-6', 4_500_000, 6],
      ['plan-std-12', 6_500_000, 12],
      ['plan-std-16', 7_500_000, 16],
      ['plan-std-20', 8_500_000, 20],
      ['plan-std-unlimited', 9_500_000, null]
    ];
    for (const [id, price, sessions] of tariffs) {
      const store = db();
      const result = apply(store, id);
      expect(result.ok).toBe(true);
      expect(result.payment!.amount).toBe(price);
      expect(result.purchase!.listPrice).toBe(price);
      expect(result.purchase!.paidAmount).toBe(price);
      expect(result.membership!.sessionsTotal).toBe(sessions);
      if (sessions === null) {
        expect(result.transaction).toBeUndefined();
        expect(membershipBalance(store, result.membership!.id)).toBe(0);
      } else {
        expect(result.transaction!.delta).toBe(sessions);
        expect(membershipBalance(store, result.membership!.id)).toBe(sessions);
      }
    }
  });

  it('charges the real coach + nutrition tariffs', () => {
    const tariffs: Array<[string, number]> = [
      ['plan-coach-6', 5_500_000],
      ['plan-coach-12', 9_500_000],
      ['plan-coach-16', 11_000_000],
      ['plan-coach-20', 13_000_000]
    ];
    for (const [id, price] of tariffs) {
      const result = purchaseMembership(db(), { userId: 'u-1', planId: id, method: 'card', now: NOW });
      expect(result.ok).toBe(true);
      expect(result.payment!.amount).toBe(price);
      expect(result.purchase!.category).toBe('coach_nutrition');
    }
  });

  it('never sells the coach + nutrition unlimited plan without a real price', () => {
    const unlimitedCoach = plan('plan-coach-unlimited');
    expect(unlimitedCoach.price).toBeNull();
    expect(planIsAvailable(unlimitedCoach)).toBe(false);
    const result = purchaseMembership(db(), { userId: 'u-1', planId: unlimitedCoach.id, method: 'online', now: NOW });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('pending_price');
    expect(result.payment).toBeUndefined();
  });

  it('computes price per session only when mathematically exact', () => {
    expect(pricePerSession(plan('plan-std-6'))).toBe(750_000);
    expect(pricePerSession(plan('plan-std-12'))).toBe(541_667);
    expect(pricePerSession(plan('plan-std-16'))).toBe(468_750);
    expect(pricePerSession(plan('plan-std-20'))).toBe(425_000);
    expect(pricePerSession(plan('plan-std-unlimited'))).toBeNull();
  });

  it('renewal extends the same membership ledger without losing remaining sessions', () => {
    const store = db();
    const first = apply(store, 'plan-std-12');
    consume(store, { userId: 'u-1', attendanceId: 'att-1', now: NOW });
    expect(membershipBalance(store, first.membership!.id)).toBe(11);

    const renewal = purchaseMembership(store, { userId: 'u-1', planId: 'plan-std-6', method: 'online', now: NOW });
    expect(renewal.ok).toBe(true);
    expect(renewal.purchase!.purchaseKind).toBe('renewal');
    expect(renewal.membership!.id).toBe(first.membership!.id);
    expect(new Date(renewal.membership!.endAt).getTime()).toBe(
      new Date(first.membership!.endAt).getTime() + 30 * 86400000
    );

    store.membershipTransactions.push(renewal.transaction!);
    expect(membershipBalance(store, first.membership!.id)).toBe(17);
  });
});

describe('VIP service credits', () => {
  it('blocks VIP purchase until admin sets a validity period', () => {
    const result = purchaseVip(db(), { userId: 'u-1', packageId: 'vip-test', method: 'online', now: NOW });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('validity_unset');
  });

  it('creates independent credits per service and skips the towel', () => {
    const store = db({ settings: settings({ vipValidityDays: 90 }) });
    const result = purchaseVip(store, { userId: 'u-1', packageId: 'vip-test', method: 'online', now: NOW });
    expect(result.ok).toBe(true);
    expect(result.payment!.amount).toBe(6_500_000);
    expect(result.credits).toHaveLength(3);
    expect(result.vipPurchase!.expiresAt).toBe(new Date(NOW.getTime() + 90 * 86400000).toISOString());
    const carwash = result.credits!.find((c) => c.serviceType === 'carwash')!;
    const swimming = result.credits!.find((c) => c.serviceType === 'swimming')!;
    const massage = result.credits!.find((c) => c.serviceType === 'massage')!;
    expect(carwash.totalSessions).toBe(4);
    expect(swimming.totalSessions).toBe(2);
    expect(massage.totalSessions).toBe(1);
    expect(result.credits!.some((c) => (c.serviceType as string) === 'towel')).toBe(false);
  });

  it('consumes each service only from its own credit and never from training sessions', () => {
    const store = db({ settings: settings({ vipValidityDays: 90 }) });
    const vip = purchaseVip(store, { userId: 'u-1', packageId: 'vip-test', method: 'online', now: NOW });
    store.walletCredits.push(...vip.credits!);
    store.walletTransactions.push(...vip.transactions!);
    const membershipPurchase = apply(store, 'plan-std-12');
    const membershipBefore = membershipBalance(store, membershipPurchase.membership!.id);

    for (const serviceType of ['carwash', 'swimming', 'massage'] as const) {
      const result = planConsumption(store, {
        userId: 'u-1',
        serviceType,
        serviceId: `srv-${serviceType}`,
        attendanceId: `att-${serviceType}`,
        now: NOW
      });
      expect(result.ok).toBe(true);
      expect(result.credit!.serviceType).toBe(serviceType);
      store.walletTransactions.push(result.transaction!);
    }

    expect(creditBalance(store, vip.credits!.find((c) => c.serviceType === 'carwash')!.id)).toBe(3);
    expect(creditBalance(store, vip.credits!.find((c) => c.serviceType === 'swimming')!.id)).toBe(1);
    expect(creditBalance(store, vip.credits!.find((c) => c.serviceType === 'massage')!.id)).toBe(0);
    expect(membershipBalance(store, membershipPurchase.membership!.id)).toBe(membershipBefore);
    expect(findConsumableCredit(store, 'u-1', 'massage', NOW)).toBeUndefined();
  });

  it('refuses to consume an exhausted service credit', () => {
    const store = db({ settings: settings({ vipValidityDays: 90 }) });
    const vip = purchaseVip(store, { userId: 'u-1', packageId: 'vip-test', method: 'online', now: NOW });
    store.walletCredits.push(...vip.credits!);
    store.walletTransactions.push(...vip.transactions!);
    const massage = vip.credits!.find((c) => c.serviceType === 'massage')!;
    store.walletTransactions.push({
      id: 'wtx-extra',
      creditId: massage.id,
      userId: 'u-1',
      delta: -1,
      kind: 'consume',
      noteFa: '',
      noteEn: '',
      actorId: 'system',
      at: NOW.toISOString()
    });
    const result = planConsumption(store, {
      userId: 'u-1',
      serviceType: 'massage',
      serviceId: 'srv-massage',
      attendanceId: 'att-massage-2',
      now: NOW
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('no_credit');
  });
});

describe('locker assignment', () => {
  it('assigns an available locker once with the configured price', () => {
    const store = db({ lockerUnits: [locker()] });
    const result = purchaseLocker(store, { userId: 'u-1', lockerId: 'locker-1', method: 'online', now: NOW });
    expect(result.ok).toBe(true);
    expect(result.payment!.amount).toBe(2_000_000);
    expect(result.assignment!.pricePaid).toBe(2_000_000);
    store.lockerAssignments.push(result.assignment!);
    store.payments.push(result.payment!);
    expect(lockerAvailable(store, 'locker-1')).toBe(false);

    const second = purchaseLocker(store, { userId: 'u-2', lockerId: 'locker-1', method: 'online', now: NOW });
    expect(second.ok).toBe(false);
    expect(second.code).toBe('unavailable');

    const duplicate = purchaseLocker(store, {
      userId: 'u-1',
      lockerId: 'locker-1',
      method: 'online',
      now: NOW
    });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.code).toBe('already_assigned');
  });

  it('blocks lockers when the price is unset or the unit is under maintenance', () => {
    const noPrice = purchaseLocker(db({ lockerUnits: [locker()], settings: settings({ lockerPrice: 0 }) }), {
      userId: 'u-1',
      lockerId: 'locker-1',
      method: 'online',
      now: NOW
    });
    expect(noPrice.ok).toBe(false);
    expect(noPrice.code).toBe('price_unset');

    const maintenance = purchaseLocker(db({ lockerUnits: [locker({ status: 'maintenance' })] }), {
      userId: 'u-1',
      lockerId: 'locker-1',
      method: 'online',
      now: NOW
    });
    expect(maintenance.ok).toBe(false);
    expect(maintenance.code).toBe('unavailable');
  });
});

describe('session consumption integrity', () => {
  it('deducts one session per verified attendance and never twice', () => {
    const store = db({ memberships: [membership()], membershipTransactions: [] });
    store.membershipTransactions.push({
      id: 'mtx-grant',
      membershipId: 'm-test',
      userId: 'u-1',
      delta: 12,
      kind: 'grant',
      noteFa: '',
      noteEn: '',
      actorId: 'system',
      at: NOW.toISOString()
    });

    const first = consume(store, { userId: 'u-1', attendanceId: 'att-9', now: NOW });
    expect(first.ok).toBe(true);
    expect(first.remaining).toBe(11);

    const duplicate = consume(store, { userId: 'u-1', attendanceId: 'att-9', now: NOW });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.code).toBe('duplicate');

    const byReservation = consume(store, {
      userId: 'u-1',
      attendanceId: 'att-10',
      reservationId: 'res-55',
      now: NOW
    });
    expect(byReservation.ok).toBe(true);
    const duplicateReservation = consume(store, {
      userId: 'u-1',
      attendanceId: 'att-11',
      reservationId: 'res-55',
      now: NOW
    });
    expect(duplicateReservation.code).toBe('duplicate');
    expect(membershipUsed(store, 'm-test')).toBe(2);
    expect(membershipBalance(store, 'm-test')).toBe(10);
  });

  it('refuses deduction when no active membership exists', () => {
    const expired = membership({
      endAt: new Date(NOW.getTime() - 86400000).toISOString()
    });
    const store = db({ memberships: [expired] });
    expect(activeMembershipFor(store, 'u-1', NOW)).toBeUndefined();
    const result = consume(store, { userId: 'u-1', attendanceId: 'att-1', now: NOW });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('no_membership');
    expect(result.transaction).toBeUndefined();
  });

  it('refuses deduction when sessions are exhausted but allows unlimited', () => {
    const store = db({
      memberships: [membership({ sessionsTotal: 2 })],
      membershipTransactions: [
        {
          id: 'mtx-1',
          membershipId: 'm-test',
          userId: 'u-1',
          delta: 2,
          kind: 'grant',
          noteFa: '',
          noteEn: '',
          actorId: 'system',
          at: NOW.toISOString()
        },
        {
          id: 'mtx-2',
          membershipId: 'm-test',
          userId: 'u-1',
          delta: -2,
          kind: 'consume',
          noteFa: '',
          noteEn: '',
          actorId: 'system',
          at: NOW.toISOString()
        }
      ]
    });
    const exhausted = consume(store, { userId: 'u-1', attendanceId: 'att-x', now: NOW });
    expect(exhausted.ok).toBe(false);
    expect(exhausted.code).toBe('no_sessions');

    const unlimitedStore = db({ memberships: [membership({ sessionsTotal: null })] });
    const unlimited = consume(unlimitedStore, { userId: 'u-1', attendanceId: 'att-y', now: NOW });
    expect(unlimited.ok).toBe(true);
    expect(unlimited.code).toBe('unlimited');
    expect(unlimited.transaction).toBeUndefined();
  });
});

describe('tariff change isolation', () => {
  it('keeps already purchased snapshots untouched when the plan price changes', () => {
    const store = db();
    const bought = apply(store, 'plan-std-12', 'u-1');
    expect(bought.purchase!.paidAmount).toBe(6_500_000);

    store.membershipPlans = store.membershipPlans.map((p) =>
      p.id === 'plan-std-12' ? { ...p, price: 7_200_000 } : p
    );

    expect(store.membershipPurchases[0].paidAmount).toBe(6_500_000);
    expect(store.membershipPurchases[0].listPrice).toBe(6_500_000);
    expect(store.payments[0].amount).toBe(6_500_000);

    const later = purchaseMembership(store, { userId: 'u-2', planId: 'plan-std-12', method: 'online', now: NOW });
    expect(later.ok).toBe(true);
    expect(later.payment!.amount).toBe(7_200_000);
  });

  it('stores integer Toman values without rounding drift', () => {
    const store = db();
    const result = apply(store, 'plan-std-16');
    expect(Number.isInteger(result.purchase!.paidAmount)).toBe(true);
    expect(result.purchase!.paidAmount).toBe(7_500_000);
    expect(result.purchase!.sessions).toBe(16);
    const perSession = pricePerSession(plan('plan-std-16'))!;
    expect(Number.isInteger(perSession)).toBe(true);
    expect(perSession * 16).toBeLessThanOrEqual(7_500_000);
    expect((perSession + 1) * 16).toBeGreaterThan(7_500_000);
  });
});
