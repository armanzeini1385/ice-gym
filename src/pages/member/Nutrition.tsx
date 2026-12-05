import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Apple,
  Droplets,
  Dumbbell,
  Flame,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  Wheat
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { activeNutritionPlan, nutritionTotalsForDate, waterCups } from '@/lib/selectors';
import { calcTargets } from '@/ai/engines/nutrition';
import { runAgent } from '@/ai/runner';
import { dayKey, daysAgo, uid } from '@/lib/utils';
import { formatNumber, toPersianDigits } from '@/lib/format';
import type { FoodLog, Meal } from '@/types';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, ProgressRing } from '@/components/ui';
import { cn } from '@/lib/utils';

const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
type MealType = (typeof mealTypes)[number];

export default function Nutrition() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const logFood = useDatabase((s) => s.logFood);
  const deleteFoodLog = useDatabase((s) => s.deleteFoodLog);
  const addWater = useDatabase((s) => s.addWater);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const profile = db.athleteProfiles.find((p) => p.userId === me?.id);
  const plan = me ? activeNutritionPlan(db, me.id) : undefined;
  const pendingPlan = me
    ? db.nutritionPlans
        .filter((p) => p.userId === me.id && p.status === 'pending_review')
        .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0]
    : undefined;
  const targets = profile ? calcTargets(profile) : undefined;
  const today = dayKey(new Date());
  const totals = me ? nutritionTotalsForDate(db, me.id, today) : { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  const todayLogs = me
    ? db.foodLogs
        .filter((l) => l.userId === me.id && l.date === today)
        .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    : [];
  const cups = me ? waterCups(db, me.id) : 0;

  const [generating, setGenerating] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [presetMeal, setPresetMeal] = useState<MealType>('breakfast');
  const [foodQuery, setFoodQuery] = useState('');
  const [selectedFoodId, setSelectedFoodId] = useState('');
  const [grams, setGrams] = useState('100');

  const week = useMemo(() => {
    if (!me) return [];
    const targetKcal = targets?.kcal ?? plan?.kcal ?? 2200;
    return Array.from({ length: 7 }).map((_, i) => {
      const date = dayKey(daysAgo(6 - i));
      const total = nutritionTotalsForDate(db, me.id, date).kcal;
      return {
        date,
        pct: Math.min(100, Math.round((total / targetKcal) * 100)),
        kcal: total,
        label: new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { weekday: 'short' }).format(new Date(date))
      };
    });
  }, [db, me, targets, plan, fa]);

  if (!me) return null;

  const generate = async () => {
    setGenerating(true);
    try {
      const result = await runAgent({
        agentCode: 'nutrition_planner',
        userId: me.id,
        messages: [{ role: 'user', content: 'برنامه غذایی جدید برای من بساز', at: new Date().toISOString() }]
      });
      toast(result.text.split('\n')[0], result.structured ? 'success' : 'info');
    } catch (error) {
      toast((error as Error).message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const openLog = (meal: MealType = 'breakfast') => {
    setPresetMeal(meal);
    setSelectedFoodId('');
    setFoodQuery('');
    setGrams('100');
    setLogOpen(true);
  };

  const foodMatches = db.foods
    .filter((f) => {
      const q = foodQuery.trim().toLowerCase();
      if (!q) return true;
      return f.nameFa.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q);
    })
    .slice(0, 12);

  const submitLog = () => {
    const food = db.foods.find((f) => f.id === selectedFoodId);
    if (!food) {
      toast(fa ? 'یک غذا انتخاب کنید' : 'Select a food', 'error');
      return;
    }
    const g = Math.max(1, Number(grams) || 100);
    const factor = g / 100;
    const log: FoodLog = {
      id: uid('fl'),
      userId: me.id,
      date: today,
      mealType: presetMeal,
      nameFa: food.nameFa,
      nameEn: food.nameEn,
      grams: g,
      kcal: Math.round(food.kcal * factor),
      protein: +(food.protein * factor).toFixed(1),
      carbs: +(food.carbs * factor).toFixed(1),
      fat: +(food.fat * factor).toFixed(1),
      source: 'manual',
      createdAt: new Date().toISOString()
    };
    logFood(log);
    setLogOpen(false);
    toast(t('nutrition.foodAdded'), 'success');
  };

  const mealLabel = (type: MealType) => t(`nutrition.${type}`);

  const renderMealItems = (meal: Meal) =>
    meal.items.map((item) => {
      const food = db.foods.find((f) => f.id === item.foodId);
      if (!food) return null;
      const factor = item.grams / 100;
      return (
        <div key={`${meal.id}-${item.foodId}`} className="flex items-center justify-between py-1 text-xs">
          <span className="text-white/65">
            {fa ? food.nameFa : food.nameEn}
            <span className="mr-1 text-white/35">({formatNumber(item.grams, fa)} {t('nutrition.gram')})</span>
          </span>
          <span className="text-white/40">{formatNumber(Math.round(food.kcal * factor), fa)} {t('nutrition.kcal')}</span>
        </div>
      );
    });

  const gramUnit = fa ? 'گرم' : 'g';
  const kcalUnit = t('nutrition.kcal');

  const macroBar = (label: string, value: number, target: number, color: string) => {
    const pct = Math.min(100, target ? Math.round((value / target) * 100) : 0);
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-white/55">{label}</span>
          <span className="text-white/40">
            {formatNumber(Math.round(value), fa)} / {formatNumber(target, fa)} {gramUnit}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className={cn('h-full rounded-full', color)} style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('nutrition.title')}
        subtitle={t('nutrition.subtitle')}
        action={
          <Button size="sm" onClick={generate} disabled={generating}>
            {generating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {generating ? t('nutrition.generating') : t('nutrition.generate')}
          </Button>
        }
      />

      {pendingPlan && !plan && (
        <Card className="border-warn/30 bg-warn/5">
          <p className="text-sm font-bold text-warn">{t('nutrition.pendingReview')}</p>
          <p className="mt-1 text-xs leading-5 text-white/55">
            {fa
              ? 'برنامه ساخته شده اما تا تأیید متخصص تغذیه فعال نمی‌شود. با حساب m.rostami (متخصص تغذیه) تأیید کنید.'
              : 'Plan created but stays inactive until dietitian approval. Sign in as the nutritionist account to approve.'}
          </p>
        </Card>
      )}

      {targets && (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">{t('nutrition.targets')}</p>
              <Badge tone="lime">
                <Flame className="size-3.5" /> {formatNumber(targets.kcal, fa)} {t('nutrition.kcal')}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                {
                  label: t('nutrition.targetKcal'),
                  value: targets.kcal,
                  unit: '',
                  icon: <Flame className="size-3.5" />,
                  tile: 'border-warn/25 bg-gradient-to-br from-warn/15 to-transparent',
                  chip: 'bg-warn/15 text-warn'
                },
                {
                  label: t('nutrition.proteinTarget'),
                  value: targets.protein,
                  unit: gramUnit,
                  icon: <Dumbbell className="size-3.5" />,
                  tile: 'border-teal/25 bg-gradient-to-br from-teal/15 to-transparent',
                  chip: 'bg-teal/15 text-teal'
                },
                {
                  label: t('nutrition.carbsTarget'),
                  value: targets.carbs,
                  unit: gramUnit,
                  icon: <Wheat className="size-3.5" />,
                  tile: 'border-lime/25 bg-gradient-to-br from-lime/15 to-transparent',
                  chip: 'bg-lime/15 text-lime'
                },
                {
                  label: t('nutrition.fatTarget'),
                  value: targets.fat,
                  unit: gramUnit,
                  icon: <Droplets className="size-3.5" />,
                  tile: 'border-coral/25 bg-gradient-to-br from-coral/15 to-transparent',
                  chip: 'bg-coral/15 text-coral'
                }
              ].map((item) => (
                <div key={item.label} className={cn('rounded-2xl border p-3', item.tile)}>
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[10px] leading-4 text-white/45">{item.label}</p>
                    <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg', item.chip)}>{item.icon}</span>
                  </div>
                  <p className="display-num mt-2 text-xl font-extrabold text-white">
                    {formatNumber(item.value, fa)}
                    {item.unit ? <span className="ms-1 text-[9px] font-medium text-white/35">{item.unit}</span> : null}
                  </p>
                </div>
              ))}
            </div>
            <div className="space-y-3 border-t border-white/10 pt-4">
              {macroBar(t('nutrition.proteinTarget'), totals.protein, targets.protein, 'bg-teal')}
              {macroBar(t('nutrition.carbsTarget'), totals.carbs, targets.carbs, 'bg-lime')}
              {macroBar(t('nutrition.fatTarget'), totals.fat, targets.fat, 'bg-warn')}
            </div>
            <p className="text-[11px] leading-5 text-white/35">
              {fa
                ? 'محاسبه بر پایه معادله میفلین-است جور، سطح فعالیت و هدف شما انجام می‌شود.'
                : 'Calculated with the Mifflin-St Jeor equation, activity level and your goal.'}
            </p>
          </Card>

          <Card className="flex flex-col items-center justify-center gap-3">
            <ProgressRing
              value={targets.kcal ? Math.min(100, Math.round((totals.kcal / targets.kcal) * 100)) : 0}
              size={130}
            >
              <div className="text-center">
                <p className="text-lg font-extrabold text-lime">{formatNumber(Math.round(totals.kcal), fa)}</p>
                <p className="text-[10px] text-white/40">
                  {fa ? 'از' : 'of'} {formatNumber(targets.kcal, fa)}
                </p>
              </div>
            </ProgressRing>
            <p className="text-[11px] text-white/40">{t('nutrition.loggingHint')}</p>
            <div className="flex w-full items-center justify-between rounded-xl bg-lime/10 px-3 py-2">
              <span className="flex items-center gap-1.5 text-xs text-lime">
                <Droplets className="size-4" /> {t('nutrition.water')} · {formatNumber(cups, fa)} {t('nutrition.waterCups')}
              </span>
              <button
                onClick={() => addWater(me.id)}
                className="rounded-lg bg-lime/20 px-2 py-1 text-[11px] text-lime hover:bg-lime/30"
              >
                + {t('nutrition.addWater')}
              </button>
            </div>
          </Card>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{t('nutrition.planMeals')}</p>
            <Button size="sm" variant="outline" onClick={() => openLog('breakfast')}>
              <Plus className="size-4" /> {t('nutrition.addFood')}
            </Button>
          </div>
          {plan ? (
            <div className="space-y-3">
              {plan.meals.map((meal) => {
                const total = meal.items.reduce((acc, item) => {
                  const food = db.foods.find((f) => f.id === item.foodId);
                  return acc + (food ? Math.round((food.kcal * item.grams) / 100) : 0);
                }, 0);
                return (
                  <div key={meal.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                    <div className="flex items-center justify-between">
                      <p className="flex items-center gap-1.5 text-xs font-bold">
                        <UtensilsCrossed className="size-3.5 text-lime" />
                        {fa ? meal.titleFa : meal.titleEn}
                        <span className="font-normal text-white/35">· {toPersianDigits(meal.time, fa)}</span>
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-white/40">{formatNumber(total, fa)} {t('nutrition.kcal')}</span>
                        <button
                          onClick={() => openLog(meal.id.includes('breakfast') ? 'breakfast' : meal.time < '12' ? 'breakfast' : meal.time < '17' ? 'lunch' : 'dinner')}
                          className="grid size-6 place-items-center rounded-md bg-lime/10 text-lime hover:bg-lime/20"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 divide-y divide-white/5">{renderMealItems(meal)}</div>
                  </div>
                );
              })}
              {plan.dietitianNoteFa && (
                <div className="rounded-xl bg-teal/10 p-3 text-[11px] leading-5 text-teal">
                  {t('nutrition.dietitianNote')}: {plan.dietitianNoteFa}
                </div>
              )}
              <p className="text-[11px] text-white/35">
                {plan.createdBy === 'ai' ? (fa ? 'ساخته‌شده توسط هوش مصنوعی' : 'Generated by AI') : (fa ? 'تنظیم متخصص تغذیه' : 'Set by dietitian')}
                {' · '}
                {plan.status === 'pending_review' ? t('nutrition.pendingReview') : t('nutrition.approved')}
              </p>
            </div>
          ) : (
            <EmptyState
              icon={<Apple className="size-7" />}
              title={t('nutrition.empty')}
              description={t('nutrition.emptyDesc')}
              action={
                <Button size="sm" onClick={generate} disabled={generating}>
                  <Sparkles className="size-4" /> {t('nutrition.generate')}
                </Button>
              }
            />
          )}
        </Card>

        <div className="space-y-5">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">{t('nutrition.todayLog')}</p>
              <Badge tone="muted">{formatNumber(Math.round(totals.kcal), fa)} {kcalUnit}</Badge>
            </div>
            {todayLogs.length === 0 ? (
              <p className="py-3 text-center text-xs text-white/40">{t('nutrition.noLogs')}</p>
            ) : (
              <div className="space-y-2">
                {todayLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-2">
                    <div>
                      <p className="text-xs">{fa ? log.nameFa : log.nameEn}</p>
                      <p className="text-[10px] text-white/35">
                        {mealLabel(log.mealType)} · {formatNumber(log.grams, fa)} {gramUnit} · {formatNumber(log.kcal, fa)} {kcalUnit}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        deleteFoodLog(log.id);
                        toast(t('nutrition.deleted'), 'info');
                      }}
                      className="text-white/30 hover:text-coral"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <Button size="sm" variant="outline" className="w-full" onClick={() => openLog()}>
              <Plus className="size-4" /> {t('nutrition.addFood')}
            </Button>
          </Card>

          <Card className="space-y-3">
            <p className="text-sm font-bold">{t('nutrition.weeklyAdherence')}</p>
            <div className="flex h-28 items-end justify-between gap-2">
              {week.map((day) => (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
                  <div className="relative flex h-20 w-full items-end overflow-hidden rounded-lg bg-white/5">
                    <div
                      className={cn('w-full rounded-lg', day.pct > 105 ? 'bg-coral/70' : day.pct >= 60 ? 'bg-lime/70' : 'bg-white/20')}
                      style={{ height: `${Math.max(4, day.pct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-white/35">{day.label}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-white/35">
              {fa
                ? 'ستون‌ها نسبت کالری ثبت‌شده به هدف روزانه‌اند؛ نه قضاوت، فقط نمای روند.'
                : 'Bars show logged calories vs daily target — a trend view, not a judgment.'}
            </p>
          </Card>
        </div>
      </div>

      <Modal open={logOpen} onClose={() => setLogOpen(false)} title={t('nutrition.addFood')}>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-white/55">{t('nutrition.mealType')}</label>
            <div className="grid grid-cols-4 gap-1.5">
              {mealTypes.map((type) => (
                <button
                  key={type}
                  onClick={() => setPresetMeal(type)}
                  className={cn(
                    'rounded-lg px-2 py-1.5 text-[11px]',
                    presetMeal === type ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55'
                  )}
                >
                  {mealLabel(type)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-white/55">{t('nutrition.searchFood')}</label>
            <input
              className="input mb-2"
              placeholder={t('nutrition.searchFood')}
              value={foodQuery}
              onChange={(e) => setFoodQuery(e.target.value)}
            />
            <div className="max-h-44 space-y-1 overflow-y-auto">
              {foodMatches.map((food) => (
                <button
                  key={food.id}
                  onClick={() => setSelectedFoodId(food.id)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition',
                    selectedFoodId === food.id ? 'bg-lime/15 text-lime' : 'text-white/60 hover:bg-white/5'
                  )}
                >
                  <span>{fa ? food.nameFa : food.nameEn}</span>
                  <span className="text-[10px] text-white/35">{formatNumber(food.kcal, fa)} {kcalUnit} / {formatNumber(100, fa)} {gramUnit}</span>
                </button>
              ))}
              {foodMatches.length === 0 && (
                <p className="py-3 text-center text-[11px] text-white/35">{t('exercises.noResults')}</p>
              )}
            </div>
          </div>
          <div className="flex items-end gap-3">
            <label className="flex-1 text-xs text-white/55">
              {t('nutrition.amount')} ({t('nutrition.gram')})
              <input
                className="input mt-1"
                inputMode="numeric"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
              />
            </label>
            <Button className="flex-1" onClick={submitLog}>
              <Plus className="size-4" /> {t('nutrition.log')}
            </Button>
          </div>
          <p className="text-[11px] text-white/35">
            {fa ? 'مقادیر درشت‌مغذی از پایگاه داده باشگاه محاسبه می‌شود.' : 'Macros are calculated from the club food database.'}
          </p>
        </div>
      </Modal>
    </div>
  );
}
