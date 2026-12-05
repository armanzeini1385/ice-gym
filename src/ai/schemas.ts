import { z } from 'zod';

export const planExerciseSchema = z.object({
  exerciseId: z.string().min(1),
  sets: z.number().int().min(1).max(10),
  reps: z.string().min(1),
  restSec: z.number().int().min(15).max(600),
  weightKg: z.number().min(0).optional(),
  noteFa: z.string().optional()
});

export const workoutDaySchema = z.object({
  id: z.string(),
  index: z.number().int().min(0).max(6),
  labelFa: z.string(),
  labelEn: z.string(),
  focusFa: z.string(),
  focusEn: z.string(),
  exercises: z.array(planExerciseSchema).min(1).max(10)
});

export const workoutPlanSchema = z.object({
  id: z.string(),
  userId: z.string(),
  titleFa: z.string(),
  titleEn: z.string(),
  goal: z.enum(['fat_loss', 'muscle_gain', 'strength', 'endurance', 'general']),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  days: z.array(workoutDaySchema).min(1).max(7),
  status: z.enum(['draft', 'pending_review', 'approved', 'active', 'archived']),
  createdBy: z.enum(['ai', 'coach']),
  creatorId: z.string().optional(),
  coachNoteFa: z.string().optional(),
  createdAt: z.string(),
  history: z.array(z.object({ at: z.string(), action: z.string(), actorId: z.string() }))
});

export const mealSchema = z.object({
  id: z.string(),
  titleFa: z.string(),
  titleEn: z.string(),
  time: z.string(),
  items: z.array(z.object({ foodId: z.string(), grams: z.number().min(1) }))
});

export const nutritionPlanSchema = z.object({
  id: z.string(),
  userId: z.string(),
  kcal: z.number().min(800).max(6000),
  protein: z.number().min(0),
  carbs: z.number().min(0),
  fat: z.number().min(0),
  meals: z.array(mealSchema).min(1),
  status: z.enum(['pending_review', 'approved', 'active']),
  createdBy: z.enum(['ai', 'nutritionist']),
  createdAt: z.string(),
  dietitianNoteFa: z.string().optional()
});

export const foodAnalysisItemSchema = z.object({
  nameFa: z.string(),
  nameEn: z.string(),
  grams: z.number().min(1),
  kcal: z.number().min(0),
  protein: z.number().min(0),
  carbs: z.number().min(0),
  fat: z.number().min(0),
  confidence: z.number().min(0).max(1),
  matchedFoodId: z.string().optional()
});

export const foodAnalysisSchema = z.object({
  id: z.string(),
  userId: z.string(),
  imageName: z.string().optional(),
  items: z.array(foodAnalysisItemSchema),
  status: z.enum(['draft', 'logged']),
  createdAt: z.string(),
  provider: z.enum(['local', 'openai', 'n8n']),
  note: z.string().optional()
});

export const extractedExerciseSchema = z.object({
  exerciseId: z.string(),
  sets: z.number().int().min(1).max(10),
  reps: z.string(),
  restSec: z.number().int().min(15).max(600)
});

export const videoExtractionSchema = z.object({
  titleFa: z.string(),
  titleEn: z.string(),
  sourceHost: z.string(),
  exercises: z.array(extractedExerciseSchema),
  warningsFa: z.array(z.string()),
  warningsEn: z.array(z.string())
});

export const progressReportSchema = z.object({
  weightChangeKg: z.number(),
  sessionsLast30: z.number(),
  volumeLast30: z.number(),
  adherencePct: z.number(),
  summaryFa: z.string(),
  summaryEn: z.string(),
  recommendationsFa: z.array(z.string()),
  recommendationsEn: z.array(z.string())
});

export const recoveryAdviceSchema = z.object({
  score: z.number().min(0).max(100),
  level: z.enum(['low', 'medium', 'high']),
  adviceFa: z.array(z.string()),
  adviceEn: z.array(z.string()),
  redFlag: z.boolean()
});

export type WorkoutPlanOutput = z.infer<typeof workoutPlanSchema>;
export type NutritionPlanOutput = z.infer<typeof nutritionPlanSchema>;
export type FoodAnalysisItemOutput = z.infer<typeof foodAnalysisItemSchema>;
export type VideoExtractionOutput = z.infer<typeof videoExtractionSchema>;
export type ProgressReportOutput = z.infer<typeof progressReportSchema>;
export type RecoveryAdviceOutput = z.infer<typeof recoveryAdviceSchema>;
