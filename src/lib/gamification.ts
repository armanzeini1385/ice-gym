import type { Database } from '@/types';
import { dayKey, daysAgo } from '@/lib/utils';

export const LEVEL_THRESHOLDS = [0, 200, 500, 1000, 1800, 3000, 4500];

export function activeDates(db: Database, userId: string): Set<string> {
  const dates = new Set<string>();
  db.sessions
    .filter((s) => s.userId === userId && s.status === 'completed')
    .forEach((s) => dates.add(dayKey(new Date(s.startedAt))));
  db.foodLogs.filter((f) => f.userId === userId).forEach((f) => dates.add(f.date));
  db.recoveryLogs.filter((r) => r.userId === userId).forEach((r) => dates.add(r.date));
  db.attendance.filter((a) => a.userId === userId).forEach((a) => dates.add(dayKey(new Date(a.at))));
  db.waterLogs.filter((w) => w.userId === userId && w.cups > 0).forEach((w) => dates.add(w.date));
  return dates;
}

export function currentStreak(db: Database, userId: string): number {
  const dates = activeDates(db, userId);
  if (dates.size === 0) return 0;
  let cursor = 0;
  if (!dates.has(dayKey(daysAgo(0)))) {
    if (!dates.has(dayKey(daysAgo(1)))) return 0;
    cursor = 1;
  }
  let streak = 0;
  while (dates.has(dayKey(daysAgo(cursor)))) {
    streak += 1;
    cursor += 1;
    if (streak > 400) break;
  }
  return streak;
}

export function totalVolume(db: Database, userId: string): number {
  return db.sessions
    .filter((s) => s.userId === userId && s.status === 'completed')
    .reduce((sum, s) => sum + s.entries.reduce((v, e) => v + e.weightKg * e.reps, 0), 0);
}

export function likesReceived(db: Database, userId: string): number {
  return db.posts.filter((p) => p.userId === userId).reduce((n, p) => n + p.likes.length, 0);
}

export interface LevelInfo {
  level: number;
  points: number;
  currentFloor: number;
  nextAt: number | null;
  progressPct: number;
}

export function totalPoints(db: Database, userId: string): number {
  const sessions = db.sessions.filter((s) => s.userId === userId && s.status === 'completed').length;
  const foods = db.foodLogs.filter((f) => f.userId === userId).length;
  const recoveries = db.recoveryLogs.filter((r) => r.userId === userId).length;
  const visits = db.attendance.filter((a) => a.userId === userId).length;
  const posts = db.posts.filter((p) => p.userId === userId).length;
  const comments = db.posts.reduce(
    (n, p) => n + p.comments.filter((c) => c.userId === userId).length,
    0
  );
  const badges = db.userAchievements.filter((u) => u.userId === userId).length;
  return (
    sessions * 20 +
    foods * 3 +
    recoveries * 5 +
    visits * 10 +
    posts * 10 +
    comments * 2 +
    likesReceived(db, userId) * 2 +
    badges * 50 +
    currentStreak(db, userId) * 5
  );
}

export function levelInfo(points: number): LevelInfo {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (points >= LEVEL_THRESHOLDS[i]) level = i + 1;
  }
  const currentFloor = LEVEL_THRESHOLDS[level - 1];
  const nextAt = LEVEL_THRESHOLDS[level] ?? null;
  const progressPct = nextAt
    ? Math.round(((points - currentFloor) / (nextAt - currentFloor)) * 100)
    : 100;
  return { level, points, currentFloor, nextAt, progressPct: Math.min(100, Math.max(0, progressPct)) };
}

export function personalRecords(db: Database, userId: string) {
  const best = new Map<string, { max: number; improved: boolean; first: number }>();
  const sessions = db.sessions
    .filter((s) => s.userId === userId && s.status === 'completed')
    .sort((a, b) => +new Date(a.startedAt) - +new Date(b.startedAt));
  for (const session of sessions) {
    for (const entry of session.entries) {
      if (entry.weightKg <= 0) continue;
      const current = best.get(entry.exerciseId);
      if (!current) {
        best.set(entry.exerciseId, { max: entry.weightKg, improved: false, first: entry.weightKg });
      } else if (entry.weightKg > current.max) {
        best.set(entry.exerciseId, { ...current, max: entry.weightKg, improved: true });
      }
    }
  }
  return best;
}

