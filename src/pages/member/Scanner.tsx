import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Camera,
  Check,
  ImagePlus,
  Info,
  Loader2,
  Plus,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { analyzeFoodText } from '@/ai/engines/nutrition';
import { dayKey, uid } from '@/lib/utils';
import { formatNumber } from '@/lib/format';
import type { FoodAnalysisItem } from '@/types';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

const confidenceTone = (value: number): 'teal' | 'lime' | 'coral' =>
  value >= 0.75 ? 'teal' : value >= 0.45 ? 'lime' : 'coral';

export default function Scanner() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const saveFoodAnalysis = useDatabase((s) => s.saveFoodAnalysis);
  const logFood = useDatabase((s) => s.logFood);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageName, setImageName] = useState('');
  const [text, setText] = useState('');
  const [items, setItems] = useState<FoodAnalysisItem[]>([]);
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('lunch');
  const [search, setSearch] = useState('');
  const [customOpen, setCustomOpen] = useState(false);
  const [custom, setCustom] = useState({ name: '', grams: '100', kcal: '', protein: '', carbs: '', fat: '' });
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!me) return null;

  const totals = items.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.kcal,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const pickFile = (file?: File) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      toast(fa ? 'فقط تصویر JPG یا PNG' : 'JPG or PNG only', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast(fa ? 'حجم تصویر بیشتر از ۵ مگابایت است' : 'Image exceeds 5 MB', 'error');
      return;
    }
    setImageName(file.name);
    setPreview(URL.createObjectURL(file));
    setSaved(false);
  };

  const addFood = (foodId: string) => {
    const food = db.foods.find((f) => f.id === foodId);
    if (!food) return;
    setItems((prev) => {
      const existing = prev.find((item) => item.matchedFoodId === foodId);
      if (existing) {
        return prev.map((item) =>
          item.matchedFoodId === foodId ? recompute(item, item.grams + 100) : item
        );
      }
      return [
        ...prev,
        recompute(
          {
            nameFa: food.nameFa,
            nameEn: food.nameEn,
            grams: 100,
            kcal: 0,
            protein: 0,
            carbs: 0,
            fat: 0,
            confidence: 0.62,
            matchedFoodId: food.id
          },
          100
        )
      ];
    });
    setSaved(false);
  };

  function recompute(item: FoodAnalysisItem, grams: number): FoodAnalysisItem {
    const food = db.foods.find((f) => f.id === item.matchedFoodId);
    const safeGrams = Math.max(1, Math.round(grams));
    if (!food) return { ...item, grams: safeGrams };
    const factor = safeGrams / 100;
    return {
      ...item,
      grams: safeGrams,
      kcal: Math.round(food.kcal * factor),
      protein: +(food.protein * factor).toFixed(1),
      carbs: +(food.carbs * factor).toFixed(1),
      fat: +(food.fat * factor).toFixed(1)
    };
  }

  const updateGrams = (index: number, grams: number) => {
    setItems((prev) => prev.map((item, i) => (i === index ? recompute(item, grams) : item)));
    setSaved(false);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
    setSaved(false);
  };

  const parseText = () => {
    if (!text.trim()) {
      toast(fa ? 'توضیح غذا را بنویسید' : 'Describe the food first', 'error');
      return;
    }
    const found = analyzeFoodText(text);
    if (found.length === 0) {
      toast(fa ? 'غذایی در متن شناسایی نشد؛ دستی اضافه کنید' : 'No food detected; add manually', 'info');
      return;
    }
    setItems((prev) => {
      const merged = [...prev];
      found.forEach((item) => {
        const idx = merged.findIndex((m) => m.matchedFoodId === item.matchedFoodId);
        if (idx >= 0) merged[idx] = { ...item };
        else merged.push({ ...item });
      });
      return merged;
    });
    toast(
      fa ? `${found.length} قلم از توضیحات استخراج شد؛ مقادیر را بررسی کنید` : `${found.length} items extracted; review amounts`,
      'success'
    );
    setSaved(false);
  };

  const addCustom = () => {
    const grams = Math.max(1, Number(custom.grams) || 100);
    const factor = grams / 100;
    if (!custom.name.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        nameFa: custom.name.trim(),
        nameEn: custom.name.trim(),
        grams,
        kcal: Math.round((Number(custom.kcal) || 0) * factor),
        protein: +((Number(custom.protein) || 0) * factor).toFixed(1),
        carbs: +((Number(custom.carbs) || 0) * factor).toFixed(1),
        fat: +((Number(custom.fat) || 0) * factor).toFixed(1),
        confidence: 1
      }
    ]);
    setCustom({ name: '', grams: '100', kcal: '', protein: '', carbs: '', fat: '' });
    setCustomOpen(false);
    setSaved(false);
  };

  const save = () => {
    if (items.length === 0) {
      toast(t('scanner.emptyItems'), 'error');
      return;
    }
    const analysisId = uid('fa');
    saveFoodAnalysis({
      id: analysisId,
      userId: me.id,
      imageName: imageName || undefined,
      items,
      status: 'logged',
      createdAt: new Date().toISOString(),
      provider: 'local',
      note: text.trim() || undefined
    });
    const now = new Date().toISOString();
    items.forEach((item) => {
      logFood({
        id: uid('fl'),
        userId: me.id,
        date: dayKey(new Date()),
        mealType,
        nameFa: item.nameFa,
        nameEn: item.nameEn,
        grams: item.grams,
        kcal: item.kcal,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        source: 'scanner',
        createdAt: now
      });
    });
    setSaved(true);
    toast(t('scanner.foodLogged'), 'success');
  };

  const reset = () => {
    setPreview(null);
    setImageName('');
    setText('');
    setItems([]);
    setSaved(false);
  };

  const searchResults = search.trim()
    ? db.foods
        .filter((f) => {
          const q = search.trim().toLowerCase();
          return f.nameFa.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q);
        })
        .slice(0, 8)
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('scanner.title')}
        subtitle={t('scanner.subtitle')}
        action={<Badge tone="muted">{t('scanner.providerLocal')}</Badge>}
      />

      <Card className="flex items-start gap-3 border-warn/25 bg-warn/5">
        <Info className="mt-0.5 size-4 shrink-0 text-warn" />
        <p className="text-[12px] leading-6 text-white/65">{t('scanner.localNotice')}</p>
      </Card>

      {saved ? (
        <Card className="space-y-4 py-10 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-lime/15 text-lime">
            <Check className="size-7" />
          </div>
          <div>
            <p className="text-lg font-extrabold">{t('scanner.foodLogged')}</p>
            <p className="mt-1 text-xs text-white/45">
              {formatNumber(items.length, fa)} {t('scanner.item')} · {formatNumber(Math.round(totals.kcal), fa)} {t('nutrition.kcal')}
            </p>
          </div>
          <div className="mx-auto flex max-w-sm gap-2">
            <Button className="flex-1" onClick={reset}>
              <ScanLine className="size-4" /> {t('scanner.scanAnother')}
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => window.location.assign('/app/nutrition')}>
              {t('nutrition.title')}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
          <div className="space-y-4">
            <Card className="space-y-3">
              <p className="text-sm font-bold">{t('scanner.upload')}</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
              {preview ? (
                <div className="relative overflow-hidden rounded-xl border border-white/10">
                  <img src={preview} alt={t('scanner.preview')} className="h-48 w-full object-cover" />
                  <button
                    onClick={() => {
                      setPreview(null);
                      setImageName('');
                    }}
                    className="absolute left-2 top-2 rounded-lg bg-scrim/80 p-1.5 text-on-scrim/70 hover:text-coral"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] text-white/40 transition hover:border-lime/40 hover:text-lime"
                >
                  <ImagePlus className="size-7" />
                  <span className="text-xs">{t('scanner.uploadHint')}</span>
                  <span className="text-[10px]">{t('scanner.takePhoto')}</span>
                </button>
              )}
              <div className="rounded-xl bg-white/[0.03] p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-white/55">
                  <Sparkles className="size-3.5 text-lime" /> {t('scanner.howItWorks')}
                </p>
                <ol className="mt-2 space-y-1 text-[11px] leading-5 text-white/40">
                  <li>۱. {t('scanner.step1')}</li>
                  <li>۲. {t('scanner.step2')}</li>
                  <li>۳. {t('scanner.step3')}</li>
                </ol>
              </div>
            </Card>

            <Card className="space-y-3">
              <p className="text-sm font-bold">{t('scanner.manualMode')}</p>
              <textarea
                className="input min-h-20 resize-y text-xs leading-6"
                placeholder={fa ? 'مثال: ۱۵۰ گرم مرغ و ۱۰۰ گرم برنج' : 'e.g. 150g chicken and 100g rice'}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <Button variant="teal" size="sm" className="w-full" onClick={parseText}>
                <Sparkles className="size-4" /> {t('scanner.chooseManual')}
              </Button>
              <div className="relative">
                <input
                  className="input text-xs"
                  placeholder={t('scanner.searchFood')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {searchResults.length > 0 && (
                  <div className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-white/10 bg-ink-900 p-1 shadow-card">
                    {searchResults.map((food) => (
                      <button
                        key={food.id}
                        onClick={() => {
                          addFood(food.id);
                          setSearch('');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-right text-[11px] text-white/60 hover:bg-white/5"
                      >
                        <span>{fa ? food.nameFa : food.nameEn}</span>
                        <span className="text-white/30">{formatNumber(food.kcal, fa)} {t('nutrition.kcal')} / {formatNumber(100, fa)} {fa ? 'گرم' : 'g'}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={() => setCustomOpen((v) => !v)}>
                <Plus className="size-4" /> {t('scanner.addItem')}
              </Button>
              {customOpen && (
                <div className="space-y-2 rounded-xl border border-white/10 p-2.5">
                  <input
                    className="input py-1.5 text-xs"
                    placeholder={fa ? 'نام غذا' : 'Food name'}
                    value={custom.name}
                    onChange={(e) => setCustom((c) => ({ ...c, name: e.target.value }))}
                  />
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        ['grams', fa ? 'گرم' : 'g'],
                        ['kcal', t('nutrition.kcal')],
                        ['protein', fa ? 'پروتئین' : 'P'],
                        ['carbs', fa ? 'کارب' : 'C'],
                        ['fat', fa ? 'چربی' : 'F']
                      ] as const
                    ).map(([key, label]) => (
                      <input
                        key={key}
                        className="input px-1 py-1 text-center text-[11px]"
                        placeholder={label}
                        inputMode="numeric"
                        value={custom[key]}
                        onChange={(e) => setCustom((c) => ({ ...c, [key]: e.target.value }))}
                      />
                    ))}
                  </div>
                  <Button size="sm" className="w-full" onClick={addCustom}>
                    <Check className="size-4" /> {t('scanner.addItem')}
                  </Button>
                  <p className="text-center text-[10px] text-white/30">
                    {fa ? 'مقادیر را برای ۱۰۰ گرم وارد کنید' : 'Enter values per 100 g'}
                  </p>
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">{t('scanner.detectedItems')}</p>
                <Badge tone="lime">
                  {formatNumber(Math.round(totals.kcal), fa)} {t('scanner.totalKcal')}
                </Badge>
              </div>
              {items.length === 0 ? (
                <EmptyState
                  icon={<Camera className="size-7" />}
                  title={t('scanner.emptyItems')}
                  description={t('scanner.estimateNotice')}
                />
              ) : (
                <div className="space-y-2">
                  {items.map((item, index) => (
                    <div key={`${item.nameFa}-${index}`} className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">{fa ? item.nameFa : item.nameEn}</p>
                          <p className="mt-0.5 text-[10px] text-white/35">
                            {formatNumber(item.kcal, fa)} {t('nutrition.kcal')} · {fa ? 'پروتئین' : 'P'} {formatNumber(item.protein, fa)} · {fa ? 'کارب' : 'C'} {formatNumber(item.carbs, fa)} · {fa ? 'چربی' : 'F'} {formatNumber(item.fat, fa)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge tone={confidenceTone(item.confidence)}>{formatNumber(Math.round(item.confidence * 100), fa)}{fa ? '٪' : '%'}</Badge>
                          <button onClick={() => removeItem(index)} className="text-white/30 hover:text-coral">
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[10px] text-white/35">{t('scanner.grams')}</span>
                        <input
                          className="input w-24 py-1 text-center text-xs"
                          inputMode="numeric"
                          value={item.grams}
                          onChange={(e) => updateGrams(index, Number(e.target.value) || 0)}
                        />
                        {!item.matchedFoodId && (
                          <span className="text-[10px] text-warn/70">{t('scanner.unknownFood')}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {items.length > 0 && (
                <>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/5 p-2.5 text-center">
                    {[
                      ['protein', totals.protein],
                      ['carbs', totals.carbs],
                      ['fat', totals.fat]
                    ].map(([key, value]) => (
                      <div key={key}>
                        <p className="text-sm font-bold text-teal">{formatNumber(Math.round(Number(value)), fa)} {fa ? 'گرم' : 'g'}</p>
                        <p className="text-[10px] text-white/35">{t(`nutrition.${key}Target`)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => setMealType(type)}
                        className={cn(
                          'rounded-lg px-2.5 py-1 text-[11px]',
                          mealType === type ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55'
                        )}
                      >
                        {t(`nutrition.${type}`)}
                      </button>
                    ))}
                  </div>
                  <Button className="w-full" onClick={save}>
                    <Check className="size-4" /> {t('scanner.saveLog')}
                  </Button>
                </>
              )}
            </Card>

            <Card className="flex items-start gap-2 border-coral/20 bg-coral/5">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-coral" />
              <div>
                <p className="text-[11px] font-bold text-coral">{t('scanner.notFood')}</p>
                <p className="mt-1 text-[11px] leading-5 text-white/50">{t('scanner.disclaimer')}</p>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
