import type {
  AttendanceEvent,
  BlogPost,
  ClubSpace,
  Coupon,
  DeliveryTiming,
  FoodOrder,
  FoodOrderItem,
  MenuItem,
  PhotoBoothSession,
  Reservation,
  ReservationStatus,
  ServiceOffering,
  ThemeSettings,
  WalletCredit,
  WalletServiceType
} from '@/types';
import type { Store } from '@/stores/database';
import { dayKey, nowIso, uid } from '@/lib/utils';
import {
  buildReservation,
  checkSlot,
  duplicateReservation,
  nextStatuses,
  reservationPrice
} from '@/lib/booking';
import { SERVICE_TO_WALLET, planConsumption, findConsumableCredit } from '@/lib/wallet';
import { planCheckIn } from '@/lib/attendance';
import { planMembershipConsumption } from '@/lib/membership';
import { checkStock, orderPrepMinutes, resolveDelivery, workoutWindow, soldToday } from '@/lib/food';
import { applyDiscount, normalizeCouponCode, orderSubtotal, usageRecord, validateCoupon } from '@/lib/discounts';

type Set = (partial: Partial<Store> | ((s: Store) => Partial<Store>)) => void;
type Get = () => Store;

export interface CheckInResult {
  ok: boolean;
  code: string;
  messageFa: string;
  messageEn: string;
  event?: AttendanceEvent;
  deducted?: boolean;
  creditTitleFa?: string;
  remaining?: number;
}

export interface ReservationResult {
  ok: boolean;
  waitlisted?: boolean;
  code: string;
  messageFa: string;
  messageEn: string;
  reservation?: Reservation;
}

export interface OrderResult {
  ok: boolean;
  code: string;
  messageFa: string;
  messageEn: string;
  order?: FoodOrder;
  suggestedTime?: string;
}

function notify(
  userId: string,
  kind: 'service' | 'system' | 'membership',
  titleFa: string,
  titleEn: string,
  bodyFa: string,
  bodyEn: string
) {
  return {
    id: uid('n'),
    userId,
    kind,
    titleFa,
    titleEn,
    bodyFa,
    bodyEn,
    read: false,
    createdAt: nowIso(),
    channel: 'in_app' as const
  };
}

function audit(actorId: string, action: string, entity: string, detail: string) {
  return { id: uid('aud'), at: nowIso(), actorId, action, entity, detail };
}

export interface EcosystemActions {
  createReservation: (input: {
    userId: string;
    serviceId: string;
    specialistId?: string;
    date: string;
    startTime: string;
    durationMin: number;
    note?: string;
    vehicleType?: string;
    consent?: boolean;
    couponCode?: string;
    actorId?: string;
    override?: boolean;
  }) => ReservationResult;
  cancelReservation: (reservationId: string, actorId: string) => void;
  updateReservationStatus: (
    reservationId: string,
    status: ReservationStatus,
    actorId: string,
    note?: string
  ) => void;
  updateReservationStage: (reservationId: string, stage: string, actorId: string) => void;

  saveSpace: (space: ClubSpace, actorId: string) => void;
  saveService: (service: ServiceOffering, actorId: string) => void;

  saveMenuItem: (item: MenuItem, actorId: string) => void;
  saveCoupon: (coupon: Coupon, actorId: string) => void;
  deleteCoupon: (couponId: string, actorId: string) => void;

  saveBlogPost: (post: BlogPost, actorId: string) => void;
  deleteBlogPost: (postId: string, actorId: string) => void;

  grantWalletCredit: (
    userId: string,
    input: {
      serviceType: WalletServiceType;
      titleFa: string;
      titleEn: string;
      total: number;
      expiryDays: number;
      source: string;
    },
    actorId: string
  ) => void;
  adjustWalletCredit: (creditId: string, delta: number, actorId: string, noteFa: string, noteEn: string) => void;

  recordCheckIn: (input: {
    userId: string;
    method: AttendanceEvent['method'];
    reservationId?: string;
    position?: { lat: number; lng: number; accuracyM: number };
    actorId?: string;
  }) => CheckInResult;

