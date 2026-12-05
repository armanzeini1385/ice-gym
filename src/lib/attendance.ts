import type { AttendanceEvent, Database, GymLocation, Reservation } from '@/types';
import { timeToMinutes } from '@/lib/booking';

export function distanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface GeofenceResult {
  inRange: boolean;
  accurate: boolean;
  distanceM: number;
  idleForMinutes: number;
  gpsValid: boolean;
  messageFa: string;
  messageEn: string;
}

export function evaluateGeofence(
  location: GymLocation,
  position: { lat: number; lng: number; accuracyM: number },
  lastSignalAt: string | undefined,
  now = new Date()
): GeofenceResult {
  const distance = Math.round(distanceMeters(location, position));
  const accurate = position.accuracyM <= location.minAccuracyM;
  const idle = lastSignalAt
    ? Math.round((now.getTime() - new Date(lastSignalAt).getTime()) / 60000)
    : Infinity;
  const gpsValid = idle >= location.cooldownMinutes;
  const inRange = distance <= location.radiusM;
  return {
    inRange,
    accurate,
    distanceM: distance,
    idleForMinutes: Number.isFinite(idle) ? idle : 0,
    gpsValid,
    messageFa: !inRange
      ? 'شما داخل محدوده باشگاه نیستید.'
      : !accurate
        ? 'دقت موقعیت مکانی کافی نیست؛ دوباره تلاش کنید.'
        : !gpsValid
          ? `ثبت حضور تازه‌تر از ${location.cooldownMinutes} دقیقه پیش انجام شده است.`
          : 'موقعیت شما در محدوده باشگاه تأیید شد. برای کسر جلسه، تأیید ورود لازم است.',
    messageEn: !inRange
      ? 'You are outside the club geofence.'
      : !accurate
        ? 'Location accuracy is too low. Try again.'
        : !gpsValid
          ? `A check-in was recorded less than ${location.cooldownMinutes} minutes ago.`
          : 'Your location is inside the club. Entry confirmation is still required to consume a session.'
  };
}

export function todayReservation(
  db: Database,
  userId: string,
  now = new Date()
): Reservation | undefined {  const date = now.toISOString().slice(0, 10);
  const minutes = now.getHours() * 60 + now.getMinutes();
  return db.reservations
    .filter(
      (r) =>
        r.userId === userId &&
        r.date === date &&
        ['confirmed', 'accepted', 'in_progress', 'pending'].includes(r.status)
    )
    .map((r) => ({ r, start: timeToMinutes(r.startTime) }))
    .filter(({ r, start }) => {
      const end = start + r.durationMin;
      return minutes >= start - 60 && minutes <= end + 60;
    })
    .sort((a, b) => Math.abs(a.start - minutes) - Math.abs(b.start - minutes))[0]?.r;
}

export interface VisitToken {
  ok: boolean;
  reservationId?: string;
  expiresAt?: number;
  messageFa: string;
  messageEn: string;
}

export function buildVisitToken(reservationId: string, ttlSeconds = 300, now = Date.now()): string {
  return `KV1.${reservationId}.${Math.floor(now / 1000) + ttlSeconds}`;
}

export function parseVisitToken(token: string, now = Date.now()): VisitToken {
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'KV1') {
    return { ok: false, messageFa: 'کد ورود معتبر نیست.', messageEn: 'This entry code is not valid.' };
  }
  const expiresAt = Number(parts[2]) * 1000;
  if (!Number.isFinite(expiresAt) || expiresAt <= now) {
    return { ok: false, messageFa: 'کد ورود منقضی شده است؛ QR را دوباره بسازید.', messageEn: 'The entry code expired; refresh the QR.' };
  }
  return {
    ok: true,
    reservationId: parts[1],
    expiresAt,
    messageFa: 'کد ورود معتبر است.',
    messageEn: 'The entry code is valid.'
  };
}

