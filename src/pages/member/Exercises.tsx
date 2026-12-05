import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Dumbbell, Filter, Plus, Search, ShieldCheck, TriangleAlert, X } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { currentUser } from '@/lib/selectors';
import type { Exercise, ExerciseCategory } from '@/types';
import { Badge, Button, Card, EmptyState, Modal, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';
import { formatNumber, toPersianDigits } from '@/lib/format';

const categories: ExerciseCategory[] = [
  'chest',
  'back',
  'shoulders',
  'arms',
  'legs',
  'abs',
  'cardio',
  'full_body'
];
const levels = ['beginner', 'intermediate', 'advanced'] as const;

const equipmentLabelsFa: Record<string, string> = {
  barbell: 'هالتر',
  bench: 'نیمکت',
  bodyweight: 'وزن بدن',
  cable: 'سیم‌کش',
  cardio: 'دستگاه هوازی',
  dumbbell: 'دمبل',
  functional: 'فانکشنال',
  kettlebell: 'کتل‌بل',
  machine: 'دستگاه',
  'medicine ball': 'توپ پزشکی',
  'squat rack': 'قفسه اسکوات'
};

export default function Exercises() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const addExerciseToDraftPlan = useDatabase((s) => s.addExerciseToDraftPlan);
  const toast = useUi((s) => s.toast);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ExerciseCategory>('all');
  const [level, setLevel] = useState<'all' | (typeof levels)[number]>('all');
  const [equipment, setEquipment] = useState('all');
  const [selected, setSelected] = useState<Exercise | null>(null);

  const equipmentOptions = useMemo(
    () => Array.from(new Set(db.exercises.flatMap((e) => e.equipment))).sort(),
    [db.exercises]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.exercises.filter((e) => {
      if (category !== 'all' && e.category !== category) return false;
      if (level !== 'all' && e.level !== level) return false;
      if (equipment !== 'all' && !e.equipment.includes(equipment)) return false;
      if (!q) return true;
      return (
        e.nameFa.toLowerCase().includes(q) ||
        e.nameEn.toLowerCase().includes(q) ||
        e.primaryMusclesFa.some((m) => m.toLowerCase().includes(q)) ||
        e.primaryMusclesEn.some((m) => m.toLowerCase().includes(q)) ||
        e.equipment.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [db.exercises, query, category, level, equipment]);

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setLevel('all');
    setEquipment('all');
  };

  const addToPlan = (exercise: Exercise) => {
    if (!me) return;
    addExerciseToDraftPlan(me.id, exercise.id);
    toast(t('exercises.added'), 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('exercises.title')}
        subtitle={t('exercises.subtitle')}
        action={
          <Badge tone="lime">
            {formatNumber(filtered.length, fa)} {t('exercises.count')}
          </Badge>
        }
      />

      <Card className="space-y-3">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
          <input
            className="input pr-10"
            placeholder={t('exercises.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 text-[11px] text-white/40">
            <Filter className="size-3.5" /> {t('exercises.categories')}
          </span>
          {(['all', ...categories] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[11px] transition',
                category === c ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55 hover:bg-white/10'
              )}
            >
              {c === 'all' ? t('exercises.allCategories') : t(`exercises.${c}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...levels] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[11px] transition',
                level === l ? 'bg-teal/20 text-teal' : 'bg-white/5 text-white/55 hover:bg-white/10'
              )}
            >
              {l === 'all' ? t('exercises.allLevels') : t(`exercises.${l}`)}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-white/10" />
          <select
            className="select max-w-[180px] py-1 text-[11px]"
            value={equipment}
            onChange={(e) => setEquipment(e.target.value)}
          >
            <option value="all">{t('exercises.allEquipment')}</option>
            {equipmentOptions.map((item) => (
              <option key={item} value={item}>
                {fa ? (equipmentLabelsFa[item] ?? item) : item}
              </option>
            ))}
          </select>
          <button onClick={resetFilters} className="text-[11px] text-white/40 hover:text-lime">
            {t('exercises.clearFilters')}
          </button>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="size-7" />}
          title={t('exercises.noResults')}
          action={
            <Button variant="outline" size="sm" onClick={resetFilters}>
              {t('exercises.clearFilters')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((exercise) => (
            <Card key={exercise.id} className="card-hover flex flex-col gap-3">
              <button className="text-right" onClick={() => setSelected(exercise)}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{fa ? exercise.nameFa : exercise.nameEn}</p>
                    <p className="mt-0.5 text-[11px] text-white/40">
                      {fa ? exercise.nameEn : exercise.nameFa}
                    </p>
                  </div>
                  <Badge tone={exercise.level === 'beginner' ? 'teal' : exercise.level === 'intermediate' ? 'lime' : 'coral'}>
                    {t(`exercises.${exercise.level}`)}
                  </Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  <span className="chip">{t(`exercises.${exercise.category}`)}</span>
                  {(fa ? exercise.primaryMusclesFa : exercise.primaryMusclesEn).slice(0, 2).map((m) => (
                    <span key={m} className="chip">{m}</span>
                  ))}
                </div>
                <p className="mt-3 line-clamp-2 text-[11px] leading-5 text-white/45">
                  {fa ? exercise.instructionsFa[0] : exercise.instructionsEn[0]}
                </p>
              </button>
              <div className="mt-auto flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setSelected(exercise)}>
                  {t('exercises.view')}
                </Button>
                <Button variant="teal" size="sm" onClick={() => addToPlan(exercise)} title={t('exercises.addToPlan')}>
                  <Plus className="size-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={t('exercises.detail')}
        wide
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold">{fa ? selected.nameFa : selected.nameEn}</h2>
                <p className="mt-1 text-xs text-white/40">
                  {fa ? selected.nameEn : selected.nameFa} · {t(`exercises.${selected.category}`)} ·{' '}
                  {t(`exercises.${selected.level}`)}
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="teal" onClick={() => addToPlan(selected)}>
                  <Plus className="size-4" /> {t('exercises.addToPlan')}
                </Button>
                {selected.equipmentSlug && (
                  <Link to={`/q/${selected.equipmentSlug}`} target="_blank">
                    <Button size="sm" variant="outline">
                      <ShieldCheck className="size-4" /> {t('exercises.openGuide')}
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-bold text-lime">{t('exercises.targetMuscles')}</p>
                <div className="flex flex-wrap gap-1">
                  {(fa ? selected.primaryMusclesFa : selected.primaryMusclesEn).map((m) => (
                    <span key={m} className="chip">{m}</span>
                  ))}
                </div>
                <p className="pt-1 text-xs font-bold text-white/60">{t('exercises.secondary')}</p>
                <div className="flex flex-wrap gap-1">
                  {(fa ? selected.secondaryMusclesFa : selected.secondaryMusclesEn).map((m) => (
                    <span key={m} className="chip">{m}</span>
                  ))}
                </div>
                <p className="pt-2 text-xs font-bold text-white/60">{t('exercises.equipmentLabel')}</p>
                <div className="flex flex-wrap gap-1">
                  {selected.equipment.map((m) => (
                    <span key={m} className="chip">{fa ? (equipmentLabelsFa[m] ?? m) : m}</span>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold text-lime">{t('exercises.steps')}</p>
                <ol className="space-y-1.5 text-[12px] leading-6 text-white/65">
                  {(fa ? selected.instructionsFa : selected.instructionsEn).map((step, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="grid size-5 shrink-0 place-items-center rounded-md bg-lime/10 text-[10px] text-lime">
                        {toPersianDigits(String(i + 1), fa)}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-coral/20 bg-coral/5 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-coral">
                  <TriangleAlert className="size-3.5" /> {t('exercises.mistakes')}
                </p>
                <ul className="mt-2 space-y-1 text-[11px] leading-5 text-white/60">
                  {(fa ? selected.mistakesFa : selected.mistakesEn).map((mistake) => (
                    <li key={mistake}>• {mistake}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <p className="text-xs font-bold text-teal">{t('exercises.alternatives')}</p>
                <p className="mt-1 text-[11px] leading-5 text-white/40">{t('exercises.alternativesHint')}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.alternatives.map((id) => {
                    const alt = db.exercises.find((e) => e.id === id);
                    if (!alt) return null;
                    return (
                      <button
                        key={id}
                        onClick={() => setSelected(alt)}
                        className="rounded-lg bg-teal/10 px-2 py-1 text-[11px] text-teal hover:bg-teal/20"
                      >
                        {fa ? alt.nameFa : alt.nameEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
