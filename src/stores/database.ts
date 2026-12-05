import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Achievement,
  AppNotification,
  AthleteProfile,
  Attendance,
  AuditLog,
  BodyMeasurement,
  Campaign,
  Challenge,
  ChatMessage,
  CoachFeedback,
  Database,
  Equipment,
  Expense,
  FoodAnalysis,
  FoodLog,
  KnowledgeDoc,
  LockerAssignment,
  LockerUnit,
  Membership,
  MembershipPlan,
  MembershipStatus,
  NotificationPrefs,
  NutritionPlan,
  Payment,
  PlanExercise,
  PlanStatus,
  Post,
  ProgressPhoto,
  RecoveryLog,
  Role,
  SetEntry,
  User,
  UserAchievement,
  VipPackage,
  WorkoutDay,
  WorkoutPlan,
  WorkoutSession
} from '@/types';
import { buildSeedDatabase } from '@/data/seed';
import { createEcosystemActions, type EcosystemActions } from '@/stores/ecosystem';
import { dayKey, monthKey, nowIso, uid } from '@/lib/utils';
import { evaluateAchievements } from '@/lib/gamification';
import { normalizeCouponCode, usageRecord, validateCoupon } from '@/lib/discounts';
import {
  activeLockerAssignment,
  lockerAvailable,
  planMembershipConsumption,
  purchaseLocker,
  purchaseMembership,
  purchaseVip
} from '@/lib/membership';

const PERSIST_KEY = 'keivan-fitness-db';
const PERSIST_VERSION = 4;

function invoiceNo(): string {
  const n = Date.now().toString().slice(-7);
  return `INV-${n}`;
}

function makeNotification(
  userId: string,
  kind: AppNotification['kind'],
  titleFa: string,
  titleEn: string,
  bodyFa: string,
  bodyEn: string
): AppNotification {
  return {
    id: uid('n'),
    userId,
    titleFa,
    titleEn,
    bodyFa,
    bodyEn,
    kind,
    read: false,
    createdAt: nowIso(),
    channel: 'in_app'
  };
}

function auditEntry(actorId: string, action: string, entity: string, detail: string): AuditLog {
  return { id: uid('aud'), at: nowIso(), actorId, action, entity, detail };
}

function applyAchievements(state: Database, userId: string): Partial<Database> | null {
  const keys = evaluateAchievements(state, userId);
  if (!keys.length) return null;
  const earned = keys
    .map((k) => state.achievements.find((a) => a.key === k))
    .filter((a): a is Achievement => Boolean(a));
  if (!earned.length) return null;
  const additions: UserAchievement[] = earned.map((a) => ({
    userId,
    achievementId: a.id,
    earnedAt: nowIso()
  }));
  const notifications: AppNotification[] = earned.map((a) =>
    makeNotification(
      userId,
      'achievement',
      `نشان جدید: ${a.titleFa}`,
      `New badge: ${a.titleEn}`,
      a.descFa,
      a.descEn
    )
  );
  return {
    userAchievements: [...state.userAchievements, ...additions],
    notifications: [...notifications, ...state.notifications]
  };
}

export interface NewMemberInput {
  nameFa: string;
  nameEn?: string;
  email: string;
  phone: string;
  gender: 'male' | 'female';
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  goal: AthleteProfile['goal'];
  experience: AthleteProfile['experience'];
  trainingDays: number;
  activityLevel: AthleteProfile['activityLevel'];
  planId: string;
  coachId?: string;
}

export interface NewStaffInput {
  nameFa: string;
  nameEn?: string;
  email: string;
  phone: string;
  role: Role;
  titleFa?: string;
  titleEn?: string;
}

interface Actions extends EcosystemActions {
  login: (userId: string) => void;
  logout: () => void;

  updateUser: (userId: string, patch: Partial<User>) => void;
  updateProfile: (userId: string, patch: Partial<AthleteProfile>) => void;
  addMeasurement: (m: BodyMeasurement) => void;
  addProgressPhoto: (p: ProgressPhoto) => void;
  deleteProgressPhoto: (id: string) => void;
  saveRecovery: (r: RecoveryLog) => void;
  addWater: (userId: string, cups?: number) => void;

  savePlan: (plan: WorkoutPlan) => void;
  updatePlan: (planId: string, patch: Partial<WorkoutPlan>) => void;
  setPlanStatus: (planId: string, status: PlanStatus, actorId: string, noteFa?: string) => void;
  activatePlan: (planId: string, actorId: string, noteFa?: string) => void;
  deletePlan: (planId: string) => void;
  sendPlanForReview: (planId: string) => void;
  addExerciseToDraftPlan: (userId: string, exerciseId: string) => string;
  addExerciseToPlan: (planId: string, dayId: string, entry: PlanExercise) => void;
  removeExerciseFromPlan: (planId: string, dayId: string, index: number) => void;

  startSession: (userId: string, planId: string, dayId: string) => string;
  logSet: (sessionId: string, entry: SetEntry) => void;
  finishSession: (sessionId: string, note?: string) => void;
  discardSession: (sessionId: string) => void;
  updateSessionNote: (sessionId: string, note: string) => void;

  saveNutritionPlan: (plan: NutritionPlan) => void;
  approveNutritionPlan: (planId: string, dietitianId: string, noteFa?: string) => void;
  logFood: (log: FoodLog) => void;
  deleteFoodLog: (id: string) => void;
  saveFoodAnalysis: (analysis: FoodAnalysis) => void;
  deleteFoodAnalysis: (id: string) => void;

  addPost: (userId: string, textFa: string, textEn: string, kind?: Post['kind']) => void;
  deletePost: (id: string) => void;
  toggleLike: (postId: string, userId: string) => void;
  addComment: (postId: string, userId: string, text: string) => void;
  reportPost: (postId: string, reporterId: string) => void;
  joinChallenge: (challengeId: string, userId: string) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  updateNotificationPrefs: (userId: string, prefs: Partial<NotificationPrefs>) => void;

