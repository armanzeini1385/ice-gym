import type { Database, DeliveryTiming, FoodOrderItem, MenuItem } from '@/types';
import { addMinutes, minutesToTime } from '@/lib/booking';

export interface WorkoutWindow {
  startTime: string;
  endTime: string;
  source: 'session' | 'reservation' | 'plan' | 'none';
}

export function workoutWindow(db: Database, userId: string, now = new Date()): WorkoutWindow {
  const active = db.sessions.find((s) => s.userId === userId && s.status === 'in_progress');
  if (active) {
    const start = new Date(active.startedAt);
    const startTime = `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`;
    return { startTime, endTime: addMinutes(startTime, 75), source: 'session' };
  }
  const date = now.toISOString().slice(0, 10);
  const reservation = db.reservations
    .filter(
      (r) =>
        r.userId === userId &&
        r.date === date &&
        ['confirmed', 'accepted', 'pending'].includes(r.status)
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
  if (reservation) {
    return {
      startTime: reservation.startTime,
      endTime: addMinutes(reservation.startTime, reservation.durationMin),
      source: 'reservation'
    };
  }
  const plan = db.plans.find((p) => p.userId === userId && p.status === 'active');
  if (plan) {
    const nowTime = minutesToTime(now.getHours() * 60 + now.getMinutes());
    return { startTime: nowTime, endTime: addMinutes(nowTime, 75), source: 'plan' };
  }
  return { startTime: '', endTime: '', source: 'none' };
}

export interface DeliveryPlan {
  ok: boolean;
  scheduledAt?: string;
  suggestedTime?: string;
  code: 'ok' | 'too_soon' | 'unavailable' | 'invalid';
  reasonFa: string;
  reasonEn: string;
}

export function resolveDelivery(
  timing: DeliveryTiming,
  window: WorkoutWindow,
  prepMinutes: number,
  options: { customTime?: string; now?: Date; kitchenOpen?: boolean } = {}
): DeliveryPlan {
  const now = options.now ?? new Date();
  if (options.kitchenOpen === false) {
    return {
      ok: false,
      code: 'unavailable',
      reasonFa: 'آشپزخانه در این ساعت فعال نیست.',
      reasonEn: 'The kitchen is closed at this hour.'
    };
  }
  const dateOnly = new Date(now);
  dateOnly.setHours(0, 0, 0, 0);
  const toIso = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    const d = new Date(dateOnly);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };

  if (timing === 'custom') {
    if (!options.customTime) {
      return {
        ok: false,
        code: 'invalid',
        reasonFa: 'زمان دلخواه را انتخاب کنید.',
        reasonEn: 'Choose a custom delivery time.'
      };
    }
    const requested = toIso(options.customTime);
    const earliest = new Date(now.getTime() + prepMinutes * 60000);
    if (new Date(requested).getTime() < earliest.getTime()) {
      return {
        ok: false,
        scheduledAt: requested,
        suggestedTime: minutesToTime(earliest.getHours() * 60 + earliest.getMinutes()),
        code: 'too_soon',
        reasonFa: `این زمان کمتر از ${prepMinutes} دقیقه آماده‌سازی فاصله دارد.`,
        reasonEn: `This time is less than the ${prepMinutes}-minute preparation window.`
      };
    }
    return {
      ok: true,
      scheduledAt: requested,
      code: 'ok',
      reasonFa: '',
      reasonEn: ''
    };
  }

  if (!window.startTime) {
    return {
      ok: false,
      code: 'invalid',
      reasonFa: 'برای این گزینه، یک تمرین یا رزرو فعال لازم است.',
      reasonEn: 'This option requires an active workout or reservation.'
    };
  }
  const startMin = Number(window.startTime.split(':')[0]) * 60 + Number(window.startTime.split(':')[1]);
  const endMin = Number(window.endTime.split(':')[0]) * 60 + Number(window.endTime.split(':')[1]);
  const targets: Record<Exclude<DeliveryTiming, 'custom'>, number> = {
    start: startMin - prepMinutes - 5,
    mid: Math.round((startMin + endMin) / 2),
    end: endMin,
    after: endMin + 10
  };
  const target = Math.max(now.getHours() * 60 + now.getMinutes() + prepMinutes, targets[timing]);
  const targetTime = minutesToTime(target);
  return {
    ok: true,
    scheduledAt: toIso(targetTime),
    code: 'ok',
    reasonFa: '',
    reasonEn: ''
  };
}

export function menuAvailable(item: MenuItem, soldToday: number): number {
  return Math.max(0, item.stockDaily - soldToday);
}

export function soldToday(db: Database, itemId: string, date: string): number {
  return db.foodOrders
    .filter((o) => o.createdAt.slice(0, 10) === date && !['cancelled', 'rejected'].includes(o.status))
    .flatMap((o) => o.items)
    .filter((i) => i.itemId === itemId)
    .reduce((sum, i) => sum + i.qty, 0);
}

export interface StockCheck {
  ok: boolean;
  failed: { itemFa: string; itemEn: string; remaining: number; requested: number }[];
}

export function checkStock(db: Database, items: FoodOrderItem[], date: string): StockCheck {
  const failed: StockCheck['failed'] = [];
  for (const line of items) {
    const item = db.menuItems.find((m) => m.id === line.itemId);
    if (!item || !item.active) {
      failed.push({ itemFa: line.nameFa, itemEn: line.nameEn, remaining: 0, requested: line.qty });
      continue;
    }
    const remaining = menuAvailable(item, soldToday(db, item.id, date));
    if (remaining < line.qty) {
      failed.push({ itemFa: item.nameFa, itemEn: item.nameEn, remaining, requested: line.qty });
    }
  }
  return { ok: failed.length === 0, failed };
}

export function orderPrepMinutes(items: FoodOrderItem[], menu: MenuItem[]): number {
  const times = items.map((line) => {
    const item = menu.find((m) => m.id === line.itemId);
    return (item?.prepMinutes ?? 15) + Math.max(0, line.qty - 1) * 2;
  });
  return Math.max(...times, 10);
}

export function orderCode(): string {
  return `FD-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`;
}

export function nextOrderStatus(status: string): string | undefined {
  const flow = ['new', 'accepted', 'preparing', 'ready', 'served', 'completed'];
  const index = flow.indexOf(status);
  if (index < 0) return undefined;
  return flow[index + 1];
}
