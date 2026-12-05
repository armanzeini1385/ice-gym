import type { AthleteProfile, Meal, NutritionPlan } from '@/types';
import { seedFoods } from '@/data/catalog';
import { nowIso, round, uid } from '@/lib/utils';
import { nutritionPlanSchema, type FoodAnalysisItemOutput } from '@/ai/schemas';
import { findFoodMentions, gramsForMention } from '@/lib/text';

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  waterCups: number;
}

const ACTIVITY_FACTOR: Record<AthleteProfile['activityLevel'], number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725
};

export function calcTargets(profile: AthleteProfile): NutritionTargets {
  const bmr =
    10 * profile.weightKg +
    6.25 * profile.heightCm -
    5 * profile.age +
    (profile.gender === 'male' ? 5 : -161);
  const tdee = bmr * ACTIVITY_FACTOR[profile.activityLevel];
  const adjustment = {
    fat_loss: -400,
    muscle_gain: 300,
    strength: 200,
    endurance: 100,
    general: 0
  }[profile.goal];
  const kcal = Math.max(1300, Math.round((tdee + adjustment) / 10) * 10);
  const proteinPerKg = {
    fat_loss: 2.0,
    muscle_gain: 1.8,
    strength: 1.8,
    endurance: 1.4,
    general: 1.6
  }[profile.goal];
  const protein = Math.round(profile.weightKg * proteinPerKg);
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    kcal,
    protein,
    carbs,
    fat,
    waterCups: Math.max(8, Math.round(profile.weightKg / 10))
  };
}

interface TemplateItem {
  foodId: string;
  grams: number;
}

const MEAL_TEMPLATES: { titleFa: string; titleEn: string; time: string; share: number; items: TemplateItem[] }[] = [
  {
    titleFa: 'صبحانه',
    titleEn: 'Breakfast',
    time: '08:00',
    share: 0.25,
    items: [
      { foodId: 'food-oats', grams: 60 },
      { foodId: 'food-milk', grams: 200 },
      { foodId: 'food-egg', grams: 100 },
      { foodId: 'food-banana', grams: 100 },
      { foodId: 'food-walnut', grams: 10 }
    ]
  },
  {
    titleFa: 'ناهار',
    titleEn: 'Lunch',
    time: '13:00',
    share: 0.33,
    items: [
      { foodId: 'food-rice', grams: 180 },
      { foodId: 'food-chicken', grams: 150 },
      { foodId: 'food-lettuce', grams: 100 },
      { foodId: 'food-tomato', grams: 100 },
      { foodId: 'food-olive-oil', grams: 7 }
    ]
  },
  {
    titleFa: 'میان‌وعده',
    titleEn: 'Snack',
    time: '17:00',
    share: 0.15,
    items: [
      { foodId: 'food-greek-yogurt', grams: 150 },
      { foodId: 'food-apple', grams: 150 },
      { foodId: 'food-pistachio', grams: 20 }
    ]
  },
  {
    titleFa: 'شام',
    titleEn: 'Dinner',
    time: '20:30',
    share: 0.27,
    items: [
      { foodId: 'food-potato', grams: 200 },
      { foodId: 'food-salmon', grams: 130 },
      { foodId: 'food-cucumber', grams: 100 },
      { foodId: 'food-olive-oil', grams: 7 }
    ]
  }
];

const GLUTEN_FOODS = new Set(['food-barbari', 'food-sangak', 'food-oats']);
const MEAT_FOODS = new Set([
  'food-chicken',
  'food-beef',
  'food-koobideh',
  'food-salmon',
  'food-tuna'
]);
const DAIRY_FOODS = new Set([
  'food-milk',
  'food-yogurt',
  'food-greek-yogurt',
  'food-cheese',
  'food-whey'
]);

