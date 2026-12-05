import { describe, expect, it } from 'vitest';
import { calcTargets } from '@/ai/engines/nutrition';
import { buildRecoveryAdvice } from '@/ai/engines/recovery';
import { parseVideoDescription } from '@/ai/engines/video';
import { routeMessage } from '@/ai/engines/supervisor';
import { currentStreak, levelInfo, totalPoints } from '@/lib/gamification';
import type { AthleteProfile, Database, RecoveryLog } from '@/types';

const profile = (patch: Partial<AthleteProfile>): AthleteProfile =>
  ({
    userId: 'u-test',
    age: 30,
    gender: 'male',
    heightCm: 180,
    weightKg: 80,
    targetWeightKg: 75,
    goal: 'fat_loss',
    experience: 'intermediate',
    trainingDays: 4,
    availableDays: [0, 2, 4, 6],
    equipment: ['gym'],
    limitations: [],
    foodPreferences: [],
    allergies: [],
    sleepHours: 7,
    activityLevel: 'moderate',
    history: [],
    ...patch
  }) as AthleteProfile;

const emptyDb = (patch: Partial<Database>): Database =>
  ({
    sessions: [],
    foodLogs: [],
    recoveryLogs: [],
    attendance: [],
    waterLogs: [],
    posts: [],
    userAchievements: [],
    achievements: [],
    ...patch
  }) as unknown as Database;

const recovery = (patch: Partial<RecoveryLog>): RecoveryLog => ({
  id: 'r1',
  userId: 'u-test',
  date: new Date().toISOString().slice(0, 10),
  sleepHours: 8,
  sleepQuality: 9,
  energy: 9,
  soreness: 2,
  stress: 2,
  ...patch
});

describe('nutrition targets (Mifflin-St Jeor)', () => {
  it('computes male fat-loss targets deterministically', () => {
    expect(calcTargets(profile({}))).toEqual({
      bmr: 1780,
      tdee: 2759,
      kcal: 2360,
      protein: 160,
      carbs: 270,
      fat: 71,
      waterCups: 8
    });
  });

  it('computes female muscle-gain targets with the minimum calorie floor', () => {
    const targets = calcTargets(
      profile({ gender: 'female', age: 40, heightCm: 165, weightKg: 60, activityLevel: 'sedentary', goal: 'muscle_gain' })
    );
    expect(targets.bmr).toBe(1270);
    expect(targets.kcal).toBe(1820);
    expect(targets.protein).toBe(108);
    expect(targets.carbs).toBe(223);
    expect(targets.waterCups).toBe(8);
  });

  it('never drops calories below the 1300 floor', () => {
    const targets = calcTargets(
      profile({ gender: 'female', age: 70, heightCm: 150, weightKg: 42, activityLevel: 'sedentary', goal: 'fat_loss' })
    );
    expect(targets.kcal).toBe(1300);
  });
});

describe('gamification levels', () => {
  it('maps thresholds to levels and next milestone', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, currentFloor: 0, nextAt: 200, progressPct: 0 });
    expect(levelInfo(200)).toMatchObject({ level: 2, currentFloor: 200, nextAt: 500, progressPct: 0 });
    expect(levelInfo(650)).toMatchObject({ level: 3, currentFloor: 500, nextAt: 1000, progressPct: 30 });
    expect(levelInfo(5000)).toMatchObject({ level: 7, nextAt: null, progressPct: 100 });
  });

  it('counts a consecutive activity streak from real events', () => {
    const now = new Date();
    const at = (days: number) => {
      const d = new Date(now);
      d.setDate(d.getDate() - days);
      d.setHours(12, 0, 0, 0);
      return d.toISOString();
    };
    const db = emptyDb({
      sessions: [0, 1, 2].map((d, i) => ({
        id: `s${i}`,
        userId: 'u-test',
        planId: 'p1',
        dayId: 'd1',
        status: 'completed' as const,
        startedAt: at(d),
        finishedAt: at(d),
        entries: [{ exerciseId: 'ex-bench-press', set: 1, weightKg: 60, reps: 10 }]
      }))
    });
    expect(currentStreak(db, 'u-test')).toBe(3);
    expect(totalPoints(db, 'u-test')).toBeGreaterThan(0);
  });
});

describe('recovery assistant', () => {
  it('returns a low band and educational disclaimer for poor recovery', () => {
    const advice = buildRecoveryAdvice(recovery({ sleepHours: 4, sleepQuality: 4, energy: 3, soreness: 8, stress: 8 }));
    expect(advice.score).toBe(44);
    expect(advice.level).toBe('low');
    expect(advice.redFlag).toBe(false);
    expect(advice.adviceFa.at(-1)).toContain('جایگزین تشخیص');
  });

  it('escalates red-flag symptoms to urgent medical review without diagnosing', () => {
    const advice = buildRecoveryAdvice(recovery({ note: 'درد قفسه سینه بعد از تمرین' }));
    expect(advice.redFlag).toBe(true);
    expect(advice.adviceFa[0]).toContain('بررسی فوری پزشکی');
    expect(advice.adviceFa.join(' ')).not.toContain('تشخیص شما');
  });

  it('handles a missing check-in without inventing data', () => {
    const advice = buildRecoveryAdvice(undefined);
    expect(advice.score).toBe(0);
    expect(advice.redFlag).toBe(false);
    expect(advice.adviceFa[0]).toContain('ثبت نشده');
  });
});

describe('video workout extraction', () => {
  it('parses per-exercise sets and reps from Persian descriptions', () => {
    const result = parseVideoDescription(
      'https://www.youtube.com/watch?v=abc',
      'پرس سینه هالتر ۴ ست ۱۰ تکرار؛ لت پول‌داون ۳ ست ۱۲ تکرار؛ اسکوات ۴ ست ۸ تکرار'
    );
    expect(result.ok).toBe(true);
    const byId = Object.fromEntries((result.extraction?.exercises ?? []).map((e) => [e.exerciseId, `${e.sets}x${e.reps}`]));
    expect(byId['ex-bench-press']).toBe('4x10');
    expect(byId['ex-lat-pulldown']).toBe('3x12');
    expect(byId['ex-back-squat']).toBe('4x8');
  });

  it('rejects unsupported hosts and empty descriptions', () => {
    expect(parseVideoDescription('https://example.com/v', 'اسکوات ۳ ست ۱۰').ok).toBe(false);
    expect(parseVideoDescription('https://youtu.be/abc', 'یک ویدیوی عمومی').ok).toBe(false);
  });
});

describe('supervisor routing', () => {
  const all = [
    'fitness_trainer',
    'nutrition_planner',
    'food_assistant',
    'recovery_assistant',
    'progress_analyzer',
    'motivation_coach',
    'club_management',
    'coach_assistant',
    'exercise_assistant',
    'support_assistant',
    'video_analyzer'
  ];

  it('routes to the highest-confidence enabled agent', () => {
    expect(routeMessage('این لینک یوتیوب تمرین را به برنامه تبدیل کن', all)).toBe('video_analyzer');
    expect(routeMessage('برای خواب و ریکاوری امروز چه کنم؟', all)).toBe('recovery_assistant');
  });

  it('never routes to a disabled agent and falls back to support', () => {
    const withoutVideo = all.filter((a) => a !== 'video_analyzer');
    expect(routeMessage('لینک یوتیوب', withoutVideo)).toBe('support_assistant');
    expect(routeMessage('سلام', all)).toBe('support_assistant');
  });
});
