import type { Database, Reservation, WalletCredit, WalletServiceType, WalletTransaction } from '@/types';
import { uid } from '@/lib/utils';

export const SERVICE_TO_WALLET: Record<string, WalletServiceType> = {
  training: 'public_training',
  pool: 'swimming',
  snow: 'snow',
  massage: 'massage',
  salon: 'salon_package',
  carwash: 'carwash',
  spa: 'recovery',
  recovery: 'recovery',
  food: 'public_training'
};

export function creditBalance(db: Database, creditId: string): number {
  return db.walletTransactions
    .filter((t) => t.creditId === creditId)
    .reduce((sum, t) => sum + t.delta, 0);
}

export function creditUsed(db: Database, creditId: string): number {
  return db.walletTransactions
    .filter((t) => t.creditId === creditId && t.delta < 0)
    .reduce((sum, t) => sum + Math.abs(t.delta), 0);
}

export function creditExpired(credit: WalletCredit, now = new Date()): boolean {
  return new Date(credit.expiresAt).getTime() < now.getTime();
}

export function activeCredits(db: Database, userId: string): WalletCredit[] {
  return db.walletCredits.filter((c) => c.userId === userId && c.status === 'active');
}

export interface WalletLine {
  credit: WalletCredit;
  total: number;
  used: number;
  remaining: number;
  expired: boolean;
  expiringSoon: boolean;
}

export function walletLines(db: Database, userId: string, now = new Date()): WalletLine[] {
  return activeCredits(db, userId)
    .map((credit) => {
      const remaining = creditBalance(db, credit.id);
      const expires = new Date(credit.expiresAt).getTime();
      return {
        credit,
        total: credit.totalSessions,
        used: creditUsed(db, credit.id),
        remaining,
        expired: expires < now.getTime(),
        expiringSoon:
          expires >= now.getTime() && expires - now.getTime() < 14 * 86400000
      };
    })
    .sort((a, b) => a.credit.expiresAt.localeCompare(b.credit.expiresAt));
}

export function walletTotals(db: Database, userId: string) {
  const lines = walletLines(db, userId);
  return {
    remaining: lines.reduce((sum, l) => sum + Math.max(0, l.remaining), 0),
    used: lines.reduce((sum, l) => sum + l.used, 0),
    expiringSoon: lines.filter((l) => l.expiringSoon && l.remaining > 0).length
  };
}

export function findConsumableCredit(
  db: Database,
  userId: string,
  serviceType: WalletServiceType,
  now = new Date()
): WalletCredit | undefined {
  const candidates = activeCredits(db, userId)
    .filter((c) => c.serviceType === serviceType)
    .filter((c) => !creditExpired(c, now))
    .filter((c) => creditBalance(db, c.id) > 0);
  return candidates.sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0];
}

export interface ConsumptionPlan {
  ok: boolean;
  code: 'ok' | 'duplicate' | 'no_credit' | 'expired' | 'free_service';
  credit?: WalletCredit;
  transaction?: WalletTransaction;
  reasonFa: string;
  reasonEn: string;
}

export function consumptionKey(userId: string, serviceId: string, ref: string): string {
  return `${userId}|${serviceId}|${ref}`;
}

export function planConsumption(
  db: Database,
  input: {
    userId: string;
    serviceType: WalletServiceType;
    serviceId: string;
    reservationId?: string;
    attendanceId: string;
    free?: boolean;
    now?: Date;
  }
): ConsumptionPlan {
  const now = input.now ?? new Date();
  if (input.free) {
    return { ok: false, code: 'free_service', reasonFa: 'خدمات رایگان جلسه مصرف نمی‌کنند.', reasonEn: 'Free services do not consume a session.' };
  }
  const ref = input.reservationId ?? input.attendanceId;
  const key = consumptionKey(input.userId, input.serviceId, ref);
  if (db.sessionConsumptions.some((c) => c.idempotencyKey === key)) {
    return {
      ok: false,
      code: 'duplicate',
      reasonFa: 'این حضور قبلاً ثبت شده و جلسه دوباره کسر نمی‌شود.',
      reasonEn: 'This visit was already recorded; the session will not be deducted again.'
    };
  }
  const credit = findConsumableCredit(db, input.userId, input.serviceType, now);
  if (!credit) {
    const expired = activeCredits(db, input.userId).some(
      (c) => c.serviceType === input.serviceType && creditExpired(c, now)
    );
    return {
      ok: false,
      code: expired ? 'expired' : 'no_credit',
      reasonFa: expired
        ? 'اعتبار این خدمت منقضی شده است. برای تمدید با پذیرش تماس بگیرید.'
        : 'برای این خدمت جلسه باقی‌مانده ندارید.',
      reasonEn: expired
        ? 'The credit for this service has expired. Contact reception to renew.'
        : 'You have no remaining sessions for this service.'
    };
  }
  const transaction: WalletTransaction = {
    id: uid('wtx'),
    creditId: credit.id,
    userId: input.userId,
    delta: -1,
    kind: 'consume',
    refId: input.reservationId,
    noteFa: `کسر یک جلسه ${credit.titleFa}`,
    noteEn: `One ${credit.titleEn} session consumed`,
    actorId: 'system',
    at: now.toISOString()
  };
  return {
    ok: true,
    code: 'ok',
    credit,
    transaction,
    reasonFa: '',
    reasonEn: ''
  };
}

export function adjustCreditTransaction(
  credit: WalletCredit,
  delta: number,
  actorId: string,
  noteFa: string,
  noteEn: string
): WalletTransaction {
  return {
    id: uid('wtx'),
    creditId: credit.id,
    userId: credit.userId,
    delta,
    kind: 'adjust',
    noteFa,
    noteEn,
    actorId,
    at: new Date().toISOString()
  };
}

export function reservationConsumesSession(reservation: Reservation): boolean {
  return reservation.status === 'completed' || reservation.status === 'in_progress';
}