  renewMembership: (
    userId: string,
    planId: string,
    method: Payment['method'],
    couponCode?: string
  ) => { ok: boolean; messageFa: string; messageEn: string };
  purchaseMembershipOrder: (input: {
    userId: string;
    planId: string;
    method: Payment['method'];
    couponCode?: string;
    vipPackageId?: string;
    lockerId?: string;
  }) => { ok: boolean; messageFa: string; messageEn: string; vipPending?: boolean; lockerSkipped?: boolean };
  purchaseVipPackage: (
    userId: string,
    packageId: string,
    method: Payment['method']
  ) => { ok: boolean; messageFa: string; messageEn: string };
  purchaseLockerUnit: (
    userId: string,
    lockerId: string,
    method: Payment['method']
  ) => { ok: boolean; messageFa: string; messageEn: string };
  saveMembershipPlan: (plan: MembershipPlan, actorId: string) => void;
  toggleMembershipPlan: (planId: string, active: boolean, actorId: string) => void;
  saveVipPackage: (pkg: VipPackage, actorId: string) => void;
  saveLockerUnit: (unit: LockerUnit, actorId: string) => void;
  assignLockerToMember: (
    lockerId: string,
    userId: string,
    actorId: string
  ) => { ok: boolean; messageFa: string; messageEn: string };
  releaseLocker: (assignmentId: string, actorId: string, reasonFa?: string) => void;
  markTowelDelivered: (vipPurchaseId: string, delivered: boolean, actorId: string) => void;
  setMembershipStatus: (userId: string, status: MembershipStatus) => void;
  createMember: (input: NewMemberInput) => string;
  createStaff: (input: NewStaffInput) => string;
  setUserStatus: (userId: string, status: User['status']) => void;
  eraseMember: (userId: string) => void;
  checkInMember: (userId: string, actorId: string) => void;
  addPayment: (payment: Payment) => void;
  addExpense: (expense: Expense) => void;
  sendCampaign: (campaign: Campaign) => void;
  addCoachFeedback: (feedback: CoachFeedback) => void;

  saveEquipment: (equipment: Equipment) => void;
  deleteEquipment: (id: string) => void;

  toggleAgent: (agentId: string, enabled: boolean, actorId: string) => void;
  updateAgent: (
    agentId: string,
    patch: Partial<{ systemPrompt: string; monthlyLimitUsd: number; timeoutSec: number; model: string }>,
    actorId: string
  ) => void;
  logAiUsage: (log: Database['aiUsage'][number]) => void;
  saveConversation: (userId: string, agentCode: string, titleFa: string, messages: ChatMessage[]) => void;
  deleteConversation: (id: string) => void;
  refreshAchievements: (userId: string) => void;
  saveKnowledgeDoc: (doc: KnowledgeDoc) => void;
  deleteKnowledgeDoc: (id: string) => void;

  updateSettings: (patch: Partial<Database['settings']>) => void;
  resetDemo: () => void;
}

export type Store = Database & Actions;

function basePrefs(): NotificationPrefs {
  return {
    workout: true,
    nutrition: true,
    services: true,
    expiry: true,
    community: true,
    email: false,
    sms: false,
    push: true
  };
}