function excluded(foodId: string, profile: AthleteProfile): boolean {
  const restrictions = [...profile.allergies, ...profile.foodPreferences].map((r) => r.toLowerCase());
  if (restrictions.some((r) => r.includes('lactose') || r.includes('dairy'))) {
    if (DAIRY_FOODS.has(foodId)) return true;
  }
  if (restrictions.some((r) => r.includes('gluten'))) {
    if (GLUTEN_FOODS.has(foodId)) return true;
  }
  if (restrictions.some((r) => r.includes('vegan') || r.includes('vegetarian'))) {
    if (MEAT_FOODS.has(foodId)) return true;
  }
  if (restrictions.some((r) => r.includes('vegan'))) {
    if (DAIRY_FOODS.has(foodId) || foodId === 'food-egg') return true;
  }
  return false;
}

function foodById(id: string) {
  return seedFoods.find((f) => f.id === id);
}

function scaleMeal(
  template: (typeof MEAL_TEMPLATES)[number],
  profile: AthleteProfile,
  targetKcal: number
): Meal {
  const items = template.items.filter((item) => !excluded(item.foodId, profile));
  const baseKcal = items.reduce((sum, item) => {
    const food = foodById(item.foodId);
    return sum + (food ? (food.kcal * item.grams) / 100 : 0);
  }, 0);
  const scale = baseKcal > 0 ? Math.min(1.7, Math.max(0.55, targetKcal / baseKcal)) : 1;
  return {
    id: uid('meal'),
    titleFa: template.titleFa,
    titleEn: template.titleEn,
    time: template.time,
    items: items.map((item) => ({
      foodId: item.foodId,
      grams: Math.max(5, Math.round((item.grams * scale) / 5) * 5)
    }))
  };
}

export function generateNutritionPlan(profile: AthleteProfile, userId: string): NutritionPlan {
  const targets = calcTargets(profile);
  const meals = MEAL_TEMPLATES.map((template) =>
    scaleMeal(template, profile, targets.kcal * template.share)
  );

  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const meal of meals) {
    for (const item of meal.items) {
      const food = foodById(item.foodId);
      if (!food) continue;
      kcal += (food.kcal * item.grams) / 100;
      protein += (food.protein * item.grams) / 100;
      carbs += (food.carbs * item.grams) / 100;
      fat += (food.fat * item.grams) / 100;
    }
  }

  const plan: NutritionPlan = {
    id: uid('np'),
    userId,
    kcal: Math.round(kcal),
    protein: round(protein, 1),
    carbs: round(carbs, 1),
    fat: round(fat, 1),
    meals,
    status: 'pending_review',
    createdBy: 'ai',
    createdAt: nowIso(),
    dietitianNoteFa: 'این برنامه توسط هوش مصنوعی بر پایه فرمول Mifflin-St Jeor تولید شده و نیازمند بازبینی کارشناس تغذیه است.'
  };

  return nutritionPlanSchema.parse(plan) as NutritionPlan;
}

export function analyzeFoodText(text: string): FoodAnalysisItemOutput[] {
  const mentions = findFoodMentions(text, seedFoods);
  const merged = new Map<string, FoodAnalysisItemOutput>();

  for (const mention of mentions) {
    const grams = gramsForMention(text, mention);
    const food = mention.food;
    const existing = merged.get(food.id);
    const item: FoodAnalysisItemOutput = {
      nameFa: food.nameFa,
      nameEn: food.nameEn,
      grams: (existing?.grams ?? 0) + grams,
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      confidence: Math.max(existing?.confidence ?? 0, mention.confidence),
      matchedFoodId: food.id
    };
    const totalGrams = item.grams;
    item.kcal = Math.round((food.kcal * totalGrams) / 100);
    item.protein = round((food.protein * totalGrams) / 100, 1);
    item.carbs = round((food.carbs * totalGrams) / 100, 1);
    item.fat = round((food.fat * totalGrams) / 100, 1);
    merged.set(food.id, item);
  }

  return [...merged.values()].slice(0, 8);
}

export function macrosForItems(items: { foodId: string; grams: number }[]) {
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const item of items) {
    const food = foodById(item.foodId);
    if (!food) continue;
    kcal += (food.kcal * item.grams) / 100;
    protein += (food.protein * item.grams) / 100;
    carbs += (food.carbs * item.grams) / 100;
    fat += (food.fat * item.grams) / 100;
  }
  return { kcal: Math.round(kcal), protein: round(protein, 1), carbs: round(carbs, 1), fat: round(fat, 1) };
}
