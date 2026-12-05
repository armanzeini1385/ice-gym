import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChefHat, ClipboardCopy, Clock, ListChecks, Sparkles, Utensils } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { foodAssistantReply } from '@/ai/engines/assistants';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

interface Recipe {
  id: string;
  titleFa: string;
  titleEn: string;
  keywords: string[];
  items: { foodId: string; grams: number }[];
  stepsFa: string[];
  stepsEn: string[];
  minutes: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

const recipes: Recipe[] = [
  {
    id: 'r-barbari-cheese',
    titleFa: 'صبحانه نان، پنیر و گردو',
    titleEn: 'Barbari, feta & walnut breakfast',
    keywords: ['نان', 'پنیر', 'گردو', 'خیار', 'گوجه', 'bread', 'cheese', 'walnut'],
    items: [
      { foodId: 'food-barbari', grams: 80 },
      { foodId: 'food-cheese', grams: 40 },
      { foodId: 'food-walnut', grams: 15 },
      { foodId: 'food-cucumber', grams: 100 },
      { foodId: 'food-tomato', grams: 100 }
    ],
    stepsFa: ['نان بربری را تازه کنید و پنیر را روی آن پهن کنید.', 'گردو را خرد و همراه خیار و گوجه کنار بشقاب بگذارید.', 'با چای بدون قند یا شیر کم‌چرب سرو کنید.'],
    stepsEn: ['Slice fresh barbari and spread feta on it.', 'Crush walnuts and plate with cucumber and tomato.', 'Serve with unsweetened tea or low-fat milk.'],
    minutes: 7,
    difficulty: 'easy'
  },
  {
    id: 'r-chicken-rice',
    titleFa: 'مرغ گریل با برنج و سالاد',
    titleEn: 'Grilled chicken, rice & salad',
    keywords: ['مرغ', 'برنج', 'کاهو', 'گوجه', 'chicken', 'rice', 'salad'],
    items: [
      { foodId: 'food-chicken', grams: 150 },
      { foodId: 'food-rice', grams: 150 },
      { foodId: 'food-lettuce', grams: 80 },
      { foodId: 'food-tomato', grams: 100 },
      { foodId: 'food-olive-oil', grams: 8 }
    ],
    stepsFa: ['سینه مرغ را با ادویه و کمی روغن زیتون مزه‌دار کنید.', 'روی تابه گریل یا فر با حرارت متوسط بپزید تا مغزپخت شود.', 'برنج پخته را کنار مرغ بگذارید و سالاد کاهو و گوجه را با آبلیمو سرو کنید.'],
    stepsEn: ['Season chicken breast with spices and a little olive oil.', 'Grill or bake over medium heat until cooked through.', 'Plate with cooked rice and a lettuce-tomato salad with lemon.'],
    minutes: 25,
    difficulty: 'medium'
  },
  {
    id: 'r-lentils',
    titleFa: 'عدس‌پلو ساده با ماست',
    titleEn: 'Simple lentil rice with yogurt',
    keywords: ['عدس', 'برنج', 'ماست', 'lentil', 'rice', 'yogurt'],
    items: [
      { foodId: 'food-lentils', grams: 150 },
      { foodId: 'food-rice', grams: 150 },
      { foodId: 'food-yogurt', grams: 100 },
      { foodId: 'food-olive-oil', grams: 8 }
    ],
    stepsFa: ['عدس را از شب قبل خیس کنید و بپزید.', 'برنج را آبکش کنید و با عدس مخلوط کنید.', 'با ماست ساده و کمی روغن زیتون سرو کنید.'],
    stepsEn: ['Soak lentils overnight and boil until tender.', 'Cook rice and fold in the lentils.', 'Serve with plain yogurt and a drizzle of olive oil.'],
    minutes: 35,
    difficulty: 'easy'
  },
  {
    id: 'r-omelet',
    titleFa: 'املت گوجه و پنیر',
    titleEn: 'Tomato & cheese omelet',
    keywords: ['تخم‌مرغ', 'گوجه', 'پنیر', 'نان', 'egg', 'tomato', 'cheese'],
    items: [
      { foodId: 'food-egg', grams: 100 },
      { foodId: 'food-tomato', grams: 120 },
      { foodId: 'food-cheese', grams: 20 },
      { foodId: 'food-sangak', grams: 80 }
    ],
    stepsFa: ['گوجه را نگینی خرد و در تابه نرم کنید.', 'تخم‌مرغ‌ها را اضافه کرده و هم بزنید.', 'پنیر را روی املت بگذارید و با نان سنگک سرو کنید.'],
    stepsEn: ['Dice tomatoes and soften in a pan.', 'Add beaten eggs and stir gently.', 'Top with feta and serve with sangak bread.'],
    minutes: 12,
    difficulty: 'easy'
  },
  {
    id: 'r-koobideh',
    titleFa: 'کباب کوبیده با برنج',
    titleEn: 'Koobideh kebab with rice',
    keywords: ['کباب', 'کوبیده', 'گوشت', 'برنج', 'kebab', 'beef', 'rice'],
    items: [
      { foodId: 'food-koobideh', grams: 100 },
      { foodId: 'food-rice', grams: 150 },
      { foodId: 'food-tomato', grams: 100 }
    ],
    stepsFa: ['سیخ کباب را روی حرارت مستقیم بپزید.', 'برنج را آبکش و کنار کباب بگذارید.', 'گوجه کبابی را کنار بشقاب قرار دهید.'],
    stepsEn: ['Grill the kebab skewer over direct heat.', 'Plate cooked rice next to the kebab.', 'Add grilled tomato on the side.'],
    minutes: 20,
    difficulty: 'medium'
  },
  {
    id: 'r-salmon',
    titleFa: 'سالمون با سیب‌زمینی شیرین',
    titleEn: 'Salmon with sweet potato',
    keywords: ['سالمون', 'ماهی', 'سیب‌زمینی', 'کاهو', 'salmon', 'fish', 'sweet potato'],
    items: [
      { foodId: 'food-salmon', grams: 120 },
      { foodId: 'food-sweet-potato', grams: 150 },
      { foodId: 'food-lettuce', grams: 80 },
      { foodId: 'food-olive-oil', grams: 5 }
    ],
    stepsFa: ['سیب‌زمینی شیرین را خلالی و در فر بپزید.', 'سالمون را با لیمو و ادویه گریل کنید.', 'با سالاد کاهو سرو کنید.'],
    stepsEn: ['Cut sweet potato into wedges and roast.', 'Grill salmon with lemon and spices.', 'Serve with a lettuce salad.'],
    minutes: 28,
    difficulty: 'medium'
  },
  {
    id: 'r-smoothie',
    titleFa: 'اسموتی موز و ماست یونانی',
    titleEn: 'Banana Greek yogurt smoothie',
    keywords: ['موز', 'ماست', 'شیر', 'عسل', 'banana', 'yogurt', 'milk', 'honey'],
    items: [
      { foodId: 'food-banana', grams: 120 },
      { foodId: 'food-greek-yogurt', grams: 150 },
      { foodId: 'food-milk', grams: 200 },
      { foodId: 'food-honey', grams: 10 }
    ],
    stepsFa: ['همه مواد را در مخلوط‌کن بریزید.', 'تا یکدست شدن کامل مخلوط کنید.', 'بلافاصله سرو کنید؛ می‌توانید یخ هم اضافه کنید.'],
    stepsEn: ['Add all ingredients to a blender.', 'Blend until smooth.', 'Serve immediately; add ice if desired.'],
    minutes: 5,
    difficulty: 'easy'
  },
  {
    id: 'r-tuna',
    titleFa: 'ساندویچ تن ماهی',
    titleEn: 'Tuna sandwich',
    keywords: ['تن', 'ماهی', 'نان', 'خیار', 'گوجه', 'tuna', 'bread', 'cucumber'],
    items: [
      { foodId: 'food-tuna', grams: 100 },
      { foodId: 'food-barbari', grams: 80 },
      { foodId: 'food-cucumber', grams: 80 },
      { foodId: 'food-tomato', grams: 80 },
      { foodId: 'food-yogurt', grams: 40 }
    ],
    stepsFa: ['تن ماهی را با ماست ساده مخلوط کنید.', 'خیار و گوجه را خرد کنید.', 'مواد را داخل نان بربری بگذارید و سرو کنید.'],
    stepsEn: ['Mix tuna with plain yogurt.', 'Slice cucumber and tomato.', 'Fill the barbari bread and serve.'],
    minutes: 8,
    difficulty: 'easy'
  }
];

export default function FoodAssistant() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const me = db.users.find((u) => u.id === db.currentUserId);
  const profile = db.athleteProfiles.find((p) => p.userId === me?.id);