export const useDatabase = create<Store>()(
  persist(
    (set, get) => ({
      ...buildSeedDatabase(),
      ...createEcosystemActions(set, get),

      login: (userId) => set({ currentUserId: userId }),
      logout: () => set({ currentUserId: null }),

      updateUser: (userId, patch) =>
        set((s) => ({
          users: s.users.map((u) => (u.id === userId ? { ...u, ...patch } : u))
        })),

      updateProfile: (userId, patch) =>
        set((s) => ({
          athleteProfiles: s.athleteProfiles.map((p) => {
            if (p.userId !== userId) return p;
            const history = [...p.history];
            if (patch.weightKg !== undefined && patch.weightKg !== p.weightKg) {
              history.push({
                at: nowIso(),
                weightKg: patch.weightKg,
                note: 'به‌روزرسانی پروفایل'
              });
            }
            return { ...p, ...patch, history, updatedAt: nowIso() };
          })
        })),

      addMeasurement: (m) =>
        set((s) => {
          const athleteProfiles = s.athleteProfiles.map((p) =>
            p.userId === m.userId
              ? {
                  ...p,
                  weightKg: m.weightKg,
                  updatedAt: nowIso(),
                  history: [...p.history, { at: nowIso(), weightKg: m.weightKg, note: 'ثبت اندازه‌گیری' }]
                }
              : p
          );
          const next = { ...s, measurements: [...s.measurements, m], athleteProfiles };
          return { measurements: next.measurements, athleteProfiles, ...(applyAchievements(next, m.userId) ?? {}) };
        }),

      addProgressPhoto: (p) => set((s) => ({ progressPhotos: [...s.progressPhotos, p] })),

      deleteProgressPhoto: (id) =>
        set((s) => ({ progressPhotos: s.progressPhotos.filter((p) => p.id !== id) })),

      saveRecovery: (r) =>
        set((s) => {
          const exists = s.recoveryLogs.some((x) => x.userId === r.userId && x.date === r.date);
          const recoveryLogs = exists
            ? s.recoveryLogs.map((x) => (x.userId === r.userId && x.date === r.date ? { ...r, id: x.id } : x))
            : [...s.recoveryLogs, r];
          const next = { ...s, recoveryLogs };
          return { recoveryLogs, ...(applyAchievements(next, r.userId) ?? {}) };
        }),

      addWater: (userId, cups = 1) =>
        set((s) => {
          const date = dayKey(new Date());
          const existing = s.waterLogs.find((w) => w.userId === userId && w.date === date);
          const waterLogs = existing
            ? s.waterLogs.map((w) =>
                w.id === existing.id ? { ...w, cups: Math.min(20, w.cups + cups) } : w
              )
            : [...s.waterLogs, { id: uid('wl'), userId, date, cups: Math.min(20, cups) }];
          return { waterLogs };
        }),

      savePlan: (plan) =>
        set((s) => {
          const exists = s.plans.some((p) => p.id === plan.id);
          return {
            plans: exists ? s.plans.map((p) => (p.id === plan.id ? plan : p)) : [plan, ...s.plans]
          };
        }),

      updatePlan: (planId, patch) =>
        set((s) => ({
          plans: s.plans.map((p) => (p.id === planId ? { ...p, ...patch } : p))
        })),

      setPlanStatus: (planId, status, actorId, noteFa) =>
        set((s) => {
          const plans = s.plans.map((p) =>
            p.id === planId
              ? {
                  ...p,
                  status,
                  coachNoteFa: noteFa ?? p.coachNoteFa,
                  history: [...p.history, { at: nowIso(), action: status, actorId }]
                }
              : p
          );
          return { plans };
        }),

      activatePlan: (planId, actorId, noteFa) =>
        set((s) => {
          const target = s.plans.find((p) => p.id === planId);
          if (!target) return s;
          const plans = s.plans.map((p) => {
            if (p.userId !== target.userId) return p;
            if (p.id === planId) {
              return {
                ...p,
                status: 'active' as PlanStatus,
                coachNoteFa: noteFa ?? p.coachNoteFa,
                history: [...p.history, { at: nowIso(), action: 'activated', actorId }]
              };
            }
            if (p.status === 'active' || p.status === 'approved') {
              return { ...p, status: 'archived' as PlanStatus };
            }
            return p;
          });
          const notification = makeNotification(
            target.userId,
            'workout',
            'برنامه تمرینی شما تأیید شد',
            'Your workout plan was approved',
            noteFa ?? 'برنامه جدید شما فعال شد و از امروز قابل اجراست.',
            noteFa ?? 'Your new plan is active and ready to start.'
          );
          const auditLogs =
            actorId === target.userId
              ? s.auditLogs
              : [
                  auditEntry(actorId, 'plan.activate', 'workout_plan', `plan ${planId} activated`),
                  ...s.auditLogs
                ];
          return { plans, notifications: [notification, ...s.notifications], auditLogs };
        }),

      deletePlan: (planId) => set((s) => ({ plans: s.plans.filter((p) => p.id !== planId) })),

      sendPlanForReview: (planId) =>
        set((s) => ({
          plans: s.plans.map((p) =>
            p.id === planId
              ? {
                  ...p,
                  status: 'pending_review',
                  history: [...p.history, { at: nowIso(), action: 'sent_for_review', actorId: p.userId }]
                }
              : p
          )
        })),

      addExerciseToDraftPlan: (userId, exerciseId) => {
        const state = get();
        const draft = state.plans.find((p) => p.userId === userId && p.status === 'draft');
        if (draft && draft.days[0]) {
          const dayId = draft.days[0].id;
          const plan = {
            ...draft,
            days: draft.days.map((d) =>
              d.id === dayId
                ? {
                    ...d,
                    exercises: [
                      ...d.exercises,
                      { exerciseId, sets: 3, reps: '10-12', restSec: 90 }
                    ]
                  }
                : d
            ),
            history: [...draft.history, { at: nowIso(), action: 'exercise_added', actorId: userId }]
          };
          set({ plans: state.plans.map((p) => (p.id === draft.id ? plan : p)) });
          return draft.id;
        }
        const planId = uid('wp');
        const dayId = uid('pd');
        const plan: WorkoutPlan = {
          id: planId,
          userId,
          titleFa: 'برنامه پیشنهادی من',
          titleEn: 'My Draft Plan',
          goal: 'general',
          level: 'beginner',
          status: 'draft',
          createdBy: 'ai',
          createdAt: nowIso(),
          days: [
            {
              id: dayId,
              index: 0,
              labelFa: 'روز تمرین',
              labelEn: 'Training Day',
              focusFa: 'ترکیبی',
              focusEn: 'Mixed',
              exercises: [{ exerciseId, sets: 3, reps: '10-12', restSec: 90 }]
            }
          ],
          history: [{ at: nowIso(), action: 'created', actorId: userId }]
        };
        set({ plans: [plan, ...state.plans] });
        return planId;
      },

      addExerciseToPlan: (planId, dayId, entry) =>
        set((s) => ({
          plans: s.plans.map((p) =>
            p.id === planId
              ? {
                  ...p,
                  days: p.days.map((d) =>
                    d.id === dayId ? { ...d, exercises: [...d.exercises, entry] } : d
                  )
                }
              : p
          )
        })),

      removeExerciseFromPlan: (planId, dayId, index) =>
        set((s) => ({
          plans: s.plans.map((p) =>
            p.id === planId
              ? {
                  ...p,
                  days: p.days.map((d) =>
                    d.id === dayId
                      ? { ...d, exercises: d.exercises.filter((_, i) => i !== index) }
                      : d
                  )
                }
              : p
          )
        })),

      startSession: (userId, planId, dayId) => {
        const state = get();
        const existing = state.sessions.find(
          (x) => x.userId === userId && x.status === 'in_progress'
        );
        if (existing) return existing.id;
        const id = uid('ws');
        const session: WorkoutSession = {
          id,
          userId,
          planId,
          dayId,
          startedAt: nowIso(),
          status: 'in_progress',
          entries: []
        };
        const today = dayKey(new Date());
        const hasAttendance = state.attendance.some(
          (a) => a.userId === userId && dayKey(new Date(a.at)) === today
        );
        const attendance: Attendance[] = hasAttendance
          ? state.attendance
          : [...state.attendance, { id: uid('att'), userId, at: nowIso(), source: 'manual' }];
        set({ sessions: [session, ...state.sessions], attendance });
        return id;
      },

      logSet: (sessionId, entry) =>
        set((s) => ({
          sessions: s.sessions.map((x) => {
            if (x.id !== sessionId) return x;
            const idx = x.entries.findIndex(
              (e) => e.exerciseId === entry.exerciseId && e.setIndex === entry.setIndex
            );
            const entries =
              idx >= 0
                ? x.entries.map((e, i) => (i === idx ? entry : e))
                : [...x.entries, entry];
            return { ...x, entries };
          })
        })),

      finishSession: (sessionId, note) =>
        set((s) => {
          const session = s.sessions.find((x) => x.id === sessionId);
          if (!session) return s;
          const finishedAt = nowIso();
          const durationSec = Math.max(
            60,
            Math.round((Date.parse(finishedAt) - Date.parse(session.startedAt)) / 1000)
          );
          const sessions = s.sessions.map((x) =>
            x.id === sessionId
              ? { ...x, status: 'completed' as const, finishedAt, durationSec, note: note ?? x.note }
              : x
          );
          const next = { ...s, sessions };
          return { sessions, ...(applyAchievements(next, session.userId) ?? {}) };
        }),

      discardSession: (sessionId) =>
        set((s) => ({
          sessions: s.sessions.map((x) =>
            x.id === sessionId ? { ...x, status: 'abandoned', finishedAt: nowIso() } : x
          )
        })),

      updateSessionNote: (sessionId, note) =>
        set((s) => ({
          sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, note } : x))
        })),

      saveNutritionPlan: (plan) =>
        set((s) => {
          const exists = s.nutritionPlans.some((p) => p.id === plan.id);
          return {
            nutritionPlans: exists
              ? s.nutritionPlans.map((p) => (p.id === plan.id ? plan : p))
              : [plan, ...s.nutritionPlans]
          };
        }),

      approveNutritionPlan: (planId, dietitianId, noteFa) =>
        set((s) => {
          const target = s.nutritionPlans.find((p) => p.id === planId);
          if (!target) return s;
          const nutritionPlans = s.nutritionPlans.map((p) => {
            if (p.userId !== target.userId) return p;
            if (p.id === planId) {
              return { ...p, status: 'active' as const, dietitianNoteFa: noteFa ?? p.dietitianNoteFa };
            }
            return p.status === 'active' ? { ...p, status: 'approved' as const } : p;
          });
          const notification = makeNotification(
            target.userId,
            'nutrition',
            'برنامه غذایی تأیید شد',
            'Nutrition plan approved',
            noteFa ?? 'کارشناس تغذیه برنامه شما را بررسی و تأیید کرد.',
            noteFa ?? 'The dietitian reviewed and approved your plan.'
          );
          return {
            nutritionPlans,
            notifications: [notification, ...s.notifications],
            auditLogs: [
              auditEntry(dietitianId, 'nutrition.approve', 'nutrition_plan', `plan ${planId}`),
              ...s.auditLogs
            ]
          };
        }),

      logFood: (log) =>
        set((s) => {
          const foodLogs = [log, ...s.foodLogs];
          const next = { ...s, foodLogs };
          return { foodLogs, ...(applyAchievements(next, log.userId) ?? {}) };
        }),

      deleteFoodLog: (id) => set((s) => ({ foodLogs: s.foodLogs.filter((f) => f.id !== id) })),

      saveFoodAnalysis: (analysis) =>
        set((s) => {
          const exists = s.foodAnalyses.some((a) => a.id === analysis.id);
          return {
            foodAnalyses: exists
              ? s.foodAnalyses.map((a) => (a.id === analysis.id ? analysis : a))
              : [analysis, ...s.foodAnalyses]
          };
        }),

      deleteFoodAnalysis: (id) =>
        set((s) => ({ foodAnalyses: s.foodAnalyses.filter((a) => a.id !== id) })),

      addPost: (userId, textFa, textEn, kind = 'general') =>
        set((s) => {
          const post: Post = {
            id: uid('post'),
            userId,
            textFa,
            textEn,
            kind,
            likes: [],
            comments: [],
            createdAt: nowIso()
          };
          const posts = [post, ...s.posts];
          const next = { ...s, posts };
          return { posts, ...(applyAchievements(next, userId) ?? {}) };
        }),

      deletePost: (id) =>
        set((s) => ({ posts: s.posts.filter((p) => p.id !== id) })),

      toggleLike: (postId, userId) =>
        set((s) => ({
          posts: s.posts.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  likes: p.likes.includes(userId)
                    ? p.likes.filter((id) => id !== userId)
                    : [...p.likes, userId]
                }
              : p
          )
        })),

      addComment: (postId, userId, text) =>
        set((s) => ({
          posts: s.posts.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  comments: [...p.comments, { id: uid('cm'), userId, text, createdAt: nowIso() }]
                }
              : p
          )
        })),

      reportPost: (postId, reporterId) =>
        set((s) => {
          const post = s.posts.find((p) => p.id === postId);
          if (!post) return s;
          const notification = makeNotification(
            'u-admin',
            'system',
            'گزارش محتوای انجمن',
            'Community content report',
            `یک پست توسط کاربر گزارش شد. شناسه پست: ${postId}`,
            `A post was reported by ${reporterId}. Post id: ${postId}`
          );
          return {
            posts: s.posts.map((p) => (p.id === postId ? { ...p, reported: true } : p)),
            notifications: [notification, ...s.notifications],
            auditLogs: [
              auditEntry(reporterId, 'community.report', 'post', `post ${postId} reported`),
              ...s.auditLogs
            ]
          };
        }),

      joinChallenge: (challengeId, userId) =>
        set((s) => ({
          challenges: s.challenges.map((c) =>
            c.id === challengeId && !c.participants.includes(userId)
              ? { ...c, participants: [...c.participants, userId] }
              : c
          )
        })),

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
        })),

      markAllNotificationsRead: (userId) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.userId === userId || n.userId === 'all' ? { ...n, read: true } : n
          )
        })),

      updateNotificationPrefs: (userId, prefs) =>
        set((s) => ({
          notificationPrefs: {
            ...s.notificationPrefs,
            [userId]: { ...(s.notificationPrefs[userId] ?? basePrefs()), ...prefs }
          }
        })),

      renewMembership: (userId, planId, method, couponCode) => {
        const result = get().purchaseMembershipOrder({ userId, planId, method, couponCode });
        return { ok: result.ok, messageFa: result.messageFa, messageEn: result.messageEn };
      },

      purchaseMembershipOrder: ({ userId, planId, method, couponCode, vipPackageId, lockerId }) => {
        const s = get();
        const plan = s.membershipPlans.find((p) => p.id === planId);
        if (!plan) {
          return { ok: false, messageFa: 'طرح اشتراک پیدا نشد.', messageEn: 'Membership plan not found.' };
        }
        let discount = 0;
        let couponId: string | undefined;
        let normalized: string | undefined;
        if (couponCode?.trim()) {
          const check = validateCoupon(s, {
            code: couponCode,
            amount: plan.price ?? 0,
            scope: 'membership',
            userId
          });
          if (!check.ok) return { ok: false, messageFa: check.reasonFa, messageEn: check.reasonEn };
          discount = check.discount;
          couponId = check.coupon?.id;
          normalized = normalizeCouponCode(couponCode);
        }
        const result = purchaseMembership(s, { userId, planId, method, discount, couponCode: normalized });
        if (!result.ok || !result.membership || !result.purchase || !result.payment) {
          return { ok: false, messageFa: result.messageFa, messageEn: result.messageEn };
        }
        const { membership, purchase, payment, transaction } = result;
        const memberships = s.memberships.some((m) => m.id === membership.id)
          ? s.memberships.map((m) => (m.id === membership.id ? membership : m))
          : [...s.memberships, membership];
        const membershipTransactions = transaction
          ? [...s.membershipTransactions, transaction]
          : s.membershipTransactions;
        const membershipPurchases = [...s.membershipPurchases, purchase];

        let vipPending = false;
        let vip: ReturnType<typeof purchaseVip> | undefined;
        if (vipPackageId) {
          vip = purchaseVip(s, { userId, packageId: vipPackageId, method });
          vipPending = !vip.ok;
        }
        let lockerSkipped = false;
        let locker: ReturnType<typeof purchaseLocker> | undefined;
        if (lockerId) {
          locker = purchaseLocker(s, { userId, lockerId, method });
          lockerSkipped = !locker.ok;
        }

        const newPayments: Payment[] = [payment];
        if (vip?.payment) newPayments.unshift(vip.payment);
        if (locker?.payment) newPayments.unshift(locker.payment);

        const notifications: AppNotification[] = [
          makeNotification(
            userId,
            'membership',
            purchase.purchaseKind === 'renewal' ? 'اشتراک شما تمدید شد' : 'اشتراک شما فعال شد',
            purchase.purchaseKind === 'renewal' ? 'Membership renewed' : 'Membership activated',
            vipPending
              ? `${plan.nameFa} ثبت شد. مدت اعتبار پکیج ویژه هنوز تعیین نشده و پکیج فعال نشد.`
              : `${plan.nameFa} تا ${new Date(purchase.endAt).toLocaleDateString('fa-IR')} فعال است.`,
            vipPending
              ? `${plan.nameEn} was recorded. The VIP validity period is not set yet, so the package was not activated.`
              : `${plan.nameEn} is active until ${new Date(purchase.endAt).toLocaleDateString('en-US')}.`
          ),
          ...s.notifications
        ];

        set({
          memberships,
          membershipPurchases,
          membershipTransactions,
          payments: [...newPayments, ...s.payments],
          coupons: couponId
            ? s.coupons.map((c) =>
                c.id === couponId
                  ? { ...c, usages: [...c.usages, usageRecord(userId, payment.id, discount)] }
                  : c
              )
            : s.coupons,
          users: s.users.map((u) => (u.id === userId ? { ...u, membershipId: membership.id } : u)),
          walletCredits: vip?.credits?.length ? [...vip.credits, ...s.walletCredits] : s.walletCredits,
          walletTransactions: vip?.transactions?.length
            ? [...vip.transactions, ...s.walletTransactions]
            : s.walletTransactions,
          vipPurchases: vip?.vipPurchase ? [vip.vipPurchase, ...s.vipPurchases] : s.vipPurchases,
          lockerAssignments: locker?.assignment ? [locker.assignment, ...s.lockerAssignments] : s.lockerAssignments,
          lockerUnits: locker?.unit
            ? s.lockerUnits.map((l) => (l.id === locker.unit!.id ? { ...l, status: 'assigned' as const } : l))
            : s.lockerUnits,
          notifications,
          auditLogs: [
            auditEntry(
              userId,
              purchase.purchaseKind === 'renewal' ? 'membership.renew' : 'membership.purchase',
              'membership',
              `${planId}${normalized ? ` with ${normalized}` : ''}`
            ),
            ...s.auditLogs
          ]
        });

        const extrasFa: string[] = [];
        const extrasEn: string[] = [];
        if (vipPending) {
          extrasFa.push('مدت اعتبار پکیج ویژه هنوز تعیین نشده و پکیج فعال نشد.');
          extrasEn.push('The VIP validity period is not set yet, so the package was not activated.');
        }
        if (lockerSkipped) {
          extrasFa.push('کمد انتخاب‌شده در دسترس نبود و به سفارش اضافه نشد.');
          extrasEn.push('The selected locker was unavailable and was not added to the order.');
        }
        return {
          ok: true,
          messageFa: [`اشتراک ثبت شد.`, ...extrasFa].join(' '),
          messageEn: [`Membership recorded.`, ...extrasEn].join(' '),
          vipPending,
          lockerSkipped
        };
      },

      purchaseVipPackage: (userId, packageId, method) => {
        const s = get();
        const result = purchaseVip(s, { userId, packageId, method });
        if (!result.ok || !result.vipPurchase || !result.credits || !result.transactions || !result.payment) {
          return { ok: false, messageFa: result.messageFa, messageEn: result.messageEn };
        }
        set({
          vipPurchases: [result.vipPurchase, ...s.vipPurchases],
          walletCredits: [...result.credits, ...s.walletCredits],
          walletTransactions: [...result.transactions, ...s.walletTransactions],
          payments: [result.payment, ...s.payments],
          notifications: [
            makeNotification(
              userId,
              'service',
              'پکیج ویژه فعال شد',
              'VIP package activated',
              'اعتبار خدمات پکیج ویژه در کیف خدمات شما قرار گرفت.',
              'Your VIP service credits were added to your service wallet.'
            ),
            ...s.notifications
          ],
          auditLogs: [
            auditEntry(userId, 'vip.purchase', 'vip_package', packageId),
            ...s.auditLogs
          ]
        });
        return { ok: true, messageFa: result.messageFa, messageEn: result.messageEn };
      },

      purchaseLockerUnit: (userId, lockerId, method) => {
        const s = get();
        const result = purchaseLocker(s, { userId, lockerId, method });
        if (!result.ok || !result.assignment || !result.unit || !result.payment) {
          return { ok: false, messageFa: result.messageFa, messageEn: result.messageEn };
        }
        set({
          lockerAssignments: [result.assignment, ...s.lockerAssignments],
          lockerUnits: s.lockerUnits.map((l) =>
            l.id === result.unit!.id ? { ...l, status: 'assigned' as const } : l
          ),
          payments: [result.payment, ...s.payments],
          notifications: [
            makeNotification(
              userId,
              'membership',
              'کمد اختصاصی فعال شد',
              'Private locker activated',
              `کمد شماره ${result.unit.number} به شما تخصیص یافت.`,
              `Locker ${result.unit.number} was assigned to you.`
            ),
            ...s.notifications
          ],
          auditLogs: [
            auditEntry(userId, 'locker.purchase', 'locker', result.unit.number),
            ...s.auditLogs
          ]
        });
        return { ok: true, messageFa: result.messageFa, messageEn: result.messageEn };
      },

      saveMembershipPlan: (plan, actorId) =>
        set((s) => {
          const existing = s.membershipPlans.find((p) => p.id === plan.id);
          const priceChanged = Boolean(existing) && existing!.price !== plan.price;
          return {
            membershipPlans: existing
              ? s.membershipPlans.map((p) => (p.id === plan.id ? plan : p))
              : [...s.membershipPlans, plan],
            pricingHistory: priceChanged
              ? [
                  {
                    id: uid('ph'),
                    planId: plan.id,
                    oldPrice: existing!.price,
                    newPrice: plan.price,
                    at: nowIso(),
                    actorId
                  },
                  ...s.pricingHistory
                ]
              : s.pricingHistory,
            auditLogs: [
              auditEntry(actorId, 'membership.plan.save', 'membership_plan', plan.id),
              ...s.auditLogs
            ]
          };
        }),

      toggleMembershipPlan: (planId, active, actorId) =>
        set((s) => ({
          membershipPlans: s.membershipPlans.map((p) => (p.id === planId ? { ...p, active } : p)),
          auditLogs: [
            auditEntry(actorId, active ? 'membership.plan.activate' : 'membership.plan.deactivate', 'membership_plan', planId),
            ...s.auditLogs
          ]
        })),

      saveVipPackage: (pkg, actorId) =>
        set((s) => {
          const exists = s.vipPackages.some((p) => p.id === pkg.id);
          return {
            vipPackages: exists
              ? s.vipPackages.map((p) => (p.id === pkg.id ? { ...pkg, updatedAt: nowIso() } : p))
              : [...s.vipPackages, { ...pkg, updatedAt: nowIso() }],
            auditLogs: [auditEntry(actorId, 'vip.save', 'vip_package', pkg.id), ...s.auditLogs]
          };
        }),

      saveLockerUnit: (unit, actorId) =>
        set((s) => {
          const exists = s.lockerUnits.some((l) => l.id === unit.id);
          return {
            lockerUnits: exists
              ? s.lockerUnits.map((l) => (l.id === unit.id ? unit : l))
              : [...s.lockerUnits, unit],
            auditLogs: [auditEntry(actorId, 'locker.save', 'locker', unit.number), ...s.auditLogs]
          };
        }),

      assignLockerToMember: (lockerId, userId, actorId) => {
        const s = get();
        const unit = s.lockerUnits.find((l) => l.id === lockerId);
        if (!unit) return { ok: false, messageFa: 'کمد پیدا نشد.', messageEn: 'Locker not found.' };
        if (activeLockerAssignment(s, userId)) {
          return { ok: false, messageFa: 'این عضو کمد فعال دارد.', messageEn: 'This member already has an active locker.' };
        }
        if (!lockerAvailable(s, lockerId)) {
          return { ok: false, messageFa: 'کمد آزاد نیست.', messageEn: 'The locker is not available.' };
        }
        const price = s.settings.lockerPrice;
        const payment: Payment = {
          id: uid('pay'),
          userId,
          type: 'other',
          titleFa: `کمد اختصاصی شماره ${unit.number}`,
          amount: price,
          paidAt: nowIso(),
          method: 'card',
          status: 'paid',
          invoiceNo: invoiceNo()
        };
        const assignment: LockerAssignment = {
          id: uid('la'),
          lockerId,
          userId,
          assignedAt: nowIso(),
          active: true,
          pricePaid: price,
          paymentId: payment.id
        };
        set({
          lockerAssignments: [assignment, ...s.lockerAssignments],
          lockerUnits: s.lockerUnits.map((l) => (l.id === lockerId ? { ...l, status: 'assigned' as const } : l)),
          payments: [payment, ...s.payments],
          notifications: [
            makeNotification(
              userId,
              'membership',
              'کمد اختصاصی فعال شد',
              'Private locker activated',
              `کمد شماره ${unit.number} به شما تخصیص یافت.`,
              `Locker ${unit.number} was assigned to you.`
            ),
            ...s.notifications
          ],
          auditLogs: [
            auditEntry(actorId, 'locker.assign', 'locker', `${unit.number} → ${userId}`),
            ...s.auditLogs
          ]
        });
        return {
          ok: true,
          messageFa: `کمد ${unit.number} تخصیص یافت.`,
          messageEn: `Locker ${unit.number} assigned.`
        };
      },

      releaseLocker: (assignmentId, actorId, reasonFa) =>
        set((s) => {
          const assignment = s.lockerAssignments.find((a) => a.id === assignmentId);
          if (!assignment) return {};
          return {
            lockerAssignments: s.lockerAssignments.map((a) =>
              a.id === assignmentId ? { ...a, active: false, endedAt: nowIso(), endReasonFa: reasonFa } : a
            ),
            lockerUnits: s.lockerUnits.map((l) =>
              l.id === assignment.lockerId ? { ...l, status: 'available' as const } : l
            ),
            auditLogs: [
              auditEntry(actorId, 'locker.release', 'locker', assignment.lockerId),
              ...s.auditLogs
            ]
          };
        }),

      markTowelDelivered: (vipPurchaseId, delivered, actorId) =>
        set((s) => ({
          vipPurchases: s.vipPurchases.map((p) =>
            p.id === vipPurchaseId ? { ...p, towelDelivered: delivered } : p
          ),
          auditLogs: [
            auditEntry(actorId, 'vip.towel', 'vip_purchase', `${vipPurchaseId}:${delivered ? 'delivered' : 'pending'}`),
            ...s.auditLogs
          ]
        })),

      setMembershipStatus: (userId, status) =>
        set((s) => ({
          memberships: s.memberships.map((m) => (m.userId === userId ? { ...m, status } : m)),
          auditLogs: [
            auditEntry(userId, 'membership.status', 'membership', status),
            ...s.auditLogs
          ]
        })),

      createMember: (input) => {
        const state = get();
        const plan = state.membershipPlans.find((p) => p.id === input.planId);
        const userId = uid('u');
        const start = new Date();
        const end = new Date(start.getTime() + (plan?.durationDays ?? 30) * 86400000);
        const membershipPrice = plan?.price ?? 0;
        const membershipId = uid('m');
        const purchaseId = uid('mp');
        const user: User = {
          id: userId,
          nameFa: input.nameFa,
          nameEn: input.nameEn || input.nameFa,
          email: input.email,
          phone: input.phone,
          role: 'member',
          joinedAt: nowIso(),
          status: 'active',
          coachId: input.coachId,
          membershipId
        };
        const profile: AthleteProfile = {
          userId,
          age: input.age,
          gender: input.gender,
          heightCm: input.heightCm,
          weightKg: input.weightKg,
          targetWeightKg: input.targetWeightKg,
          goal: input.goal,
          experience: input.experience,
          trainingDays: input.trainingDays,
          availableDays: [0, 2, 4, 6],
          equipment: ['machines', 'dumbbell', 'barbell'],
          limitations: [],
          foodPreferences: [],
          allergies: [],
          sleepHours: 7,
          activityLevel: input.activityLevel,
          updatedAt: nowIso(),
          history: [{ at: nowIso(), weightKg: input.weightKg, note: 'ثبت‌نام' }]
        };
        const membership: Membership = {
          id: membershipId,
          userId,
          planId: input.planId,
          startAt: start.toISOString(),
          endAt: end.toISOString(),
          price: membershipPrice,
          paid: true,
          status: 'active',
          sessionsTotal: plan?.sessions ?? null,
          purchaseId
        };
        const payment: Payment = {
          id: uid('pay'),
          userId,
          type: 'membership',
          titleFa: `ثبت‌نام ${plan?.nameFa ?? 'عضویت'}`,
          amount: membershipPrice,
          paidAt: nowIso(),
          method: 'card',
          status: 'paid',
          invoiceNo: invoiceNo()
        };
        const membershipPurchase: Database['membershipPurchases'][number] = {
          id: purchaseId,
          userId,
          membershipId,
          planId: input.planId,
          planNameFa: plan?.nameFa ?? 'عضویت',
          planNameEn: plan?.nameEn ?? 'Membership',
          category: plan?.category ?? 'standard',
          sessions: plan?.sessions ?? null,
          listPrice: plan?.price ?? 0,
          discount: 0,
          paidAmount: membershipPrice,
          purchaseKind: 'new',
          purchasedAt: nowIso(),
          startAt: start.toISOString(),
          endAt: end.toISOString(),
          paymentId: payment.id
        };
        const grantTransaction: Database['membershipTransactions'][number] | null =
          plan && plan.sessions !== null
            ? {
                id: uid('mtx'),
                membershipId,
                userId,
                delta: plan.sessions,
                kind: 'grant',
                noteFa: `افزودن ${plan.sessions} جلسه ${plan.nameFa}`,
                noteEn: `${plan.sessions} sessions granted for ${plan.nameEn}`,
                actorId: 'u-admin',
                at: nowIso()
              }
            : null;
        set({
          users: [...state.users, user],
          athleteProfiles: [...state.athleteProfiles, profile],
          memberships: [...state.memberships, membership],
          membershipPurchases: [...state.membershipPurchases, membershipPurchase],
          membershipTransactions: grantTransaction
            ? [...state.membershipTransactions, grantTransaction]
            : state.membershipTransactions,
          payments: [payment, ...state.payments],
          notificationPrefs: { ...state.notificationPrefs, [userId]: basePrefs() },
          notifications: [
            makeNotification(
              userId,
              'membership',
              'به K1 GYM SPORT خوش آمدید',
              'Welcome to K1 GYM SPORT',
              'پروفایل شما ساخته شد. برای شروع، برنامه تمرینی هوشمند بسازید.',
              'Your profile is ready. Generate your first smart workout plan.'
            ),
            ...state.notifications
          ],
          auditLogs: [
            auditEntry('u-admin', 'member.create', 'user', `${input.nameFa} (${userId})`),
            ...state.auditLogs
          ]
        });
        return userId;
      },

      createStaff: (input) => {
        const state = get();
        const userId = uid('u');
        const user: User = {
          id: userId,
          nameFa: input.nameFa,
          nameEn: input.nameEn || input.nameFa,
          email: input.email,
          phone: input.phone,
          role: input.role,
          joinedAt: nowIso(),
          status: 'active',
          employeeTitleFa: input.titleFa,
          employeeTitleEn: input.titleEn
        };
        set({
          users: [...state.users, user],
          auditLogs: [
            auditEntry('u-admin', 'staff.create', 'user', `${input.role}: ${input.nameFa}`),
            ...state.auditLogs
          ]
        });
        return userId;
      },

      setUserStatus: (userId, status) =>
        set((s) => ({
          users: s.users.map((u) => (u.id === userId ? { ...u, status } : u)),
          auditLogs: [
            auditEntry('u-admin', 'user.status', 'user', `${userId} -> ${status}`),
            ...s.auditLogs
          ]
        })),

      eraseMember: (userId) =>
        set((s) => {
          const audit: AuditLog = {
            id: uid('aud'),
            at: nowIso(),
            actorId: userId,
            action: 'privacy.erase',
            entity: 'user',
            detail: 'Personal data erased on request; financial records anonymized.'
          };
          return {
            users: s.users.filter((u) => u.id !== userId),
            athleteProfiles: s.athleteProfiles.filter((p) => p.userId !== userId),
            memberships: s.memberships.filter((m) => m.userId !== userId),
            membershipPurchases: s.membershipPurchases.filter((p) => p.userId !== userId),
            membershipTransactions: s.membershipTransactions.filter((t) => t.userId !== userId),
            vipPurchases: s.vipPurchases.filter((v) => v.userId !== userId),
            lockerAssignments: s.lockerAssignments.filter((a) => a.userId !== userId),
            lockerUnits: s.lockerUnits.map((l) => {
              const held = s.lockerAssignments.some(
                (a) => a.userId === userId && a.lockerId === l.id && a.active
              );
              return held ? { ...l, status: 'available' as const } : l;
            }),
            sessions: s.sessions.filter((x) => x.userId !== userId),
            foodLogs: s.foodLogs.filter((f) => f.userId !== userId),
            foodAnalyses: s.foodAnalyses.filter((f) => f.userId !== userId),
            measurements: s.measurements.filter((m) => m.userId !== userId),
            progressPhotos: s.progressPhotos.filter((p) => p.userId !== userId),
            recoveryLogs: s.recoveryLogs.filter((r) => r.userId !== userId),
            waterLogs: s.waterLogs.filter((w) => w.userId !== userId),
            plans: s.plans.filter((p) => p.userId !== userId),
            nutritionPlans: s.nutritionPlans.filter((p) => p.userId !== userId),
            conversations: s.conversations.filter((c) => c.userId !== userId),
            userAchievements: s.userAchievements.filter((u) => u.userId !== userId),
            attendance: s.attendance.filter((a) => a.userId !== userId),
            posts: s.posts
              .filter((p) => p.userId !== userId)
              .map((p) => ({
                ...p,
                likes: p.likes.filter((id) => id !== userId),
                comments: p.comments.filter((c) => c.userId !== userId)
              })),
            reservations: s.reservations.filter((r) => r.userId !== userId),
            foodOrders: s.foodOrders.filter((o) => o.userId !== userId),
            walletCredits: s.walletCredits.filter((c) => c.userId !== userId),
            walletTransactions: s.walletTransactions.filter((t) => t.userId !== userId),
            attendanceEvents: s.attendanceEvents.filter((e) => e.userId !== userId),
            sessionConsumptions: s.sessionConsumptions.filter((c) => c.userId !== userId),
            photoBooth: s.photoBooth.filter((p) => p.userId !== userId),
            notifications: s.notifications.filter(
              (n) => n.userId !== userId && n.userId !== 'all'
            ),
            notificationPrefs: Object.fromEntries(
              Object.entries(s.notificationPrefs).filter(([id]) => id !== userId)
            ),
            coachFeedback: s.coachFeedback.filter((f) => f.memberId !== userId),
            payments: s.payments.map((p) =>
              p.userId === userId ? { ...p, userId: undefined, titleFa: `${p.titleFa} (حذف‌شده)` } : p
            ),
            auditLogs: [audit, ...s.auditLogs],
            currentUserId: s.currentUserId === userId ? null : s.currentUserId
          };
        }),

      checkInMember: (userId, actorId) =>
        set((s) => {
          const attendanceId = uid('att');
          const attendance = [
            ...s.attendance,
            { id: attendanceId, userId, at: nowIso(), source: 'manual' as const }
          ];
          const plan = planMembershipConsumption({ ...s, attendance }, { userId, attendanceId });
          const membershipTransactions = plan.transaction
            ? [...s.membershipTransactions, plan.transaction]
            : s.membershipTransactions;
          const next = { ...s, attendance, membershipTransactions };
          const notifyAdmin = plan.code === 'no_membership';
          return {
            attendance,
            membershipTransactions,
            notifications: notifyAdmin
              ? [
                  makeNotification(
                    'u-admin',
                    'membership',
                    'حضور بدون اشتراک فعال',
                    'Attendance without active membership',
                    `عضوی با شناسه ${userId} حاضر شد اما اشتراک فعالی برای کسر جلسه ندارد.`,
                    `A member (${userId}) checked in without an active membership; no session was deducted.`
                  ),
                  ...s.notifications
                ]
              : s.notifications,
            auditLogs: [
              auditEntry(actorId, 'member.checkin', 'attendance', userId),
              ...s.auditLogs
            ],
            ...(applyAchievements(next, userId) ?? {})
          };
        }),

      addPayment: (payment) =>
        set((s) => ({
          payments: [payment, ...s.payments],
          auditLogs: [auditEntry('u-admin', 'payment.create', 'payment', payment.invoiceNo), ...s.auditLogs]
        })),

      addExpense: (expense) =>
        set((s) => ({
          expenses: [expense, ...s.expenses],
          auditLogs: [auditEntry('u-admin', 'expense.create', 'expense', expense.titleFa), ...s.auditLogs]
        })),

      sendCampaign: (campaign) =>
        set((s) => {
          const notifications = campaign.audience.map((userId) =>
            makeNotification(
              userId,
              'system',
              campaign.nameFa,
              campaign.nameFa,
              campaign.messageFa,
              campaign.messageFa
            )
          );
          return {
            campaigns: [campaign, ...s.campaigns],
            notifications: [...notifications, ...s.notifications],
            auditLogs: [
              auditEntry('u-admin', 'crm.campaign', 'campaign', `${campaign.nameFa} → ${campaign.audience.length}`),
              ...s.auditLogs
            ]
          };
        }),

      addCoachFeedback: (feedback) =>
        set((s) => ({
          coachFeedback: [feedback, ...s.coachFeedback],
          notifications: [
            makeNotification(
              feedback.memberId,
              'workout',
              'پیام جدید از مربی',
              'New message from your coach',
              feedback.textFa,
              feedback.textFa
            ),
            ...s.notifications
          ]
        })),

      saveEquipment: (equipment) =>
        set((s) => {
          const exists = s.equipment.some((e) => e.id === equipment.id);
          return {
            equipment: exists
              ? s.equipment.map((e) => (e.id === equipment.id ? equipment : e))
              : [...s.equipment, equipment]
          };
        }),

      deleteEquipment: (id) =>
        set((s) => ({ equipment: s.equipment.filter((e) => e.id !== id) })),

      toggleAgent: (agentId, enabled, actorId) =>
        set((s) => ({
          agents: s.agents.map((a) => (a.id === agentId ? { ...a, enabled } : a)),
          auditLogs: [
            auditEntry(actorId, enabled ? 'ai.agent.enable' : 'ai.agent.disable', 'ai_agent', agentId),
            ...s.auditLogs
          ]
        })),

      updateAgent: (agentId, patch, actorId) =>
        set((s) => {
          const agent = s.agents.find((a) => a.id === agentId);
          if (!agent) return s;
          const promptChanged =
            patch.systemPrompt !== undefined && patch.systemPrompt !== agent.systemPrompt;
          const version = promptChanged ? agent.promptVersion + 1 : agent.promptVersion;
          const versions = s.promptVersions[agentId] ?? [];
          const promptVersions = promptChanged
            ? {
                ...s.promptVersions,
                [agentId]: [
                  { version, prompt: patch.systemPrompt as string, at: nowIso() },
                  ...versions
                ]
              }
            : s.promptVersions;
          return {
            agents: s.agents.map((a) =>
              a.id === agentId ? { ...a, ...patch, promptVersion: version } : a
            ),
            promptVersions,
            auditLogs: [
              auditEntry(actorId, 'ai.agent.update', 'ai_agent', agentId),
              ...s.auditLogs
            ]
          };
        }),

      logAiUsage: (log) =>
        set((s) => ({
          aiUsage: [log, ...s.aiUsage],
          agents: s.agents.map((a) => {
            if (a.id !== log.agentId) return a;
            const runs = a.stats.runs + 1;
            const avgMs = Math.round((a.stats.avgMs * a.stats.runs + log.ms) / runs);
            return {
              ...a,
              lastRunAt: log.at,
              stats: {
                runs,
                avgMs,
                errors: a.stats.errors + (log.ok ? 0 : 1)
              }
            };
          })
        })),

      saveConversation: (userId, agentCode, titleFa, messages) =>
        set((s) => {
          const existing = s.conversations.find(
            (c) => c.userId === userId && c.agentCode === agentCode
          );
          const conversation = {
            id: existing?.id ?? uid('conv'),
            userId,
            agentCode,
            titleFa,
            messages,
            updatedAt: nowIso()
          };
          const conversations = existing
            ? s.conversations.map((c) => (c.id === existing.id ? conversation : c))
            : [conversation, ...s.conversations];
          const next = { ...s, conversations };
          return { conversations, ...(applyAchievements(next, userId) ?? {}) };
        }),

      deleteConversation: (id) =>
        set((s) => ({ conversations: s.conversations.filter((c) => c.id !== id) })),

      refreshAchievements: (userId) =>
        set((s) => applyAchievements(s, userId) ?? {}),

      saveKnowledgeDoc: (doc) =>
        set((s) => {
          const exists = s.knowledge.some((k) => k.id === doc.id);
          const knowledge = exists
            ? s.knowledge.map((k) => (k.id === doc.id ? { ...doc, updatedAt: nowIso() } : k))
            : [...s.knowledge, { ...doc, updatedAt: nowIso() }];
          return { knowledge };
        }),

      deleteKnowledgeDoc: (id) =>
        set((s) => ({ knowledge: s.knowledge.filter((k) => k.id !== id) })),

      updateSettings: (patch) =>
        set((s) => ({
          settings: { ...s.settings, ...patch },
          auditLogs: [auditEntry('u-admin', 'settings.update', 'club_settings', Object.keys(patch).join(',')), ...s.auditLogs]
        })),

      resetDemo: () => set(buildSeedDatabase())
    }),
    {
      name: PERSIST_KEY,
      version: PERSIST_VERSION,
      migrate: () => buildSeedDatabase() as unknown as Store
    }
  )
);

export const resetDemoStorage = () => {
  useDatabase.getState().resetDemo();
};
