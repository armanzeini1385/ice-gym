import type {
  BodyMeasurement,
  Database,
  FoodLog,
  Membership,
  MembershipStatus,
  NutritionPlan,
  Reservation,
  User,
  WorkoutDay,
  WorkoutPlan,
  WorkoutSession
} from '@/types';
import { dayKey, daysAgo, monthKey } from '@/lib/utils';
import { weekIndex } from '@/lib/format';
import { currentStreak, levelInfo, totalPoints, totalVolume } from '@/lib/gamification';

export function currentUser(db: Database): User | null {
  return db.users.find((u) => u.id === db.currentUserId) ?? null;
}

export function userById(db: Database, id: string | undefined): User | undefined {
  return db.users.find((u) => u.id === id);
}

export function computeMembershipStatus(m: Membership, now = new Date()): MembershipStatus {
  if (m.status === 'frozen') return 'frozen';
  const end = new Date(m.endAt).getTime();
  if (end < now.getTime()) return 'expired';
  if (end - now.getTime() <= 7 * 86400000) return 'expiring';
  return 'active';
}

export function membershipFor(db: Database, userId: string): Membership | undefined {
  return db.memberships
    .filter((m) => m.userId === userId)
    .sort((a, b) => +new Date(b.endAt) - +new Date(a.endAt))[0];
}

export function membershipPlanName(db: Database, planId: string | undefined) {
  const plan = db.membershipPlans.find((p) => p.id === planId);
  return plan?.nameFa ?? '—';
}

export function activePlanFor(db: Database, userId: string): WorkoutPlan | undefined {
  const plans = db.plans.filter((p) => p.userId === userId);
  return (
    plans.find((p) => p.status === 'active') ??
    plans.find((p) => p.status === 'approved') ??
    plans.find((p) => p.status === 'pending_review') ??
    plans.find((p) => p.status === 'draft')
  );
}

export function todaysPlanDay(plan: WorkoutPlan | undefined, date = new Date()): WorkoutDay | undefined {
  if (!plan) return undefined;
  const wi = weekIndex(date);
  return plan.days.find((d) => d.index === wi);
}

export function nextPlanDays(plan: WorkoutPlan | undefined, date = new Date()): WorkoutDay[] {
  if (!plan) return [];
  const wi = weekIndex(date);
  return [...plan.days].sort((a, b) => {
    const da = (a.index - wi + 7) % 7;
    const db = (b.index - wi + 7) % 7;
    return da - db;
  });
}

export function completedSessions(db: Database, userId: string): WorkoutSession[] {
  return db.sessions
    .filter((s) => s.userId === userId && s.status === 'completed')
    .sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt));
}

export function activeSession(db: Database, userId: string): WorkoutSession | undefined {
  return db.sessions.find((s) => s.userId === userId && s.status === 'in_progress');
}

export function sessionVolume(session: WorkoutSession): number {
  return session.entries.reduce((sum, e) => sum + e.weightKg * e.reps, 0);
}

export function weeklyStats(db: Database, userId: string) {
  const from = daysAgo(6);
  const sessions = db.sessions.filter(
    (s) => s.userId === userId && s.status === 'completed' && new Date(s.startedAt) >= from
  );
  const volume = sessions.reduce((sum, s) => sum + sessionVolume(s), 0);
  const minutes = Math.round(sessions.reduce((sum, s) => sum + (s.durationSec ?? 0), 0) / 60);
  return { count: sessions.length, volume, minutes };
}

export function previousWeekStats(db: Database, userId: string) {
  const from = daysAgo(13);
  const to = daysAgo(7);
  const sessions = db.sessions.filter(
    (s) =>
      s.userId === userId &&
      s.status === 'completed' &&
      new Date(s.startedAt) >= from &&
      new Date(s.startedAt) < to
  );
  return {
    count: sessions.length,
    volume: sessions.reduce((sum, s) => sum + sessionVolume(s), 0)
  };
}

function logsForDate(db: Database, userId: string, date: string): FoodLog[] {
  return db.foodLogs.filter((f) => f.userId === userId && f.date === date);
}

