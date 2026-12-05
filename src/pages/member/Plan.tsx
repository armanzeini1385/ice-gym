import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  Clock,
  Dumbbell,
  History,
  Info,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserRound
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select
} from '@/components/ui';
import { useDatabase } from '@/stores/database';
import { activePlanFor, currentUser, userById } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { runAgent } from '@/ai/runner';
import { formatDate, formatNumber, toPersianDigits, weekIndex } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PlanStatus, WorkoutPlan } from '@/types';
import { seedAgents } from '@/data/agents';

const planActionLabel = (action: string, lang: 'fa' | 'en') => {
  const map: Record<string, [string, string]> = {
    activated: ['فعال شد', 'Activated'],
    approved_by_coach: ['تأیید مربی', 'Approved by coach'],
    created_by_ai: ['ساخته‌شده با هوش مصنوعی', 'Created by AI'],
    edited: ['ویرایش شد', 'Edited'],
    sent_to_coach: ['ارسال به مربی', 'Sent to coach'],
    rejected: ['رد شد', 'Rejected']
  };
  return map[action]?.[lang === 'fa' ? 0 : 1] ?? action.replaceAll('_', ' ');
};

const statusTone: Record<PlanStatus, 'lime' | 'amber' | 'teal' | 'neutral'> = {
  draft: 'neutral',
  pending_review: 'amber',
  approved: 'teal',
  active: 'lime',
  archived: 'neutral'
};