  createFoodOrder: (input: {
    userId: string;
    items: { itemId: string; qty: number }[];
    fulfillment: 'dine_in' | 'takeaway';
    timing: DeliveryTiming;
    customTime?: string;
    couponCode?: string;
    note?: string;
  }) => OrderResult;
  setOrderStatus: (orderId: string, status: FoodOrder['status'], actorId: string) => void;
  cancelFoodOrder: (orderId: string, actorId: string) => void;

  savePhotoBooth: (session: PhotoBoothSession) => void;
  deletePhotoBooth: (sessionId: string) => void;
  setTheme: (patch: Partial<ThemeSettings>, actorId: string) => void;
}

export function createEcosystemActions(set: Set, get: Get): EcosystemActions {
  return {
    createReservation: (input) => {
      const state = get();
      const service = state.services.find((s) => s.id === input.serviceId);
      const space = state.spaces.find((sp) => sp.id === service?.spaceId);
      const actor = input.actorId ?? input.userId;
      const actorUser = state.users.find((u) => u.id === actor);
      if (!service || !space) {
        return { ok: false, code: 'missing', messageFa: 'خدمت پیدا نشد.', messageEn: 'Service not found.' };
      }
      const existing = duplicateReservation(state, input.userId, service.id, input.date, input.startTime);
      if (existing) {
        return {
          ok: false,
          code: 'duplicate',
          messageFa: 'برای این خدمت در این ساعت یک رزرو فعال دارید.',
          messageEn: 'You already have an active booking for this service and time.',
          reservation: existing
        };
      }
      if (service.requiresConsent && !input.consent) {
        return {
          ok: false,
          code: 'consent',
          messageFa: 'تأیید چک‌لیست سلامت و منع مصرف الزامی است.',
          messageEn: 'The health and contraindication checklist must be confirmed.'
        };
      }
      const isStaff = ['admin', 'super_admin', 'manager', 'receptionist'].includes(actorUser?.role ?? '');
      const walletType = SERVICE_TO_WALLET[service.category];
      if (!input.override && !isStaff && walletType) {
        const credit = findConsumableCredit(state, input.userId, walletType);
        if (!credit) {
          return {
            ok: false,
            code: 'no_credit',
            messageFa: 'برای این خدمت جلسه باقی‌مانده ندارید. برای خرید یا اصلاح اعتبار با پذیرش تماس بگیرید.',
            messageEn: 'You have no remaining sessions for this service. Contact reception to purchase or adjust credit.'
          };
        }
      }
      const check = checkSlot(state, service, input.date, input.startTime, input.durationMin, input.specialistId);
      if (check.code === 'specialist') {
        return { ok: false, code: 'specialist', messageFa: check.reasonFa, messageEn: check.reasonEn };
      }
      const waitlisted = check.code === 'capacity';
      const status: ReservationStatus = waitlisted ? 'waitlisted' : isStaff ? 'confirmed' : 'pending';
      const basePrice = reservationPrice(service, input.durationMin);
      let discountCode: string | undefined;
      let discountAmount = 0;
      let couponId: string | undefined;
      if (input.couponCode?.trim()) {
        const couponCheck = validateCoupon(state, {
          code: input.couponCode,
          amount: basePrice,
          scope: service.category,
          userId: input.userId
        });
        if (!couponCheck.ok) {
          return { ok: false, code: couponCheck.code, messageFa: couponCheck.reasonFa, messageEn: couponCheck.reasonEn };
        }
        discountCode = normalizeCouponCode(input.couponCode);
        discountAmount = couponCheck.discount;
        couponId = couponCheck.coupon?.id;
      }
      const total = applyDiscount(basePrice, discountAmount);
      const reservation: Reservation = {
        ...buildReservation(
          {
            userId: input.userId,
            serviceId: service.id,
            spaceId: space.id,
            specialistId: input.specialistId,
            date: input.date,
            startTime: input.startTime,
            durationMin: input.durationMin,
            note: input.note,
            vehicleType: input.vehicleType,
            consent: input.consent
          },
          status
        ),
        price: basePrice,
        discountCode,
        discountAmount,
        total
      };
      set((s) => ({
        reservations: [reservation, ...s.reservations],
        coupons: couponId
          ? s.coupons.map((c) =>
              c.id === couponId ? { ...c, usages: [...c.usages, usageRecord(input.userId, reservation.id, discountAmount)] } : c
            )
          : s.coupons,
        notifications: [
          notify(
            input.userId,
            'service',
            waitlisted ? 'ورود به لیست انتظار' : 'رزرو ثبت شد',
            waitlisted ? 'Added to waiting list' : 'Reservation confirmed',
            waitlisted
              ? `ظرفیت ${service.nameFa} در ${input.startTime} تکمیل است. در صورت آزاد شدن، پیام می‌گیرید.`
              : `${service.nameFa} — ${input.date} ساعت ${input.startTime}`,
            waitlisted
              ? `${service.nameEn} is full at ${input.startTime}. You will be notified if a place opens.`
              : `${service.nameEn} — ${input.date} at ${input.startTime}`
          ),
          ...s.notifications
        ],
        auditLogs: [audit(actor, 'reservation.create', 'reservation', `${service.id} ${input.date} ${input.startTime}`), ...s.auditLogs]
      }));
      return {
        ok: true,
        waitlisted,
        code: waitlisted ? 'waitlisted' : 'ok',
        messageFa: waitlisted
          ? 'ظرفیت تکمیل بود؛ در لیست انتظار قرار گرفتید.'
          : isStaff
            ? 'رزرو برای عضو ثبت شد.'
            : 'رزرو شما ثبت شد و در انتظار تأیید است.',
        messageEn: waitlisted
          ? 'The slot was full; you joined the waiting list.'
          : isStaff
            ? 'The reservation was created for the member.'
            : 'Your reservation was created and is pending confirmation.',
        reservation
      };
    },

    cancelReservation: (reservationId, actorId) =>
      set((s) => {
        const target = s.reservations.find((r) => r.id === reservationId);
        if (!target || ['cancelled', 'completed', 'no_show'].includes(target.status)) return s;
        const wasActive = ['confirmed', 'accepted', 'in_progress', 'pending'].includes(target.status);
        const reservations = s.reservations.map((r) =>
          r.id === reservationId
            ? {
                ...r,
                status: 'cancelled' as ReservationStatus,
                updatedAt: nowIso(),
                history: [...r.history, { at: nowIso(), status: 'cancelled' as ReservationStatus, actorId }]
              }
            : r
        );
        const service = s.services.find((sv) => sv.id === target.serviceId);
        let notifications = s.notifications;
        let promotedUserId: string | undefined;
        if (wasActive && service) {
          const next = s.reservations
            .filter(
              (r) => r.serviceId === target.serviceId && r.date === target.date && r.startTime === target.startTime && r.status === 'waitlisted'
            )
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
          if (next) {
            promotedUserId = next.userId;
            const index = reservations.findIndex((r) => r.id === next.id);
            if (index >= 0) {
              reservations[index] = {
                ...reservations[index],
                status: 'confirmed',
                updatedAt: nowIso(),
                history: [...reservations[index].history, { at: nowIso(), status: 'confirmed', actorId: 'system' }]
              };
            }
            notifications = [
              notify(
                next.userId,
                'service',
                'ظرفیت آزاد شد',
                'A place opened up',
                `رزرو ${service.nameFa} شما از لیست انتظار تأیید شد.`,
                `Your ${service.nameEn} booking moved from the waiting list to confirmed.`
              ),
              ...notifications
            ];
          }
        }
        return {
          reservations,
          notifications,
          auditLogs: [audit(actorId, 'reservation.cancel', 'reservation', reservationId), ...s.auditLogs]
        };
      }),

    updateReservationStatus: (reservationId, status, actorId, note) =>
      set((s) => {
        const target = s.reservations.find((r) => r.id === reservationId);
        if (!target) return s;
        if (status !== target.status && !nextStatuses(target.status).includes(status)) {
          return s;
        }
        const reservations = s.reservations.map((r) =>
          r.id === reservationId
            ? {
                ...r,
                status,
                stage: status === 'completed' ? r.stage : r.stage,
                updatedAt: nowIso(),
                history: [...r.history, { at: nowIso(), status, actorId, note }]
              }
            : r
        );
        const service = s.services.find((sv) => sv.id === target.serviceId);
        return {
          reservations,
          notifications: [
            notify(
              target.userId,
              'service',
              'وضعیت رزرو به‌روزرسانی شد',
              'Reservation status updated',
              `رزرو ${service?.nameFa ?? ''}: ${status}`,
              `Reservation ${service?.nameEn ?? ''}: ${status}`
            ),
            ...s.notifications
          ],
          auditLogs: [audit(actorId, `reservation.${status}`, 'reservation', reservationId), ...s.auditLogs]
        };
      }),

    updateReservationStage: (reservationId, stage, actorId) =>
      set((s) => ({
        reservations: s.reservations.map((r) =>
          r.id === reservationId
            ? { ...r, stage, updatedAt: nowIso(), history: [...r.history, { at: nowIso(), status: r.status, actorId, note: stage }] }
            : r
        ),
        auditLogs: [audit(actorId, 'reservation.stage', 'reservation', `${reservationId}:${stage}`), ...s.auditLogs]
      })),

    saveSpace: (space, actorId) =>
      set((s) => {
        const exists = s.spaces.some((sp) => sp.id === space.id);
        return {
          spaces: exists ? s.spaces.map((sp) => (sp.id === space.id ? space : sp)) : [...s.spaces, space],
          auditLogs: [audit(actorId, exists ? 'space.update' : 'space.create', 'space', space.slug), ...s.auditLogs]
        };
      }),

    saveService: (service, actorId) =>
      set((s) => {
        const exists = s.services.some((sv) => sv.id === service.id);
        return {
          services: exists ? s.services.map((sv) => (sv.id === service.id ? service : sv)) : [...s.services, service],
          auditLogs: [audit(actorId, exists ? 'service.update' : 'service.create', 'service', service.slug), ...s.auditLogs]
        };
      }),

    saveMenuItem: (item, actorId) =>
      set((s) => {
        const exists = s.menuItems.some((m) => m.id === item.id);
        return {
          menuItems: exists ? s.menuItems.map((m) => (m.id === item.id ? item : m)) : [...s.menuItems, item],
          auditLogs: [audit(actorId, exists ? 'menu.update' : 'menu.create', 'menu_item', item.nameFa), ...s.auditLogs]
        };
      }),

    saveCoupon: (coupon, actorId) =>
      set((s) => {
        const exists = s.coupons.some((c) => c.id === coupon.id);
        return {
          coupons: exists ? s.coupons.map((c) => (c.id === coupon.id ? coupon : c)) : [...s.coupons, coupon],
          auditLogs: [audit(actorId, exists ? 'coupon.update' : 'coupon.create', 'coupon', coupon.code), ...s.auditLogs]
        };
      }),

    deleteCoupon: (couponId, actorId) =>
      set((s) => ({
        coupons: s.coupons.filter((c) => c.id !== couponId),
        auditLogs: [audit(actorId, 'coupon.delete', 'coupon', couponId), ...s.auditLogs]
      })),

    saveBlogPost: (post, actorId) =>
      set((s) => {
        const exists = s.blogPosts.some((p) => p.id === post.id);
        return {
          blogPosts: exists ? s.blogPosts.map((p) => (p.id === post.id ? { ...post, updatedAt: nowIso() } : p)) : [post, ...s.blogPosts],
          auditLogs: [audit(actorId, exists ? 'blog.update' : 'blog.create', 'blog_post', post.slug), ...s.auditLogs]
        };
      }),

    deleteBlogPost: (postId, actorId) =>
      set((s) => ({
        blogPosts: s.blogPosts.filter((p) => p.id !== postId),
        auditLogs: [audit(actorId, 'blog.delete', 'blog_post', postId), ...s.auditLogs]
      })),

    grantWalletCredit: (userId, input, actorId) =>
      set((s) => {
        const credit: WalletCredit = {
          id: uid('wc'),
          userId,
          serviceType: input.serviceType,
          titleFa: input.titleFa,
          titleEn: input.titleEn,
          totalSessions: input.total,
          startAt: nowIso(),
          expiresAt: new Date(Date.now() + input.expiryDays * 86400000).toISOString(),
          status: 'active',
          source: input.source,
          rulesFa: 'هر حضور تأییدشده یک جلسه مصرف می‌کند. جلسه مصرف‌نشده تا تاریخ انقضا معتبر است.',
          rulesEn: 'Each verified visit consumes one session. Unused sessions remain valid until expiry.'
        };
        return {
          walletCredits: [credit, ...s.walletCredits],
          walletTransactions: [
            {
              id: uid('wtx'),
              creditId: credit.id,
              userId,
              delta: input.total,
              kind: 'grant',
              noteFa: `افزایش ${input.total} جلسه`,
              noteEn: `${input.total} sessions granted`,
              actorId,
              at: nowIso()
            },
            ...s.walletTransactions
          ],
          notifications: [
            notify(
              userId,
              'membership',
              'اعتبار جدید اضافه شد',
              'New credit added',
              `${input.titleFa}: ${input.total} جلسه`,
              `${input.titleEn}: ${input.total} sessions`
            ),
            ...s.notifications
          ],
          auditLogs: [audit(actorId, 'wallet.grant', 'wallet_credit', `${credit.id}:${input.total}`), ...s.auditLogs]
        };
      }),

    adjustWalletCredit: (creditId, delta, actorId, noteFa, noteEn) =>
      set((s) => {
        const credit = s.walletCredits.find((c) => c.id === creditId);
        if (!credit) return s;
        const transaction = {
          id: uid('wtx'),
          creditId,
          userId: credit.userId,
          delta,
          kind: 'adjust' as const,
          noteFa,
          noteEn,
          actorId,
          at: nowIso()
        };
        return {
          walletTransactions: [transaction, ...s.walletTransactions],
          auditLogs: [audit(actorId, 'wallet.adjust', 'wallet_credit', `${creditId}:${delta > 0 ? '+' : ''}${delta}`), ...s.auditLogs]
        };
      }),

    recordCheckIn: (input) => {
      const state = get();
      const plan = planCheckIn(state, input);
      if (!plan.allowed) {
        return { ok: false, code: plan.code, messageFa: plan.messageFa, messageEn: plan.messageEn };
      }
      const event: AttendanceEvent = {
        id: uid('ae'),
        userId: input.userId,
        method: input.method,
        at: nowIso(),
        verified: plan.verified,
        reservationId: plan.reservation?.id,
        serviceId: plan.reservation?.serviceId,
        distanceM: input.position
          ? Math.round(
              Math.sqrt(
                ((input.position.lat - state.gymLocation.lat) * 111320) ** 2 +
                  ((input.position.lng - state.gymLocation.lng) * 111320 * Math.cos((state.gymLocation.lat * Math.PI) / 180)) ** 2
              )
            )
          : undefined,
        noteFa: plan.messageFa,
        noteEn: plan.messageEn
      };
      const appendAttendance = (
        s: { attendanceEvents: AttendanceEvent[]; attendance: typeof state.attendance },
        noteFa?: string,
        noteEn?: string
      ) => ({
        attendanceEvents: [
          { ...event, noteFa: noteFa ?? event.noteFa, noteEn: noteEn ?? event.noteEn },
          ...s.attendanceEvents
        ],
        attendance: [
          { id: uid('att'), userId: input.userId, at: event.at, source: (input.method === 'manual' ? 'manual' : 'gate') as 'manual' | 'gate' },
          ...s.attendance
        ]
      });
      const service = plan.reservation
        ? state.services.find((sv) => sv.id === plan.reservation?.serviceId)
        : undefined;
      const walletType = service ? SERVICE_TO_WALLET[service.category] : undefined;
      const isTrainingVisit = !service || service.category === 'training';

      // GPS-only signals never authorize a deduction.
      if (!plan.verified) {
        set((s) => ({
          ...appendAttendance(s),
          auditLogs: [audit(input.actorId ?? input.userId, 'attendance.signal', 'attendance', event.id), ...s.auditLogs]
        }));
        return { ok: true, code: plan.code, messageFa: plan.messageFa, messageEn: plan.messageEn, event };
      }

      // Non-training services (pool, recovery, aqua therapy...) consume their own credit only.
      if (walletType && service && !isTrainingVisit) {
        const consumption = planConsumption(state, {
          userId: input.userId,
          serviceType: walletType,
          serviceId: service.id,
          reservationId: plan.reservation?.id,
          attendanceId: event.id
        });
        if (!consumption.ok || !consumption.credit || !consumption.transaction) {
          set((s) => ({
            ...appendAttendance(s, consumption.reasonFa, consumption.reasonEn),
            notifications: [
              notify(input.userId, 'membership', 'کسر اعتبار انجام نشد', 'Service credit not deducted', consumption.reasonFa, consumption.reasonEn),
              ...s.notifications
            ]
          }));
          return { ok: false, code: consumption.code, messageFa: consumption.reasonFa, messageEn: consumption.reasonEn, event };
        }
        const consumptionRow = {
          id: uid('cons'),
          userId: input.userId,
          serviceId: service.id,
          reservationId: plan.reservation?.id,
          creditId: consumption.credit.id,
          transactionId: consumption.transaction.id,
          attendanceId: event.id,
          at: nowIso(),
          idempotencyKey: `${input.userId}|${service.id}|${plan.reservation?.id ?? event.id}`
        };
        const remaining =
          state.walletTransactions
            .filter((t) => t.creditId === consumption.credit!.id)
            .reduce((sum, t) => sum + t.delta, 0) - 1;
        set((s) => ({
          attendanceEvents: [{ ...event, creditId: consumption.credit!.id }, ...s.attendanceEvents],
          attendance: [
            { id: uid('att'), userId: input.userId, at: event.at, source: input.method === 'manual' ? 'manual' : 'gate' },
            ...s.attendance
          ],
          walletTransactions: [consumption.transaction!, ...s.walletTransactions],
          sessionConsumptions: [consumptionRow, ...s.sessionConsumptions],
          reservations: s.reservations.map((r) =>
            r.id === plan.reservation!.id
              ? { ...r, status: 'in_progress' as ReservationStatus, updatedAt: nowIso(), history: [...r.history, { at: nowIso(), status: 'in_progress' as ReservationStatus, actorId: input.actorId ?? 'system' }] }
              : r
          ),
          notifications: [
            notify(
              input.userId,
              'membership',
              'یک جلسه کسر شد',
              'One session deducted',
              `${consumption.credit!.titleFa} — باقی‌مانده: ${remaining}`,
              `${consumption.credit!.titleEn} — remaining: ${remaining}`
            ),
            ...s.notifications
          ],
          auditLogs: [audit(input.actorId ?? 'system', 'wallet.consume', 'wallet_credit', consumptionRow.idempotencyKey), ...s.auditLogs]
        }));
        return {
          ok: true,
          code: 'ok',
          messageFa: `حضور تأیید و یک جلسه کسر شد. باقی‌مانده: ${remaining}`,
          messageEn: `Attendance verified and one session deducted. Remaining: ${remaining}`,
          event,
          deducted: true,
          creditTitleFa: consumption.credit.titleFa,
          remaining
        };
      }

      // Training visits consume one main-membership session.
      const membershipPlan = planMembershipConsumption(state, {
        userId: input.userId,
        attendanceId: event.id,
        reservationId: plan.reservation?.id
      });
      if (membershipPlan.code === 'ok' && membershipPlan.transaction) {
        const remaining = membershipPlan.remaining ?? null;
        set((s) => ({
          attendanceEvents: [{ ...event, noteFa: membershipPlan.reasonFa, noteEn: membershipPlan.reasonEn }, ...s.attendanceEvents],
          attendance: [
            { id: uid('att'), userId: input.userId, at: event.at, source: input.method === 'manual' ? 'manual' : 'gate' },
            ...s.attendance
          ],
          membershipTransactions: [membershipPlan.transaction!, ...s.membershipTransactions],
          notifications: [
            notify(
              input.userId,
              'membership',
              'یک جلسه از اشتراک کسر شد',
              'One membership session deducted',
              membershipPlan.reasonFa,
              membershipPlan.reasonEn
            ),
            ...s.notifications
          ],
          auditLogs: [audit(input.actorId ?? 'system', 'membership.consume', 'membership', membershipPlan.membership!.id), ...s.auditLogs]
        }));
        return {
          ok: true,
          code: 'ok',
          messageFa: membershipPlan.reasonFa,
          messageEn: membershipPlan.reasonEn,
          event,
          deducted: true,
          creditTitleFa: membershipPlan.membership?.planId,
          remaining: remaining ?? undefined
        };
      }
      if (membershipPlan.code === 'unlimited') {
        set((s) => ({
          ...appendAttendance(s, membershipPlan.reasonFa, membershipPlan.reasonEn),
          auditLogs: [audit(input.actorId ?? input.userId, 'attendance.unlimited', 'membership', membershipPlan.membership!.id), ...s.auditLogs]
        }));
        return {
          ok: true,
          code: 'unlimited',
          messageFa: membershipPlan.reasonFa,
          messageEn: membershipPlan.reasonEn,
          event
        };
      }
      if (membershipPlan.code === 'duplicate') {
        set((s) => ({
          ...appendAttendance(s, membershipPlan.reasonFa, membershipPlan.reasonEn),
          auditLogs: [audit(input.actorId ?? input.userId, 'attendance.duplicate', 'attendance', event.id), ...s.auditLogs]
        }));
        return { ok: true, code: 'duplicate', messageFa: membershipPlan.reasonFa, messageEn: membershipPlan.reasonEn, event };
      }
      const showAdmin = membershipPlan.code === 'no_membership' || membershipPlan.code === 'no_sessions';
      set((s) => ({
        ...appendAttendance(s, membershipPlan.reasonFa, membershipPlan.reasonEn),
        notifications: showAdmin
          ? [
              notify('u-admin', 'membership', 'حضور بدون کسر جلسه', 'Attendance without deduction', membershipPlan.reasonFa, membershipPlan.reasonEn),
              ...s.notifications
            ]
          : s.notifications,
        auditLogs: [audit(input.actorId ?? input.userId, 'attendance.no_deduction', 'membership', membershipPlan.code), ...s.auditLogs]
      }));
      return {
        ok: true,
        code: membershipPlan.code,
        messageFa: membershipPlan.reasonFa,
        messageEn: membershipPlan.reasonEn,
        event
      };
    },

    createFoodOrder: (input) => {
      const state = get();
      if (!input.items.length) {
        return { ok: false, code: 'empty', messageFa: 'سبد سفارش خالی است.', messageEn: 'The order cart is empty.' };
      }
      const date = dayKey(new Date());
      const lines: FoodOrderItem[] = [];
      for (const line of input.items) {
        const item = state.menuItems.find((m) => m.id === line.itemId);
        if (!item || !item.active) {
          return { ok: false, code: 'missing', messageFa: 'یکی از آیتم‌ها موجود نیست.', messageEn: 'One of the items is unavailable.' };
        }
        lines.push({
          itemId: item.id,
          qty: line.qty,
          nameFa: item.nameFa,
          nameEn: item.nameEn,
          unitPrice: item.price,
          kcal: item.kcal,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat
        });
      }
      const stock = checkStock(state, lines, date);
      if (!stock.ok) {
        const first = stock.failed[0];
        return {
          ok: false,
          code: 'stock',
          messageFa: `موجودی ${first.itemFa} کافی نیست (باقی‌مانده ${first.remaining}).`,
          messageEn: `Not enough stock for ${first.itemEn} (${first.remaining} left).`
        };
      }
      const prep = orderPrepMinutes(lines, state.menuItems);
      const window = workoutWindow(state, input.userId);
      const delivery = resolveDelivery(input.timing, window, prep, {
        customTime: input.customTime,
        kitchenOpen: true
      });
      if (!delivery.ok) {
        return {
          ok: false,
          code: delivery.code,
          messageFa: delivery.reasonFa,
          messageEn: delivery.reasonEn,
          suggestedTime: delivery.suggestedTime
        };
      }
      const subtotal = orderSubtotal(lines);
      let discountAmount = 0;
      let couponCode: string | undefined;
      if (input.couponCode?.trim()) {
        const check = validateCoupon(state, {
          code: input.couponCode,
          amount: subtotal,
          scope: 'food',
          userId: input.userId
        });
        if (!check.ok) {
          return { ok: false, code: check.code, messageFa: check.reasonFa, messageEn: check.reasonEn };
        }
        discountAmount = check.discount;
        couponCode = normalizeCouponCode(input.couponCode);
      }
      const order: FoodOrder = {
        id: uid('ord'),
        code: `FD-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`,
        userId: input.userId,
        items: lines,
        fulfillment: input.fulfillment,
        timing: input.timing,
        scheduledAt: delivery.scheduledAt!,
        requestedTime: input.customTime,
        status: 'new',
        subtotal,
        discountCode: couponCode,
        discountAmount,
        total: subtotal - discountAmount,
        note: input.note,
        createdAt: nowIso(),
        updatedAt: nowIso()
      };
      set((s) => ({
        foodOrders: [order, ...s.foodOrders],
        coupons: couponCode
          ? s.coupons.map((c) =>
              normalizeCouponCode(c.code) === couponCode
                ? { ...c, usages: [...c.usages, { userId: input.userId, refId: order.id, amount: discountAmount, at: nowIso() }] }
                : c
            )
          : s.coupons,
        notifications: [
          notify(
            input.userId,
            'system',
            'سفارش غذا ثبت شد',
            'Food order placed',
            `کد ${order.code} — تحویل ${new Date(order.scheduledAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}`,
            `Order ${order.code} — delivery ${new Date(order.scheduledAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
          ),
          notify('u-chef', 'system', 'سفارش جدید آشپزخانه', 'New kitchen order', `${order.code} — ${lines.length} آیتم`, `${order.code} — ${lines.length} items`),
          ...s.notifications
        ],
        auditLogs: [audit(input.userId, 'food.order', 'food_order', order.code), ...s.auditLogs]
      }));
      return {
        ok: true,
        code: 'ok',
        messageFa: `سفارش ثبت شد. زمان تحویل: ${new Date(order.scheduledAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}`,
        messageEn: `Order placed. Delivery: ${new Date(order.scheduledAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`,
        order
      };
    },

    setOrderStatus: (orderId, status, actorId) =>
      set((s) => {
        const order = s.foodOrders.find((o) => o.id === orderId);
        if (!order) return s;
        const flow = ['new', 'accepted', 'preparing', 'ready', 'served', 'completed'];
        if (status !== 'cancelled' && status !== 'rejected') {
          const currentIndex = flow.indexOf(order.status);
          const nextIndex = flow.indexOf(status);
          if (nextIndex <= currentIndex) return s;
        }
        const updatedAt = nowIso();
        return {
          foodOrders: s.foodOrders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  updatedAt,
                  acceptedAt: status === 'accepted' ? updatedAt : o.acceptedAt,
                  readyAt: status === 'ready' ? updatedAt : o.readyAt
                }
              : o
          ),
          notifications: [
            notify(
              order.userId,
              'system',
              'وضعیت سفارش تغییر کرد',
              'Order status updated',
              `سفارش ${order.code}: ${status}`,
              `Order ${order.code}: ${status}`
            ),
            ...s.notifications
          ],
          auditLogs: [audit(actorId, `order.${status}`, 'food_order', order.code), ...s.auditLogs]
        };
      }),

    cancelFoodOrder: (orderId, actorId) =>
      set((s) => {
        const order = s.foodOrders.find((o) => o.id === orderId);
        if (!order || ['completed', 'cancelled', 'served', 'picked_up'].includes(order.status)) return s;
        return {
          foodOrders: s.foodOrders.map((o) =>
            o.id === orderId ? { ...o, status: 'cancelled' as const, updatedAt: nowIso() } : o
          ),
          auditLogs: [audit(actorId, 'order.cancel', 'food_order', order.code), ...s.auditLogs]
        };
      }),

    savePhotoBooth: (session) => set((s) => ({ photoBooth: [session, ...s.photoBooth] })),

    deletePhotoBooth: (sessionId) =>
      set((s) => ({ photoBooth: s.photoBooth.filter((session) => session.id !== sessionId) })),

    setTheme: (patch, actorId) =>
      set((s) => ({
        theme: { ...s.theme, ...patch, updatedAt: nowIso() },
        auditLogs: [audit(actorId, 'theme.update', 'theme', Object.keys(patch).join(',')), ...s.auditLogs]
      }))
  };
}
