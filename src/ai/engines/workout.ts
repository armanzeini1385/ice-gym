import type { AthleteProfile, Exercise, PlanExercise, WorkoutDay, WorkoutPlan } from '@/types';
import { seedExercises } from '@/data/exercises';
import { uid, nowIso } from '@/lib/utils';
import { workoutPlanSchema } from '@/ai/schemas';

type Focus = 'push' | 'pull' | 'legs' | 'upper' | 'lower' | 'full';

const FOCUS_META: Record<
  Focus,
  { labelFa: string; labelEn: string; focusFa: string; focusEn: string; quotas: Partial<Record<Exercise['category'], number>> }
> = {
  push: {
    labelFa: 'پوش',
    labelEn: 'Push',
    focusFa: 'سینه، سرشانه، پشت بازو',
    focusEn: 'Chest, shoulders, triceps',
    quotas: { chest: 2, shoulders: 2, arms: 1 }
  },
  pull: {
    labelFa: 'پول',
    labelEn: 'Pull',
    focusFa: 'پشت، جلو بازو',
    focusEn: 'Back and biceps',
    quotas: { back: 3, arms: 2 }
  },
  legs: {
    labelFa: 'پا',
    labelEn: 'Legs',
    focusFa: 'پا و شکم',
    focusEn: 'Legs and core',
    quotas: { legs: 4, abs: 1 }
  },
  upper: {
    labelFa: 'بالاتنه',
    labelEn: 'Upper Body',
    focusFa: 'سینه، پشت، سرشانه، بازو',
    focusEn: 'Chest, back, shoulders, arms',
    quotas: { chest: 1, back: 2, shoulders: 1, arms: 1 }
  },
  lower: {
    labelFa: 'پایین‌تنه',
    labelEn: 'Lower Body',
    focusFa: 'پا، باسن، شکم',
    focusEn: 'Legs, glutes, core',
    quotas: { legs: 4, abs: 1 }
  },
  full: {
    labelFa: 'کل بدن',
    labelEn: 'Full Body',
    focusFa: 'ترکیبی از تمام گروه‌ها',
    focusEn: 'All major muscle groups',
    quotas: { full_body: 2, chest: 1, back: 1, legs: 1 }
  }
};

const SPLITS: Record<number, Focus[]> = {
  1: ['full'],
  2: ['full', 'full'],
  3: ['push', 'pull', 'legs'],
  4: ['upper', 'lower', 'upper', 'lower'],
  5: ['push', 'pull', 'legs', 'upper', 'lower'],
  6: ['push', 'pull', 'legs', 'push', 'pull', 'legs']
};

const LIMITATION_BLOCKS: Record<string, string[]> = {
  knee: ['squat', 'lunge', 'leg-press', 'leg-extension', 'running', 'run', 'jump', 'step-up'],
  back: ['deadlift', 'barbell-row', 'good-morning', 'back-squat', 'hyperextension'],
  shoulder: ['overhead', 'military', 'lateral-raise', 'dips', 'upright-row'],
  wrist: ['push-up', 'barbell', 'dumbbell-fly', 'plank'],
  ankle: ['run', 'jump', 'calf', 'lunge'],
  hip: ['deadlift', 'squat', 'hip-thrust', 'lunge']
};

function compoundScore(exercise: Exercise): number {
  const slug = exercise.slug;
  let score = 0;
  if (/squat|bench|deadlift|row|press|pulldown|lunge|pullup|pull-up/.test(slug)) score += 2;
  if (exercise.category === 'full_body') score += 1;
  if (exercise.category === 'cardio') score -= 1;
  return score;
}

function isBlocked(exercise: Exercise, limitations: string[]): boolean {
  const haystack = `${exercise.slug} ${exercise.nameEn.toLowerCase()} ${exercise.nameFa}`.toLowerCase();
  return limitations.some((limitation) => {
    const key = limitation.toLowerCase();
    const blocks = LIMITATION_BLOCKS[key] ?? [];
    return blocks.some((token) => haystack.includes(token));
  });
}

function availableExercises(profile: AthleteProfile): Exercise[] {
  return seedExercises.filter((exercise) => {
    if (exercise.level === 'advanced' && profile.experience === 'beginner') return false;
    if (exercise.level === 'intermediate' && profile.experience === 'beginner' && exercise.category !== 'full_body') {
      return false;
    }
    if (!exercise.equipment.includes('bodyweight')) {
      const usesAvailable = exercise.equipment.some((eq) => profile.equipment.includes(eq));
      if (!usesAvailable) return false;
    }
    if (isBlocked(exercise, profile.limitations)) return false;
    return true;
  });
}

function prescription(profile: AthleteProfile, exercise: Exercise): PlanExercise {
  if (exercise.category === 'cardio') {
    return { exerciseId: exercise.id, sets: 1, reps: '15 min', restSec: 60 };
  }
  const scheme = {
    strength: { sets: 4, reps: '4-6', restSec: 150 },
    muscle_gain: { sets: 4, reps: '8-12', restSec: 90 },
    fat_loss: { sets: 3, reps: '12-15', restSec: 45 },
    endurance: { sets: 3, reps: '15-20', restSec: 35 },
    general: { sets: 3, reps: '10-12', restSec: 60 }
  }[profile.goal];
  const sets = profile.experience === 'beginner' ? Math.max(2, scheme.sets - 1) : scheme.sets;
  if (exercise.category === 'abs') {
    return { exerciseId: exercise.id, sets: 3, reps: '12-15', restSec: 40 };
  }
  return { exerciseId: exercise.id, sets, reps: scheme.reps, restSec: scheme.restSec };
}