  const [ingredients, setIngredients] = useState('');
  const [items, setItems] = useState<string[]>([]);
  const [shopping, setShopping] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [analyzeText, setAnalyzeText] = useState('');
  const [analysis, setAnalysis] = useState<{ text: string; items: { nameFa: string; nameEn: string; kcal: number; protein: number; carbs: number; fat: number }[] } | null>(null);

  const words = useMemo(
    () =>
      ingredients
        .split(/[,،\n]/)
        .map((w) => w.trim())
        .filter(Boolean),
    [ingredients]
  );

  const suggestions = useMemo(() => {
    const pool = items.length ? items : words;
    if (!pool.length) return [];
    const normalized = pool.map((w) => w.toLowerCase());
    return recipes
      .map((recipe) => {
        const matched = recipe.keywords.filter((kw) =>
          normalized.some((w) => w.includes(kw.toLowerCase()) || kw.toLowerCase().includes(w))
        );
        const foodIds = recipe.items.map((i) => i.foodId);
        const matchedFoods = foodIds.filter((id) => {
          const food = db.foods.find((f) => f.id === id);
          return food && normalized.some((w) => food.nameFa.includes(w) || food.nameEn.toLowerCase().includes(w));
        });
        return { recipe, score: matched.length + matchedFoods.length * 1.5 };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.recipe);
  }, [items, words, db.foods]);

  const addIngredient = () => {
    if (!words.length) {
      toast(t('foodAssistant.noIngredients'), 'error');
      return;
    }
    setItems(words);
    setSelectedId(null);
  };

  const selected = suggestions.find((r) => r.id === selectedId) ?? suggestions[0];

  const nutritionOf = (recipe: Recipe) => {
    const totals = recipe.items.reduce(
      (acc, item) => {
        const food = db.foods.find((f) => f.id === item.foodId);
        if (!food) return acc;
        const factor = item.grams / 100;
        return {
          kcal: acc.kcal + food.kcal * factor,
          protein: acc.protein + food.protein * factor,
          carbs: acc.carbs + food.carbs * factor,
          fat: acc.fat + food.fat * factor
        };
      },
      { kcal: 0, protein: 0, carbs: 0, fat: 0 }
    );
    return {
      kcal: Math.round(totals.kcal),
      protein: Math.round(totals.protein),
      carbs: Math.round(totals.carbs),
      fat: Math.round(totals.fat)
    };
  };

  const missingFor = (recipe: Recipe) => {
    const pool = (items.length ? items : words).map((w) => w.toLowerCase());
    return recipe.items.filter((item) => {
      const food = db.foods.find((f) => f.id === item.foodId);
      if (!food) return false;
      return !pool.some((w) => food.nameFa.includes(w) || food.nameEn.toLowerCase().includes(w));
    });
  };

  const addToShopping = (recipe: Recipe) => {
    const names = missingFor(recipe).map((item) => {
      const food = db.foods.find((f) => f.id === item.foodId);
      return food ? `${fa ? food.nameFa : food.nameEn} (${item.grams}g)` : '';
    });
    setShopping((prev) => Array.from(new Set([...prev, ...names.filter(Boolean)])));
    toast(t('foodAssistant.addedToList'), 'success');
  };

  const copyShopping = async () => {
    try {
      await navigator.clipboard.writeText(shopping.join('\n'));
      toast(t('foodAssistant.listCopied'), 'success');
    } catch {
      toast(fa ? 'کپی ممکن نشد' : 'Copy failed', 'error');
    }
  };

  const runAnalysis = () => {
    if (!analyzeText.trim()) return;
    const result = foodAssistantReply(analyzeText, profile, fa ? 'fa' : 'en');
    setAnalysis({ text: result.text, items: result.items });
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t('foodAssistant.title')} subtitle={t('foodAssistant.subtitle')} />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card className="space-y-3">
            <label className="text-sm font-bold">{t('foodAssistant.ingredientsLabel')}</label>
            <textarea
              className="input min-h-20 resize-y text-sm leading-7"
              placeholder={t('foodAssistant.ingredientsPlaceholder')}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={addIngredient}>
                <Sparkles className="size-4" /> {t('foodAssistant.suggest')}
              </Button>
              {words.map((word) => (
                <span key={word} className="chip">{word}</span>
              ))}
            </div>
          </Card>

          {suggestions.length === 0 ? (
            <EmptyState
              icon={<ChefHat className="size-7" />}
              title={t('foodAssistant.empty')}
              description={t('foodAssistant.shoppingHint')}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {suggestions.map((recipe) => {
                const macros = nutritionOf(recipe);
                const active = selected?.id === recipe.id;
                return (
                  <Card
                    key={recipe.id}
                    className={cn('card-hover cursor-pointer space-y-3', active && 'border-lime/40')}
                  >
                    <button className="w-full text-right" onClick={() => setSelectedId(recipe.id)}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold">{fa ? recipe.titleFa : recipe.titleEn}</p>
                        <Badge tone="lime">{formatNumber(macros.kcal, fa)} {t('nutrition.kcal')}</Badge>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-white/45">
                        <span className="flex items-center gap-1"><Clock className="size-3.5" /> {formatNumber(recipe.minutes, fa)}′</span>
                        <span>{t(`foodAssistant.${recipe.difficulty}`)}</span>
                        <span className="text-teal">{t('foodAssistant.matchGoal')}</span>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
                        {[
                          [t('nutrition.proteinTarget'), macros.protein],
                          [t('nutrition.carbsTarget'), macros.carbs],
                          [t('nutrition.fatTarget'), macros.fat]
                        ].map(([k, v]) => (
                          <div key={k} className="rounded-lg bg-white/5 py-1">
                            <p className="text-xs font-bold">{formatNumber(v as number, fa)} {fa ? 'گرم' : 'g'}</p>
                            <p className="text-[9px] text-white/35">{k}</p>
                          </div>
                        ))}
                      </div>
                    </button>
                    <Button size="sm" variant="outline" className="w-full" onClick={() => addToShopping(recipe)}>
                      <ListChecks className="size-4" /> {t('foodAssistant.addToList')}
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}

          {selected && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold">{fa ? selected.titleFa : selected.titleEn}</p>
                <Badge tone="teal">{t('foodAssistant.recipe')}</Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-bold text-lime">{t('foodAssistant.steps')}</p>
                  <ol className="space-y-2">
                    {(fa ? selected.stepsFa : selected.stepsEn).map((step, i) => (
                      <li key={i} className="flex gap-2 text-[12px] leading-6 text-white/65">
                        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-lime/10 text-[10px] text-lime">{toPersianDigits(String(i + 1), fa)}</span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="mb-2 text-xs font-bold text-teal">{t('foodAssistant.nutritionPerServing')}</p>
                  <div className="space-y-1.5">
                    {selected.items.map((item) => {
                      const food = db.foods.find((f) => f.id === item.foodId);
                      if (!food) return null;
                      return (
                        <div key={item.foodId} className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1.5 text-[11px]">
                          <span className="text-white/60">{fa ? food.nameFa : food.nameEn}</span>
                          <span className="text-white/35">{formatNumber(item.grams, fa)} {fa ? 'گرم' : 'g'}</span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[10px] text-white/35">
                    {t('foodAssistant.kcalEstimate')}: {formatNumber(nutritionOf(selected).kcal, fa)} {t('nutrition.kcal')}
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <ClipboardCopy className="size-4 text-lime" /> {t('foodAssistant.shoppingList')}
              </p>
              <Badge tone="muted">{formatNumber(shopping.length, fa)}</Badge>
            </div>
            {shopping.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-white/35">{t('foodAssistant.shoppingHint')}</p>
            ) : (
              <ul className="space-y-1.5">
                {shopping.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-[11px] text-white/60">
                    <Check className="size-3.5 text-teal" /> {item}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={copyShopping} disabled={!shopping.length}>
                <ClipboardCopy className="size-4" /> {t('foodAssistant.copyList')}
              </Button>
              {shopping.length > 0 && (
                <Button size="sm" variant="ghost" onClick={() => setShopping([])}>
                  {t('nutrition.deleteLog')}
                </Button>
              )}
            </div>
          </Card>

          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Utensils className="size-4 text-teal" /> {t('foodAssistant.generateMeal')}
            </p>
            <textarea
              className="input min-h-16 resize-y text-xs leading-6"
              placeholder={fa ? 'مثلاً: ۱۵۰ گرم مرغ و ۱۰۰ گرم برنج خوردم' : 'e.g. I had 150g chicken and 100g rice'}
              value={analyzeText}
              onChange={(e) => setAnalyzeText(e.target.value)}
            />
            <Button size="sm" className="w-full" onClick={runAnalysis}>
              <Sparkles className="size-4" /> {t('foodAssistant.suggest')}
            </Button>
            {analysis && (
              <div className="space-y-2 rounded-xl bg-white/5 p-3">
                <p className="whitespace-pre-line text-[11px] leading-6 text-white/60">{analysis.text}</p>
                {analysis.items.length > 0 && (
                  <div className="grid grid-cols-4 gap-1 text-center">
                    {[
                      [t('nutrition.kcal'), analysis.items.reduce((a, i) => a + i.kcal, 0)],
                      [t('nutrition.proteinTarget'), analysis.items.reduce((a, i) => a + i.protein, 0)],
                      [t('nutrition.carbsTarget'), analysis.items.reduce((a, i) => a + i.carbs, 0)],
                      [t('nutrition.fatTarget'), analysis.items.reduce((a, i) => a + i.fat, 0)]
                    ].map(([k, v]) => (
                      <div key={String(k)} className="rounded-md bg-white/5 py-1">
                        <p className="text-[11px] font-bold text-lime">{formatNumber(Math.round(Number(v)), fa)}</p>
                        <p className="text-[9px] text-white/30">{k}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            <p className="text-[10px] leading-4 text-white/30">
              {fa
                ? 'برآوردها تقریبی‌اند و جای برچسب تغذیه‌ای را نمی‌گیرند.'
                : 'Estimates are approximate and do not replace nutrition labels.'}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