export default function PlanPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const updatePlan = useDatabase((s) => s.updatePlan);
  const removeExercise = useDatabase((s) => s.removeExerciseFromPlan);
  const addExercise = useDatabase((s) => s.addExerciseToPlan);
  const sendForReview = useDatabase((s) => s.sendPlanForReview);

  const plans = useMemo(
    () => db.plans.filter((p) => p.userId === me?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.plans, me?.id]
  );
  const initialPlan = activePlanFor(db, me?.id ?? '');
  const [selectedId, setSelectedId] = useState<string | undefined>(initialPlan?.id ?? plans[0]?.id);
  const plan = plans.find((p) => p.id === selectedId) ?? plans[0];
  const [generating, setGenerating] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addDayId, setAddDayId] = useState(plan?.days[0]?.id ?? '');
  const [search, setSearch] = useState('');

  if (!me) return null;
  const coach = userById(db, me.coachId);

  const generate = async () => {
    setGenerating(true);
    try {
      const result = await runAgent({
        agentCode: 'fitness_trainer',
        userId: me.id,
        messages: [
          {
            role: 'user',
            content: lang === 'fa' ? 'برنامه تمرین جدید برای من بساز' : 'Generate a new workout plan for me',
            at: new Date().toISOString()
          }
        ]
      });
      const structured = result.structured as { planId?: string } | undefined;
      if (structured?.planId) setSelectedId(structured.planId);
      toast(t('workouts.created'));
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      toast(code === 'AGENT_DISABLED' ? (lang === 'fa' ? 'این ایجنت توسط مدیر غیرفعال شده است.' : 'This agent is disabled by the admin.') : t('errors.planGeneration'), 'error');
    } finally {
      setGenerating(false);
    }
  };

  const filteredExercises = db.exercises.filter((exercise) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      exercise.nameFa.includes(q) ||
      exercise.nameEn.toLowerCase().includes(q) ||
      exercise.slug.includes(q) ||
      exercise.category.includes(q)
    );
  });

  const todayIndex = weekIndex(new Date());

  if (!plan) {
    return (
      <div>
        <PageHeader eyebrow={t('nav.plan')} title={t('workouts.title')} subtitle={t('workouts.subtitle')} />
        <EmptyState
          icon={<Dumbbell size={30} />}
          title={t('workouts.empty')}
          description={t('workouts.emptyDesc')}
          action={
            <Button onClick={generate} disabled={generating}>
              <Sparkles size={15} /> {generating ? t('workouts.generating') : t('workouts.generate')}
            </Button>
          }
        />
      </div>
    );
  }

  const editable = plan.status !== 'archived';
  const owner = userById(db, plan.creatorId);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('nav.plan')}
        title={t('workouts.title')}
        subtitle={t('workouts.subtitle')}
        actions={
          <>
            {plans.length > 1 ? (
              <Select value={plan.id} onChange={(e) => setSelectedId(e.target.value)} className="max-w-56">
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {lang === 'fa' ? p.titleFa : p.titleEn} · {t(`workouts.${p.status === 'pending_review' ? 'pending' : p.status}`)}
                  </option>
                ))}
              </Select>
            ) : null}
            <Button onClick={generate} disabled={generating} variant="outline">
              <Sparkles size={15} /> {generating ? t('workouts.generating') : t('workouts.regenerate')}
            </Button>
          </>
        }
      />

      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute -end-24 -top-24 h-56 w-56 rounded-full bg-lime/10 blur-3xl" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold">{lang === 'fa' ? plan.titleFa : plan.titleEn}</h2>
              <Badge tone={statusTone[plan.status]}>
                {t(`workouts.${plan.status === 'pending_review' ? 'pending' : plan.status}`)}
              </Badge>
              <Badge tone="neutral">
                {plan.createdBy === 'ai' ? <Sparkles size={11} /> : <UserRound size={11} />}
                {plan.createdBy === 'ai' ? t('workouts.aiGenerated') : t('workouts.createdByCoach')}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-white/45">
              {t('workouts.goalLabel')}: {t(`profile.goal${plan.goal === 'fat_loss' ? 'FatLoss' : plan.goal === 'muscle_gain' ? 'Muscle' : plan.goal === 'strength' ? 'Strength' : plan.goal === 'endurance' ? 'Endurance' : 'General'}`)}
              {' · '}
              {formatNumber(plan.days.length, lang)} {lang === 'fa' ? 'روز در هفته' : 'days/week'}
              {' · '}
              {formatNumber(plan.days.reduce((sum, d) => sum + d.exercises.length, 0), lang)} {t('member.exercises')}
            </p>
            {plan.coachNoteFa ? (
              <p className="mt-3 rounded-xl border border-teal/20 bg-teal/[0.05] px-3 py-2 text-[11px] leading-6 text-teal/80">
                <Info size={12} className="me-1 inline" /> {plan.coachNoteFa}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {plan.status === 'draft' ? (
              <Button
                size="sm"
                onClick={() => {
                  sendForReview(plan.id);
                  toast(t('workouts.sentForReview'));
                }}
              >
                {t('workouts.review')}
              </Button>
            ) : null}
            {plan.status === 'pending_review' ? (
              <div className="max-w-64 rounded-xl border border-warn/20 bg-warn/[0.06] px-3 py-2 text-[10px] leading-5 text-warn/80">
                {lang === 'fa'
                  ? 'این برنامه با هوش مصنوعی ساخته شده و برای اجرا نیاز به تأیید مربی دارد. با حساب مربی وارد شوید تا تأیید کنید.'
                  : 'This AI plan needs coach approval before it can run. Sign in as the coach demo account to approve it.'}
              </div>
            ) : null}
            {plan.status === 'active' ? (
              <Link to="/app/player">
                <Button size="sm"><PlayCircle size={15} /> {t('member.startWorkout')}</Button>
              </Link>
            ) : null}
          </div>
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {plan.days.map((day) => {
          const isToday = day.index === todayIndex;
          return (
            <Card key={day.id} className={cn('flex flex-col', isToday && 'border-lime/30 shadow-glow')}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold">{lang === 'fa' ? day.labelFa : day.labelEn}</h3>
                    {isToday ? <Badge tone="lime">{t('common.today')}</Badge> : null}
                  </div>
                  <p className="mt-1 text-[11px] text-white/40">{lang === 'fa' ? day.focusFa : day.focusEn}</p>
                </div>
                <Badge tone="neutral">
                  {formatNumber(day.exercises.length, lang)} {t('member.exercises')}
                </Badge>
              </div>

              <div className="mt-3 flex-1 space-y-2">
                {day.exercises.map((pe, index) => {
                  const exercise = db.exercises.find((e) => e.id === pe.exerciseId);
                  return (
                    <div key={`${pe.exerciseId}-${index}`} className="group flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.025] px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium">
                          {exercise ? (lang === 'fa' ? exercise.nameFa : exercise.nameEn) : pe.exerciseId}
                        </p>
                        <p className="text-[10px] text-white/30">
                          {formatNumber(pe.sets, lang)} × {toPersianDigits(lang === 'fa' ? pe.reps.replace(/s$/i, ' ثانیه') : pe.reps, lang)} · {formatNumber(pe.restSec, lang)} {lang === 'fa' ? 'ثانیه' : 's'} {t('workouts.rest')}
                        </p>
                      </div>
                      {editable ? (
                        <button
                          onClick={() => {
                            removeExercise(plan.id, day.id, index);
                            toast(lang === 'fa' ? 'حرکت حذف شد' : 'Exercise removed', 'info');
                          }}
                          className="rounded-lg p-1.5 text-white/20 transition hover:bg-coral/10 hover:text-coral"
                          aria-label={t('workouts.removeExercise')}
                        >
                          <Trash2 size={13} />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                <span className="flex items-center gap-1 text-[10px] text-white/30">
                  <Clock size={11} /> ~{formatNumber(day.exercises.length * 9, lang)} {t('workouts.estimatedMin')}
                </span>
                <div className="flex gap-1.5">
                  {editable ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setAddDayId(day.id);
                        setAddOpen(true);
                      }}
                    >
                      <Plus size={13} /> {t('workouts.addExercise')}
                    </Button>
                  ) : null}
                  {plan.status === 'active' ? (
                    <Button size="sm" variant={isToday ? 'primary' : 'outline'} onClick={() => navigate(`/app/player?day=${day.id}`)}>
                      {t('workouts.start')}
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <h3 className="flex items-center gap-2 text-sm font-bold"><History size={15} className="text-teal" /> {t('workouts.planHistory')}</h3>
        <div className="mt-3 space-y-2">
          {[...plan.history].reverse().slice(0, 6).map((entry, index) => (
            <div key={`${entry.at}-${index}`} className="flex items-center justify-between gap-3 text-[11px]">
              <span className="text-white/50">{planActionLabel(entry.action, lang)}</span>
              <span className="text-white/30">
                {userById(db, entry.actorId)?.[lang === 'fa' ? 'nameFa' : 'nameEn'] ?? seedAgents.find((a) => a.id === entry.actorId)?.[lang === 'fa' ? 'nameFa' : 'nameEn'] ?? (lang === 'fa' ? 'سیستم' : 'System')} · {formatDate(entry.at, lang)}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[10px] text-white/25">
          {lang === 'fa' ? 'برنامه شما با داده پروفایل ساخته شده و کاملاً قابل ویرایش است.' : 'Your plan is built from your profile data and is fully editable.'}
        </p>
      </Card>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={t('workouts.selectingExercise')} wide>
        <div className="mb-3 flex gap-2">
          <Input placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={addDayId} onChange={(e) => setAddDayId(e.target.value)} className="max-w-44">
            {plan.days.map((d) => (
              <option key={d.id} value={d.id}>{lang === 'fa' ? d.labelFa : d.labelEn}</option>
            ))}
          </Select>
        </div>
        <div className="max-h-[55vh] space-y-2 overflow-y-auto pe-1">
          {filteredExercises.slice(0, 60).map((exercise) => (
            <div key={exercise.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
              <div>
                <p className="text-xs font-medium">{lang === 'fa' ? exercise.nameFa : exercise.nameEn}</p>
                <p className="text-[10px] text-white/30">
                  {lang === 'fa' ? exercise.primaryMusclesFa.join('، ') : exercise.primaryMusclesEn.join(', ')} · {exercise.level}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  addExercise(plan.id, addDayId, { exerciseId: exercise.id, sets: 3, reps: '10-12', restSec: 90 });
                  toast(lang === 'fa' ? 'حرکت اضافه شد' : 'Exercise added');
                  setAddOpen(false);
                }}
              >
                <Plus size={13} /> {t('common.add')}
              </Button>
            </div>
          ))}
          {filteredExercises.length === 0 ? (
            <p className="py-8 text-center text-xs text-white/35">{t('common.empty')}</p>
          ) : null}
        </div>
      </Modal>

      <p className="flex items-center gap-1.5 text-[10px] text-white/25">
        <Search size={11} /> {lang === 'fa' ? 'برای جستجوی سریع‌تر از کتابخانه حرکات هم می‌توانید استفاده کنید.' : 'You can also use the exercise library for faster search.'}
        <Link to="/app/exercises" className="text-lime hover:underline">{t('nav.exercises')}</Link>
      </p>
    </div>
  );
}