function pickForFocus(
  profile: AthleteProfile,
  focus: Focus,
  used: Set<string>,
  daySeed: number
): PlanExercise[] {
  const meta = FOCUS_META[focus];
  const pool = availableExercises(profile);
  const chosen: Exercise[] = [];
  const inDay = new Set<string>();
  const focusCategories = Object.keys(meta.quotas) as Exercise['category'][];

  for (const [category, quota] of Object.entries(meta.quotas) as [Exercise['category'], number][]) {
    const candidates = pool
      .filter((e) => e.category === category && !inDay.has(e.id))
      .sort((a, b) => {
        const usedDelta = Number(used.has(a.id)) - Number(used.has(b.id));
        if (usedDelta !== 0) return usedDelta;
        const scoreDelta = compoundScore(b) - compoundScore(a);
        if (scoreDelta !== 0) return scoreDelta;
        return a.slug.localeCompare(b.slug);
      });
    let picked = 0;
    for (const candidate of candidates) {
      if (picked >= quota) break;
      chosen.push(candidate);
      inDay.add(candidate.id);
      picked += 1;
    }
  }

  if (chosen.length < 4) {
    const fillers = pool
      .filter(
        (e) =>
          !inDay.has(e.id) &&
          (focusCategories.includes(e.category) || e.category === 'abs' || e.category === 'cardio')
      )
      .sort((a, b) => compoundScore(b) - compoundScore(a));
    for (const filler of fillers) {
      if (chosen.length >= 4) break;
      chosen.push(filler);
      inDay.add(filler.id);
    }
  }

  if (chosen.length === 0) {
    const fallback = pool.filter((e) => e.category !== 'cardio').slice(0, 4);
    chosen.push(...fallback);
  }

  if (chosen.length > 0) {
    const rotate = daySeed % chosen.length;
    chosen.push(...chosen.splice(0, rotate));
  }

  return chosen.map((exercise) => {
    used.add(exercise.id);
    return prescription(profile, exercise);
  });
}

export function planDayIndices(profile: AthleteProfile): number[] {
  const desired = Math.min(6, Math.max(1, profile.trainingDays));
  const available = [...new Set(profile.availableDays)].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b);
  if (available.length >= desired) return available.slice(0, desired);
  const defaults: Record<number, number[]> = {
    1: [0],
    2: [0, 3],
    3: [0, 2, 4],
    4: [0, 1, 3, 4],
    5: [0, 1, 2, 4, 5],
    6: [0, 1, 2, 3, 4, 5]
  };
  return defaults[desired] ?? defaults[3];
}

export function generateWorkoutPlan(profile: AthleteProfile, userId: string): WorkoutPlan {
  const dayCount = Math.min(6, Math.max(1, profile.trainingDays));
  const focuses = SPLITS[dayCount] ?? SPLITS[3];
  const indices = planDayIndices(profile);
  const used = new Set<string>();
  const focusTotals = focuses.reduce<Record<string, number>>((acc, f) => {
    acc[f] = (acc[f] ?? 0) + 1;
    return acc;
  }, {});
  const focusSeen: Record<string, number> = {};

  const days: WorkoutDay[] = focuses.map((focus, i) => {
    const meta = FOCUS_META[focus];
    focusSeen[focus] = (focusSeen[focus] ?? 0) + 1;
    const suffix =
      focusTotals[focus] > 1 ? (focusSeen[focus] === 1 ? ' A' : ' B') : '';
    return {
      id: uid('pd'),
      index: indices[i] ?? i,
      labelFa: `${meta.labelFa}${suffix}`,
      labelEn: `${meta.labelEn}${suffix}`,
      focusFa: meta.focusFa,
      focusEn: meta.focusEn,
      exercises: pickForFocus(profile, focus, used, i)
    };
  });

  const titleFa = `برنامه ${dayCount} روزه ${profile.goal === 'fat_loss' ? 'چربی‌سوزی' : profile.goal === 'muscle_gain' ? 'حجم‌دهی' : profile.goal === 'strength' ? 'قدرتی' : profile.goal === 'endurance' ? 'استقامتی' : 'عمومی'}`;
  const goalEn = {
    fat_loss: 'Fat Loss',
    muscle_gain: 'Muscle Gain',
    strength: 'Strength',
    endurance: 'Endurance',
    general: 'General Fitness'
  }[profile.goal];

  const plan: WorkoutPlan = {
    id: uid('wp'),
    userId,
    titleFa,
    titleEn: `${dayCount}-Day ${goalEn} Plan`,
    goal: profile.goal,
    level: profile.experience,
    days,
    status: 'pending_review',
    createdBy: 'ai',
    createdAt: nowIso(),
    history: [{ at: nowIso(), action: 'generated_by_ai', actorId: userId }]
  };

  return workoutPlanSchema.parse(plan) as WorkoutPlan;
}
