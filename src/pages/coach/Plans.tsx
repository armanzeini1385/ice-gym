import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Check,
  ClipboardList,
  Download,
  FileText,
  PencilLine,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import {
  activePlanFor,
  adherencePct,
  coachClients,
  measurementsAsc
} from '@/lib/selectors';
import { analyzeProgress } from '@/ai/engines/progress';
import { exerciseById, seedExercises } from '@/data/exercises';
import { downloadFile, uid } from '@/lib/utils';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { PlanExercise, WorkoutDay, WorkoutPlan } from '@/types';

const statusTone = (status: WorkoutPlan['status']) =>
  status === 'active'
    ? 'lime'
    : status === 'pending_review'
      ? 'amber'
      : status === 'archived'
        ? 'muted'
        : 'teal';

export default function CoachPlans() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const setPlanStatus = useDatabase((s) => s.setPlanStatus);
  const activatePlan = useDatabase((s) => s.activatePlan);
  const updatePlan = useDatabase((s) => s.updatePlan);
  const addCoachFeedback = useDatabase((s) => s.addCoachFeedback);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const clients = useMemo(() => (me ? coachClients(db, me.id) : []), [db, me]);
  const clientIds = useMemo(() => new Set(clients.map((c) => c.id)), [clients]);
  const plans = useMemo(
    () =>
      db.plans
        .filter((p) => clientIds.has(p.userId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.plans, clientIds]
  );

  const [tab, setTab] = useState<'pending' | 'all' | 'reports'>('pending');
  const [query, setQuery] = useState('');
  const [review, setReview] = useState<{ planId: string; mode: 'approve' | 'reject' } | null>(null);
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState<WorkoutPlan | null>(null);
  const [draftDays, setDraftDays] = useState<WorkoutDay[]>([]);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNote, setDraftNote] = useState('');

  if (!me) return null;
  const pending = plans.filter((p) => p.status === 'pending_review');
  const filtered = plans.filter((p) => {
    const client = db.users.find((u) => u.id === p.userId);
    if (!query.trim()) return true;
    const haystack = `${p.titleFa} ${p.titleEn} ${client?.nameFa ?? ''} ${client?.nameEn ?? ''}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  const clientName = (userId: string) => {
    const user = db.users.find((u) => u.id === userId);
    return user ? (fa ? user.nameFa : user.nameEn) : userId;
  };

  const beginReview = (planId: string, mode: 'approve' | 'reject') => {
    setReview({ planId, mode });
    setNote('');
  };

  const submitReview = () => {
    if (!review) return;
    const plan = db.plans.find((p) => p.id === review.planId);
    if (!plan) return;
    if (review.mode === 'approve') {
      setPlanStatus(plan.id, 'approved', me.id, note.trim() || undefined);
      activatePlan(plan.id, me.id, note.trim() || undefined);
      if (note.trim()) {
        addCoachFeedback({
          id: uid('cf'),
          coachId: me.id,
          memberId: plan.userId,
          textFa: note.trim(),
          at: new Date().toISOString(),
          kind: 'plan'
        });
      }
      toast(t('coach.planApproved'), 'success');
    } else {
      if (!note.trim()) {
        toast(t('coach.rejectReason'), 'error');
        return;
      }
      setPlanStatus(plan.id, 'draft', me.id, note.trim());
      addCoachFeedback({
        id: uid('cf'),
        coachId: me.id,
        memberId: plan.userId,
        textFa: note.trim(),
        at: new Date().toISOString(),
        kind: 'plan'
      });
      toast(t('coach.planRejected'), 'success');
    }
    setReview(null);
    setNote('');
  };

  const openEditor = (plan: WorkoutPlan) => {
    setEditing(plan);
    setDraftDays(plan.days.map((day) => ({ ...day, exercises: day.exercises.map((e) => ({ ...e })) })));
    setDraftTitle(fa ? plan.titleFa : plan.titleEn);
    setDraftNote(plan.coachNoteFa ?? '');
  };

  const patchExercise = (dayId: string, index: number, patch: Partial<PlanExercise>) => {
    setDraftDays((days) =>
      days.map((day) =>
        day.id === dayId
          ? { ...day, exercises: day.exercises.map((e, i) => (i === index ? { ...e, ...patch } : e)) }
          : day
      )
    );
  };

  const removeExercise = (dayId: string, index: number) => {
    setDraftDays((days) =>
      days.map((day) =>
        day.id === dayId ? { ...day, exercises: day.exercises.filter((_, i) => i !== index) } : day
      )
    );
  };

  const addExercise = (dayId: string, exerciseId: string) => {
    if (!exerciseId) return;
    setDraftDays((days) =>
      days.map((day) =>
        day.id === dayId
          ? {
              ...day,
              exercises: [
                ...day.exercises,
                { exerciseId, sets: 3, reps: '10', restSec: 60 }
              ]
            }
          : day
      )
    );
  };

  const saveEditor = () => {
    if (!editing) return;
    updatePlan(editing.id, {
      titleFa: fa ? draftTitle : editing.titleFa,
      titleEn: fa ? editing.titleEn : draftTitle,
      days: draftDays,
      coachNoteFa: draftNote.trim() || undefined,
      history: [
        ...editing.history,
        { at: new Date().toISOString(), action: 'coach_edit', actorId: me.id }
      ]
    });
    toast(fa ? 'برنامه ویرایش شد' : 'Plan updated', 'success');
    setEditing(null);
  };

  const downloadReport = (clientId: string) => {
    const profile = db.athleteProfiles.find((p) => p.userId === clientId);
    if (!profile) return;
    const sessions = db.sessions.filter((s) => s.userId === clientId && s.status === 'completed');
    const measurements = measurementsAsc(db, clientId);
    const adherence = adherencePct(db, clientId, 14);
    const report = analyzeProgress(profile, sessions, measurements, adherence);
    const client = db.users.find((u) => u.id === clientId);
    const lines = [
      `${fa ? 'گزارش شاگرد' : 'Client report'} — ${client ? (fa ? client.nameFa : client.nameEn) : clientId}`,
      new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'full' }).format(new Date()),
      '',
      fa ? report.summaryFa : report.summaryEn,
      '',
      `${fa ? 'پایبندی' : 'Adherence'}: ${adherence}%`,
      `${fa ? 'جلسات' : 'Sessions'}: ${sessions.length}`,
      '',
      ...(fa ? report.recommendationsFa : report.recommendationsEn).map((r) => `- ${r}`)
    ];
    downloadFile(`icegym-report-${clientId}-${new Date().toISOString().slice(0, 10)}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
    toast(t('progress.reportGenerated'), 'success');
  };

  const reviewPlan = review ? db.plans.find((p) => p.id === review.planId) : null;
  const reportRows = clients.map((client) => {
    const plan = activePlanFor(db, client.id);
    return {
      client,
      plan,
      adherence: adherencePct(db, client.id, 14),
      pending: plans.filter((p) => p.userId === client.id && p.status === 'pending_review').length
    };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('coach.reviewPlans')}
        subtitle={t('coach.reviewPlansDesc')}
        action={
          <Link to="/coach/clients">
            <Button variant="outline" size="sm">
              <Plus className="size-4" /> {t('coach.clientList')}
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(
            [
              ['pending', `${t('coach.pendingReviews')} (${formatNumber(pending.length, fa)})`],
              ['all', t('coach.plansTab')],
              ['reports', t('coach.reports')]
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[11px]',
                tab === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55'
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {tab !== 'reports' && (
          <div className="relative w-full sm:w-64">
            <Search className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/25" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={fa ? 'جستجوی برنامه یا شاگرد…' : 'Search plan or client…'}
              className="h-9 pr-9 text-xs"
            />
          </div>
        )}
      </div>

      {tab === 'pending' && (
        <div className="space-y-3">
          {pending.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Check className="size-6" />}
                title={t('coach.noPending')}
                description={t('coach.reviewPlansDesc')}
              />
            </Card>
          ) : (
            pending.map((plan) => (
              <Card key={plan.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link to={`/coach/clients/${plan.userId}`} className="text-sm font-bold text-white/85 hover:text-lime">
                      {clientName(plan.userId)}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-white/45">
                      {fa ? plan.titleFa : plan.titleEn} · {formatNumber(plan.days.length, fa)} {fa ? 'روز' : 'days'} ·{' '}
                      {new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'medium' }).format(new Date(plan.createdAt))}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Badge tone="amber">{t('workouts.pending')}</Badge>
                      <Badge tone="neutral">{plan.createdBy === 'ai' ? t('workouts.aiGenerated') : t('workouts.createdByCoach')}</Badge>
                      <Badge tone="muted">{t(`profile.${plan.goal === 'fat_loss' ? 'goalFatLoss' : plan.goal === 'muscle_gain' ? 'goalMuscle' : plan.goal === 'strength' ? 'goalStrength' : plan.goal === 'endurance' ? 'goalEndurance' : 'goalGeneral'}`)}</Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => openEditor(plan)}>
                      <PencilLine className="size-3.5" /> {fa ? 'ویرایش' : 'Edit'}
                    </Button>
                    <Button size="sm" onClick={() => beginReview(plan.id, 'approve')}>
                      <Check className="size-3.5" /> {t('coach.approvePlan')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => beginReview(plan.id, 'reject')}>
                      <X className="size-3.5" /> {t('coach.rejectPlan')}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                  {plan.days.map((day) => (
                    <div key={day.id} className="rounded-xl bg-white/[0.03] p-2.5">
                      <p className="text-[11px] font-bold text-white/60">{fa ? day.labelFa : day.labelEn}</p>
                      <p className="text-[9px] text-white/30">{fa ? day.focusFa : day.focusEn}</p>
                      <ul className="mt-1.5 space-y-1">
                        {day.exercises.map((exercise, index) => {
                          const info = exerciseById(exercise.exerciseId);
                          return (
                            <li key={`${exercise.exerciseId}-${index}`} className="flex items-center justify-between text-[10px]">
                              <span className="truncate text-white/45">{info ? (fa ? info.nameFa : info.nameEn) : exercise.exerciseId}</span>
                              <span className="shrink-0 text-white/30">{formatNumber(exercise.sets, fa)}×{toPersianDigits(exercise.reps, fa)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'all' && (
        <div className="space-y-2.5">
          {filtered.length === 0 && <Card className="py-10 text-center text-sm text-white/35">{t('workouts.empty')}</Card>}
          {filtered.map((plan) => (
            <Card key={plan.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/5">
                  <ClipboardList className="size-4 text-lime" />
                </span>
                <div className="min-w-0">
                  <Link to={`/coach/clients/${plan.userId}`} className="truncate text-xs font-bold text-white/75 hover:text-lime">
                    {clientName(plan.userId)}
                  </Link>
                  <p className="truncate text-[10px] text-white/35">{fa ? plan.titleFa : plan.titleEn} · {formatNumber(plan.days.length, fa)} {fa ? 'روز' : 'days'}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={statusTone(plan.status)}>{t(`workouts.${plan.status === 'pending_review' ? 'pending' : plan.status}`)}</Badge>
                <Button size="sm" variant="ghost" onClick={() => openEditor(plan)}>
                  <PencilLine className="size-3.5" /> {fa ? 'ویرایش' : 'Edit'}
                </Button>
                {plan.status === 'pending_review' && (
                  <>
                    <Button size="sm" onClick={() => beginReview(plan.id, 'approve')}>
                      <Check className="size-3.5" /> {t('workouts.approve')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => beginReview(plan.id, 'reject')}>
                      <X className="size-3.5" /> {t('workouts.reject')}
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'reports' && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {reportRows.map(({ client, plan, adherence, pending: pendingCount }) => (
            <Card key={client.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Link to={`/coach/clients/${client.id}`} className="text-xs font-bold text-white/80 hover:text-lime">
                    {fa ? client.nameFa : client.nameEn}
                  </Link>
                  <p className="mt-0.5 text-[10px] text-white/35">
                    {plan ? (fa ? plan.titleFa : plan.titleEn) : t('workouts.empty')}
                  </p>
                </div>
                <Badge tone={adherence >= 70 ? 'teal' : adherence >= 40 ? 'amber' : 'coral'}>
                  {formatNumber(adherence, fa)}{fa ? '٪' : '%'}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1">
                <Badge tone="muted">{t('coach.sessionsDone')}: {formatNumber(db.sessions.filter((s) => s.userId === client.id && s.status === 'completed').length, fa)}</Badge>
                {pendingCount > 0 && <Badge tone="amber">{formatNumber(pendingCount, fa)} {t('coach.pendingReviewBadge')}</Badge>}
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => downloadReport(client.id)}>
                  <Download className="size-3.5" /> {t('coach.downloadClientReport')}
                </Button>
                <Link to={`/coach/clients/${client.id}`} className="flex-1">
                  <Button size="sm" variant="ghost" className="w-full">
                    <FileText className="size-3.5" /> {t('coach.viewClient')}
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
          {reportRows.length === 0 && (
            <Card className="md:col-span-2 xl:col-span-3">
              <EmptyState icon={<FileText className="size-6" />} title={t('coach.noClients')} />
            </Card>
          )}
        </div>
      )}

      <Modal
        open={Boolean(review)}
        onClose={() => setReview(null)}
        title={review?.mode === 'approve' ? t('coach.approvePlan') : t('coach.rejectPlan')}
      >
        <div className="space-y-4">
          {reviewPlan && (
            <div className="rounded-xl bg-white/5 p-3 text-[11px] text-white/50">
              <p className="font-bold text-white/75">{clientName(reviewPlan.userId)}</p>
              <p className="mt-0.5">{fa ? reviewPlan.titleFa : reviewPlan.titleEn} · {formatNumber(reviewPlan.days.length, fa)} {fa ? 'روز' : 'days'}</p>
            </div>
          )}
          <p className="text-xs leading-6 text-white/55">
            {review?.mode === 'approve' ? t('coach.confirmApprove') : fa ? 'دلیل رد را بنویسید؛ برای ورزشکار ارسال می‌شود.' : 'Write the rejection reason; it is sent to the athlete.'}
          </p>
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={fa ? 'توضیح شما…' : 'Your note…'} />
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setReview(null)}>{t('common.cancel')}</Button>
            <Button
              variant={review?.mode === 'approve' ? 'primary' : 'danger'}
              className="flex-1"
              onClick={submitReview}
            >
              {review?.mode === 'approve' ? <Check className="size-4" /> : <X className="size-4" />}
              {review?.mode === 'approve' ? t('workouts.approve') : t('workouts.reject')}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={fa ? 'ویرایش برنامه' : 'Edit plan'} wide>
        <div className="space-y-4">
          <label className="block text-[11px] text-white/50">
            {fa ? 'عنوان برنامه' : 'Plan title'}
            <Input className="mt-1" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} />
          </label>
          <div className="max-h-[50vh] space-y-3 overflow-y-auto pl-1">
            {draftDays.map((day) => (
              <div key={day.id} className="rounded-xl border border-white/10 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-white/70">{fa ? day.labelFa : day.labelEn}</p>
                  <p className="text-[10px] text-white/30">{fa ? day.focusFa : day.focusEn}</p>
                </div>
                <div className="mt-2 space-y-1.5">
                  {day.exercises.map((exercise, index) => (
                    <div key={`${exercise.exerciseId}-${index}`} className="flex flex-wrap items-center gap-1.5">
                      <span className="min-w-0 flex-1 truncate text-[11px] text-white/55">
                        {exerciseById(exercise.exerciseId)?.[fa ? 'nameFa' : 'nameEn'] ?? exercise.exerciseId}
                      </span>
                      <label className="flex items-center gap-1 text-[9px] text-white/30">
                        {t('workouts.sets')}
                        <Input
                          type="number"
                          min={1}
                          value={exercise.sets}
                          onChange={(e) => patchExercise(day.id, index, { sets: Number(e.target.value) || 1 })}
                          className="h-7 w-12 text-center text-[10px]"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[9px] text-white/30">
                        {t('workouts.reps')}
                        <Input
                          value={exercise.reps}
                          onChange={(e) => patchExercise(day.id, index, { reps: e.target.value })}
                          className="h-7 w-14 text-center text-[10px]"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[9px] text-white/30">
                        {t('workouts.rest')}
                        <Input
                          type="number"
                          min={0}
                          step={15}
                          value={exercise.restSec}
                          onChange={(e) => patchExercise(day.id, index, { restSec: Number(e.target.value) || 0 })}
                          className="h-7 w-14 text-center text-[10px]"
                        />
                      </label>
                      <button
                        onClick={() => removeExercise(day.id, index)}
                        className="rounded p-1 text-white/25 hover:bg-coral/10 hover:text-coral"
                        aria-label="remove"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <select
                  value=""
                  onChange={(e) => addExercise(day.id, e.target.value)}
                  className="mt-2 h-8 w-full rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[10px] text-white/50"
                >
                  <option value="">{fa ? '+ افزودن حرکت' : '+ Add exercise'}</option>
                  {seedExercises.map((item) => (
                    <option key={item.id} value={item.id}>
                      {fa ? item.nameFa : item.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <label className="block text-[11px] text-white/50">
            {t('coach.coachNote')}
            <Textarea rows={2} className="mt-1" value={draftNote} onChange={(e) => setDraftNote(e.target.value)} />
          </label>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
            <Button className="flex-1" onClick={saveEditor}>{fa ? 'ذخیره تغییرات' : 'Save changes'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