export interface CheckInPlan {
  allowed: boolean;
  verified: boolean;
  deduct: boolean;
  code: 'ok' | 'unverified' | 'duplicate' | 'not_in_range' | 'cooldown' | 'no_reservation' | 'outside_window';
  reservation?: Reservation;
  messageFa: string;
  messageEn: string;
}

export function planCheckIn(
  db: Database,
  input: {
    userId: string;
    method: AttendanceEvent['method'];
    reservationId?: string;
    position?: { lat: number; lng: number; accuracyM: number };
    now?: Date;
  }
): CheckInPlan {
  const now = input.now ?? new Date();
  const last = [...db.attendanceEvents]
    .filter((e) => e.userId === input.userId)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  const minutesSince = last
    ? (now.getTime() - new Date(last.at).getTime()) / 60000
    : Infinity;
  if (minutesSince < db.gymLocation.cooldownMinutes) {
    return {
      allowed: false,
      verified: false,
      deduct: false,
      code: 'cooldown',
      messageFa: 'حضور شما به‌تازگی ثبت شده است. کسر مجدد انجام نمی‌شود.',
      messageEn: 'Your attendance was just recorded. No duplicate deduction.'
    };
  }

  const reservation = input.reservationId
    ? db.reservations.find((r) => r.id === input.reservationId)
    : todayReservation(db, input.userId, now);

  const verifiedMethods: AttendanceEvent['method'][] = ['qr', 'kiosk', 'manual', 'reservation'];
  const verified = verifiedMethods.includes(input.method);

  if ((input.method === 'qr' || input.method === 'kiosk') && reservation) {
    const minutes = now.getHours() * 60 + now.getMinutes();
    const start = timeToMinutes(reservation.startTime);
    const end = start + reservation.durationMin;
    const sameDay = reservation.date === now.toISOString().slice(0, 10);
    if (!sameDay || minutes < start - 60 || minutes > end + 60) {
      return {
        allowed: false,
        verified: false,
        deduct: false,
        code: 'outside_window',
        reservation,
        messageFa: 'این کد برای زمان دیگری صادر شده است؛ QR باید نزدیک زمان رزرو ساخته شود.',
        messageEn: 'This code was issued for another time; the QR must be generated close to the booking.'
      };
    }
  }

  let inRange: boolean | undefined;
  if (input.position) {
    const geo = evaluateGeofence(db.gymLocation, input.position, last?.at, now);
    inRange = geo.inRange && geo.accurate;
    if (!inRange) {
      return {
        allowed: false,
        verified: false,
        deduct: false,
        code: 'not_in_range',
        reservation,
        messageFa: geo.messageFa,
        messageEn: geo.messageEn
      };
    }
  }

  if (input.method === 'gps' && !verified) {
    return {
      allowed: true,
      verified: false,
      deduct: false,
      code: 'unverified',
      reservation,
      messageFa: 'سیگنال حضور ثبت شد. برای کسر جلسه، تأیید QR یا پذیرش لازم است.',
      messageEn: 'Location signal recorded. QR or reception confirmation is required to consume a session.'
    };
  }

  if (verified && reservation && (inRange === undefined || input.method !== 'gps')) {
    return {
      allowed: true,
      verified: true,
      deduct: true,
      code: 'ok',
      reservation,
      messageFa: 'حضور تأیید شد. یک جلسه از اعتبار خدمت رزروشده کسر می‌شود.',
      messageEn: 'Attendance verified. One session will be deducted from the booked service.'
    };
  }

  if (verified && !reservation) {
    return {
      allowed: true,
      verified: true,
      deduct: false,
      code: 'no_reservation',
      messageFa: 'حضور ثبت شد، اما رزرو فعالی برای کسر خودکار وجود ندارد.',
      messageEn: 'Attendance recorded, but there is no active reservation to deduct automatically.'
    };
  }

  return {
    allowed: true,
    verified,
    deduct: false,
    code: 'unverified',
    reservation,
    messageFa: 'حضور ثبت شد و در انتظار تأیید است.',
    messageEn: 'Attendance recorded and awaiting verification.'
  };
}