export function prCount(db: Database, userId: string): number {
  let count = 0;
  personalRecords(db, userId).forEach((v) => {
    if (v.improved) count += 1;
  });
  return count;
}

function hasKey(db: Database, userId: string, key: string): boolean {
  return db.userAchievements.some((ua) => {
    if (ua.userId !== userId) return false;
    const ach = db.achievements.find((a) => a.id === ua.achievementId);
    return ach?.key === key;
  });
}

export function evaluateAchievements(db: Database, userId: string): string[] {
  const keys: string[] = [];
  const sessions = db.sessions.filter((s) => s.userId === userId && s.status === 'completed');
  const streak = currentStreak(db, userId);
  const volume = totalVolume(db, userId);
  const foodDates = new Set(db.foodLogs.filter((f) => f.userId === userId).map((f) => f.date));
  const recoveryDates = new Set(
    db.recoveryLogs.filter((r) => r.userId === userId).map((r) => r.date)
  );
  const agents = new Set(
    db.conversations.filter((c) => c.userId === userId).map((c) => c.agentCode)
  );

  if (sessions.length >= 1) keys.push('first_workout');
  if (streak >= 7) keys.push('streak_7');
  if (streak >= 30) keys.push('streak_30');
  if (volume >= 10000) keys.push('volume_10t');
  if (foodDates.size >= 7) keys.push('nutrition_week');
  if (prCount(db, userId) >= 3) keys.push('pr_hunter');
  if (likesReceived(db, userId) >= 10) keys.push('community_star');
  if (recoveryDates.size >= 7) keys.push('recovery_master');
  if (agents.size >= 3) keys.push('ai_explorer');

  const today = dayKey(daysAgo(0));
  for (const challenge of db.challenges) {
    if (!challenge.participants.includes(userId)) continue;
    if (challenge.endAt > today) continue;
    const progress = challengeProgress(db, challenge.id, userId);
    if (progress >= challenge.target) keys.push('challenge_winner');
  }

  return keys.filter((k) => !hasKey(db, userId, k));
}

export function challengeProgress(db: Database, challengeId: string, userId: string): number {
  const challenge = db.challenges.find((c) => c.id === challengeId);
  if (!challenge) return 0;
  switch (challenge.metric) {
    case 'sessions':
      return db.sessions.filter(
        (s) =>
          s.userId === userId &&
          s.status === 'completed' &&
          dayKey(new Date(s.startedAt)) >= challenge.startAt &&
          dayKey(new Date(s.startedAt)) <= challenge.endAt
      ).length;
    case 'volume':
      return Math.round(
        db.sessions
          .filter(
            (s) =>
              s.userId === userId &&
              s.status === 'completed' &&
              dayKey(new Date(s.startedAt)) >= challenge.startAt &&
              dayKey(new Date(s.startedAt)) <= challenge.endAt
          )
          .reduce((sum, s) => sum + s.entries.reduce((v, e) => v + e.weightKg * e.reps, 0), 0)
      );
    case 'water':
      return db.waterLogs
        .filter(
          (w) => w.userId === userId && w.date >= challenge.startAt && w.date <= challenge.endAt
        )
        .reduce((sum, w) => sum + w.cups, 0);
    case 'steps':
    default:
      return 0;
  }
}

export function leaderboard(db: Database) {
  return db.users
    .filter((u) => u.role === 'member')
    .map((u) => {
      const points = totalPoints(db, u.id);
      return {
        user: u,
        points,
        streak: currentStreak(db, u.id),
        sessions: db.sessions.filter((s) => s.userId === u.id && s.status === 'completed').length,
        level: levelInfo(points).level
      };
    })
    .sort((a, b) => b.points - a.points);
}