export function nutritionTotalsForDate(db: Database, userId: string, date = dayKey(new Date())) {
  const logs = logsForDate(db, userId, date);
  return logs.reduce(
    (acc, l) => ({
      kcal: acc.kcal + l.kcal,
      protein: acc.protein + l.protein,
      carbs: acc.carbs + l.carbs,
      fat: acc.fat + l.fat
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function activeNutritionPlan(db: Database, userId: string): NutritionPlan | undefined {
  return db.nutritionPlans
    .filter((p) => p.userId === userId)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .find((p) => p.status === 'active' || p.status === 'approved');
}

export function waterCups(db: Database, userId: string, date = dayKey(new Date())): number {
  return db.waterLogs
    .filter((w) => w.userId === userId && w.date === date)
    .reduce((sum, w) => sum + w.cups, 0);
}

export function adherencePct(db: Database, userId: string, days = 14): number {
  let adherent = 0;
  for (let i = 0; i < days; i += 1) {
    const date = dayKey(daysAgo(i));
    const logs = logsForDate(db, userId, date);
    const mealTypes = new Set(logs.map((l) => l.mealType));
    if (mealTypes.size >= 2) adherent += 1;
  }
  return Math.round((adherent / days) * 100);
}

export function measurementsAsc(db: Database, userId: string): BodyMeasurement[] {
  return db.measurements
    .filter((m) => m.userId === userId)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function latestMeasurement(db: Database, userId: string) {
  return measurementsAsc(db, userId).at(-1);
}

export function weightChange30d(db: Database, userId: string): number {
  const series = measurementsAsc(db, userId).filter((m) => m.date >= dayKey(daysAgo(30)));
  if (series.length < 2) return 0;
  return +(series.at(-1)!.weightKg - series[0].weightKg).toFixed(1);
}

export function recoveryLatest(db: Database, userId: string) {
  return db.recoveryLogs
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
}

export function recoveryScore(entry?: {
  sleepHours: number;
  sleepQuality: number;
  energy: number;
  soreness: number;
  stress: number;
}): number {
  if (!entry) return 0;
  const sleep = Math.min(1, entry.sleepHours / 8) * 40;
  const quality = (entry.sleepQuality / 10) * 20;
  const energy = (entry.energy / 10) * 25;
  const soreness = (entry.soreness / 10) * 10;
  const stress = (entry.stress / 10) * 5;
  return Math.round(Math.max(0, Math.min(100, sleep + quality + energy - soreness - stress + 20)));
}

export function memberLevel(db: Database, userId: string) {
  return levelInfo(totalPoints(db, userId));
}

export function coachClients(db: Database, coachId: string): User[] {
  return db.users.filter((u) => u.role === 'member' && u.coachId === coachId);
}

const RESERVATION_ACTIVE: Reservation['status'][] = ['pending', 'confirmed', 'accepted', 'in_progress'];

export function upcomingReservations(db: Database, userId: string): Reservation[] {
  const today = dayKey(new Date());
  return db.reservations
    .filter(
      (r) =>
        r.userId === userId &&
        RESERVATION_ACTIVE.includes(r.status) &&
        (r.date > today || (r.date === today && r.startTime >= '00:00'))
    )
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
}

export function nextReservation(db: Database, userId: string): Reservation | undefined {
  return upcomingReservations(db, userId)[0];
}

export function reservationsForDate(db: Database, date: string): Reservation[] {
  return db.reservations
    .filter((r) => r.date === date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export function todaysReservations(db: Database): Reservation[] {
  return reservationsForDate(db, dayKey(new Date()));
}

export function activeKitchenOrders(db: Database) {
  const statuses: string[] = ['new', 'accepted', 'preparing', 'ready'];
  return db.foodOrders
    .filter((o) => statuses.includes(o.status))
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

export function spaceBySlug(db: Database, slug: string) {
  return db.spaces.find((s) => s.slug === slug);
}

export function servicesForSpace(db: Database, spaceId: string) {
  return db.services.filter((s) => s.spaceId === spaceId && s.active);
}

export function serviceById(db: Database, id: string) {
  return db.services.find((s) => s.id === id);
}

export function publishedPosts(db: Database) {
  return db.blogPosts
    .filter((p) => p.status === 'published')
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
}

export function adminKpis(db: Database) {
  const now = new Date();
  const thisMonth = monthKey(now);
  const members = db.users.filter((u) => u.role === 'member');
  const activeMembers = members.filter((u) => {
    const m = membershipFor(db, u.id);
    return u.status === 'active' && m && computeMembershipStatus(m) !== 'expired';
  }).length;
  const monthPayments = db.payments.filter(
    (p) => p.status === 'paid' && monthKey(new Date(p.paidAt)) === thisMonth
  );
  const monthExpenses = db.expenses.filter((e) => monthKey(new Date(e.date)) === thisMonth);
  const revenue = monthPayments.reduce((s, p) => s + p.amount, 0);
  const expenses = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const newMembers = members.filter((u) => monthKey(new Date(u.joinedAt)) === thisMonth).length;
  const activeToday = new Set(
    db.attendance.filter((a) => dayKey(new Date(a.at)) === dayKey(now)).map((a) => a.userId)
  ).size;
  const monthSessions = db.sessions.filter(
    (s) => s.status === 'completed' && monthKey(new Date(s.startedAt)) === thisMonth
  ).length;
  const aiCost = db.aiUsage
    .filter((u) => monthKey(new Date(u.at)) === thisMonth)
    .reduce((s, u) => s + u.costUsd, 0);
  const expired = members.filter((u) => {
    const m = membershipFor(db, u.id);
    return !m || computeMembershipStatus(m) === 'expired';
  }).length;
  return {
    totalMembers: members.length,
    activeMembers,
    newMembers,
    activeToday,
    revenue,
    expenses,
    profit: revenue - expenses,
    monthSessions,
    aiCost,
    churnPct: members.length ? Math.round((expired / members.length) * 100) : 0
  };
}

export function revenueSeries(db: Database, months = 6) {
  const out: { key: string; revenue: number; expenses: number }[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = monthKey(d);
    const revenue = db.payments
      .filter((p) => p.status === 'paid' && monthKey(new Date(p.paidAt)) === key)
      .reduce((s, p) => s + p.amount, 0);
    const expenses = db.expenses
      .filter((e) => monthKey(new Date(e.date)) === key)
      .reduce((s, e) => s + e.amount, 0);
    out.push({ key, revenue, expenses });
  }
  return out;
}

export function crmSegments(db: Database) {
  const members = db.users.filter((u) => u.role === 'member' && u.status === 'active');
  const inactive: User[] = [];
  const expiring: User[] = [];
  const declining: User[] = [];
  for (const u of members) {
    const lastActivity = db.attendance
      .filter((a) => a.userId === u.id)
      .sort((a, b) => b.at.localeCompare(a.at))[0];
    if (!lastActivity || new Date(lastActivity.at) < daysAgo(14)) inactive.push(u);

    const m = membershipFor(db, u.id);
    if (m) {
      const status = computeMembershipStatus(m);
      if (status === 'expiring') expiring.push(u);
    }

    const recent = db.sessions.filter(
      (s) => s.userId === u.id && s.status === 'completed' && new Date(s.startedAt) >= daysAgo(30)
    ).length;
    const prior = db.sessions.filter(
      (s) =>
        s.userId === u.id &&
        s.status === 'completed' &&
        new Date(s.startedAt) >= daysAgo(60) &&
        new Date(s.startedAt) < daysAgo(30)
    ).length;
    if (prior > 0 && recent < prior * 0.5) declining.push(u);
  }
  return { inactive, expiring, declining };
}

export function aiUsageSummary(db: Database, days = 30) {
  const from = daysAgo(days);
  const logs = db.aiUsage.filter((u) => new Date(u.at) >= from);
  return {
    runs: logs.length,
    errors: logs.filter((l) => !l.ok).length,
    cost: logs.reduce((s, l) => s + l.costUsd, 0),
    avgMs: logs.length ? Math.round(logs.reduce((s, l) => s + l.ms, 0) / logs.length) : 0,
    byAgent: db.agents
      .map((a) => ({
        agent: a,
        runs: logs.filter((l) => l.agentId === a.id).length,
        cost: logs.filter((l) => l.agentId === a.id).reduce((s, l) => s + l.costUsd, 0)
      }))
      .sort((a, b) => b.runs - a.runs)
  };
}

export function notificationsFor(db: Database, userId: string) {
  return db.notifications
    .filter((n) => n.userId === userId || n.userId === 'all')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function unreadCount(db: Database, userId: string) {
  return notificationsFor(db, userId).filter((n) => !n.read).length;
}

export function memberDashboardStats(db: Database, userId: string) {
  const week = weeklyStats(db, userId);
  const prev = previousWeekStats(db, userId);
  return {
    week,
    prev,
    streak: currentStreak(db, userId),
    level: memberLevel(db, userId),
    adherence: adherencePct(db, userId, 14),
    volumeTotal: Math.round(totalVolume(db, userId)),
    recovery: recoveryScore(recoveryLatest(db, userId)),
    nextExpiry: membershipFor(db, userId)?.endAt
  };
}
