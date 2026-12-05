import type { Database, Reservation, ReservationStatus, ServiceOffering } from '@/types';
import { uid } from '@/lib/utils';

export const ACTIVE_RESERVATION_STATUSES: ReservationStatus[] = [
  'pending',
  'confirmed',
  'accepted',
  'in_progress',
  'completed'
];

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const normalized = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function addMinutes(time: string, minutes: number): string {
  return minutesToTime(timeToMinutes(time) + minutes);
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function reservationsFor(db: Database, serviceId: string, date: string): Reservation[] {
  return db.reservations.filter((r) => r.serviceId === serviceId && r.date === date);
}

export function slotOccupancy(
  db: Database,
  serviceId: string,
  date: string,
  startTime: string,
  durationMin: number,
  specialistId?: string
): { taken: number; specialistBusy: boolean } {
  const start = timeToMinutes(startTime);
  const end = start + durationMin;
  const list = reservationsFor(db, serviceId, date).filter(
    (r) => ACTIVE_RESERVATION_STATUSES.includes(r.status) || r.status === 'waitlisted'
  );
  let taken = 0;
  let specialistBusy = false;
  for (const reservation of list) {
    const rStart = timeToMinutes(reservation.startTime);
    const rEnd = rStart + reservation.durationMin;
    if (overlaps(start, end, rStart, rEnd)) {
      if (reservation.status !== 'waitlisted') taken += 1;
      if (
        specialistId &&
        reservation.specialistId === specialistId &&
        reservation.status !== 'waitlisted'
      ) {
        specialistBusy = true;
      }
    }
  }
  return { taken, specialistBusy };
}

export interface SlotCheck {
  ok: boolean;
  full: boolean;
  specialistBusy: boolean;
  remaining: number;
  code: 'ok' | 'capacity' | 'specialist' | 'inactive';
  reasonFa: string;
  reasonEn: string;
}

export function checkSlot(
  db: Database,
  service: ServiceOffering,
  date: string,
  startTime: string,
  durationMin: number,
  specialistId?: string
): SlotCheck {
  if (!service.active) {
    return {
      ok: false,
      full: true,
      specialistBusy: false,
      remaining: 0,
      code: 'inactive',
      reasonFa: 'این خدمت در حال حاضر فعال نیست.',
      reasonEn: 'This service is currently inactive.'
    };
  }
  const { taken, specialistBusy } = slotOccupancy(db, service.id, date, startTime, durationMin, specialistId);
  const remaining = Math.max(0, service.capacity - taken);
  if (specialistBusy) {
    return {
      ok: false,
      full: remaining <= 0,
      specialistBusy,
      remaining,
      code: 'specialist',
      reasonFa: 'متخصص انتخابی در این بازه نوبت دیگری دارد.',
      reasonEn: 'The selected specialist already has a booking in this slot.'
    };
  }
  if (remaining <= 0) {
    return {
      ok: false,
      full: true,
      specialistBusy: false,
      remaining: 0,
      code: 'capacity',
      reasonFa: 'ظرفیت این بازه تکمیل است؛ می‌توانید وارد لیست انتظار شوید.',
      reasonEn: 'This slot is full. You can join the waiting list.'
    };
  }
  return {
    ok: true,
    full: false,
    specialistBusy: false,
    remaining,
    code: 'ok',
    reasonFa: '',
    reasonEn: ''
  };
}

export function availableSlots(
  db: Database,
  service: ServiceOffering,
  date: string,
  openTime = '06:00',
  closeTime = '22:00',
  specialistId?: string
): { startTime: string; remaining: number; full: boolean; specialistBusy: boolean }[] {
  const slots: { startTime: string; remaining: number; full: boolean; specialistBusy: boolean }[] = [];
  for (
    let minute = timeToMinutes(openTime);
    minute + service.slotMinutes <= timeToMinutes(closeTime);
    minute += service.slotMinutes
  ) {
    const startTime = minutesToTime(minute);
    const check = checkSlot(db, service, date, startTime, service.slotMinutes, specialistId);
    slots.push({
      startTime,
      remaining: check.remaining,
      full: check.remaining <= 0,
      specialistBusy: check.specialistBusy
    });
  }
  return slots;
}

export function duplicateReservation(
  db: Database,
  userId: string,
  serviceId: string,
  date: string,
  startTime: string
): Reservation | undefined {
  return db.reservations.find(
    (r) =>
      r.userId === userId &&
      r.serviceId === serviceId &&
      r.date === date &&
      r.startTime === startTime &&
      ['pending', 'confirmed', 'accepted', 'in_progress', 'waitlisted'].includes(r.status)
  );
}

export function reservationCode(): string {
  return `KV-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;
}

export function reservationPrice(service: ServiceOffering, durationMin: number): number {
  const baseDuration = service.durations[0] || durationMin;
  if (baseDuration <= 0) return service.price;
  return Math.max(0, Math.round((service.price * durationMin) / baseDuration / 1000) * 1000);
}

export function buildReservation(
  input: {
    userId: string;
    serviceId: string;
    spaceId: string;
    specialistId?: string;
    date: string;
    startTime: string;
    durationMin: number;
    note?: string;
    vehicleType?: string;
    consent?: boolean;
  },
  status: ReservationStatus
): Reservation {
  const now = new Date().toISOString();
  return {
    id: uid('res'),
    code: reservationCode(),
    ...input,
    status,
    stage: status === 'waitlisted' ? 'waitlisted' : undefined,
    createdAt: now,
    updatedAt: now,
    history: [{ at: now, status, actorId: input.userId, note: input.note }]
  };
}

export function nextStatuses(status: ReservationStatus): ReservationStatus[] {
  const map: Record<ReservationStatus, ReservationStatus[]> = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['accepted', 'cancelled', 'no_show'],
    accepted: ['in_progress', 'cancelled', 'no_show'],
    in_progress: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
    no_show: [],
    waitlisted: ['cancelled']
  };
  return map[status];
}

export function userReservationList(db: Database, userId: string): Reservation[] {
  return db.reservations
    .filter((r) => r.userId === userId)
    .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
}

export function waitlistPosition(db: Database, reservation: Reservation): number {
  if (reservation.status !== 'waitlisted') return 0;
  const list = reservationsFor(db, reservation.serviceId, reservation.date)
    .filter((r) => r.status === 'waitlisted' && r.startTime === reservation.startTime)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return list.findIndex((r) => r.id === reservation.id) + 1;
}

export function promoteWaitlist(
  db: Database,
  service: ServiceOffering,
  date: string,
  startTime: string,
  durationMin: number
): string | undefined {
  const check = checkSlot(db, service, date, startTime, durationMin);
  if (!check.ok) return undefined;
  const next = reservationsFor(db, service.id, date)
    .filter((r) => r.status === 'waitlisted' && r.startTime === startTime)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  return next?.userId;
}
