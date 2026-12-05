import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Film,
  Info,
  Link2,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { activePlanFor } from '@/lib/selectors';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { buildPlanFromVideo, parseVideoDescription } from '@/ai/engines/video';
import { exerciseById } from '@/data/exercises';
import type { VideoExtractionOutput } from '@/ai/schemas';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui';

type DraftExercise = VideoExtractionOutput['exercises'][number];

export default function Video() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const navigate = useNavigate();
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const savePlan = useDatabase((s) => s.savePlan);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const profile = db.athleteProfiles.find((p) => p.userId === me?.id);
  const existingPlan = me ? activePlanFor(db, me.id) : undefined;

  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [extraction, setExtraction] = useState<VideoExtractionOutput | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addExerciseId, setAddExerciseId] = useState('');
  const [addSets, setAddSets] = useState('3');
  const [addReps, setAddReps] = useState('10-12');

  if (!me) return null;

  const analyze = () => {
    setError('');
    if (!url.trim()) {
      setError(fa ? 'لینک ویدیو را وارد کنید.' : 'Enter the video URL.');
      return;
    }
    setBusy(true);
    setTimeout(() => {
      const result = parseVideoDescription(url, description);
      if (!result.ok || !result.extraction) {
        setError((fa ? result.reasonFa : result.reasonEn) ?? t('video.unsupported'));
        setExtraction(null);
      } else {
        setExtraction(result.extraction);
        toast(t('video.analysisDone'), 'success');
      }
      setBusy(false);
    }, 500);
  };

  const updateDraft = (index: number, patch: Partial<DraftExercise>) => {
    setExtraction((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex, i) => (i === index ? { ...ex, ...patch } : ex))
      };
    });
  };

  const removeDraft = (index: number) => {
    setExtraction((prev) =>
      prev ? { ...prev, exercises: prev.exercises.filter((_, i) => i !== index) } : prev
    );
  };

  const addManual = () => {
    if (!addExerciseId) return;
    setExtraction((prev) => {
      if (!prev) {
        return {
          titleFa: 'برنامه دستی از ویدیو',
          titleEn: 'Manual plan from video',
          sourceHost: 'manual',
          exercises: [
            {
              exerciseId: addExerciseId,
              sets: Number(addSets) || 3,
              reps: addReps || '10',
              restSec: 90
            }
          ],
          warningsFa: ['این برنامه به‌صورت دستی تکمیل شده است.'],
          warningsEn: ['This plan was completed manually.']
        };
      }
      return {
        ...prev,
        exercises: [
          ...prev.exercises,
          {
            exerciseId: addExerciseId,
            sets: Number(addSets) || 3,
            reps: addReps || '10',
            restSec: 90
          }
        ]
      };
    });
    setAddOpen(false);
    toast(fa ? 'حرکت اضافه شد' : 'Exercise added', 'success');
  };

  const save = () => {
    if (!extraction || !profile) {
      toast(fa ? 'ابتدا پروفایل ورزشی را کامل کنید' : 'Complete your athlete profile first', 'error');
      return;
    }
    if (extraction.exercises.length === 0) {
      toast(t('video.noExercises'), 'error');
      return;
    }
    const plan = buildPlanFromVideo(profile, me.id, extraction);
    savePlan(plan);
    toast(t('video.saved'), 'success');
    navigate('/app/plan');
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t('video.title')} subtitle={t('video.subtitle')} />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card className="space-y-4">
            <label className="block space-y-1.5 text-xs text-white/55">
              {t('video.urlLabel')}
              <div className="relative">
                <Link2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
                <input
                  className="input pr-9"
                  dir="ltr"
                  placeholder={t('video.urlPlaceholder')}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
            </label>
            <label className="block space-y-1.5 text-xs text-white/55">
              {t('video.descriptionLabel')}
              <textarea
                className="input min-h-28 resize-y text-sm leading-7"
                placeholder={t('video.descriptionPlaceholder')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={analyze} disabled={busy}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                {busy ? t('video.analyzing') : t('video.analyze')}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
                <Plus className="size-4" /> {t('video.addManually')}
              </Button>
              <span className="text-[11px] text-white/35">{t('video.supportedSources')}</span>
            </div>
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-coral/25 bg-coral/5 p-3 text-[11px] leading-5 text-coral">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                {error}
              </div>
            )}
          </Card>

          {extraction && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{t('video.parsedExercises')}</p>
                  <p className="mt-0.5 text-[11px] text-white/35">
                    {t('video.sourceTitle')}: {extraction.sourceHost}
                  </p>
                </div>
                <Badge tone="lime">
                  {extraction.exercises.length} {t('workouts.exercises')}
                </Badge>
              </div>

              <div className="space-y-2">
                {extraction.exercises.map((ex, index) => {
                  const exercise = exerciseById(ex.exerciseId);
                  return (
                    <div key={`${ex.exerciseId}-${index}`} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold">
                          {exercise ? (fa ? exercise.nameFa : exercise.nameEn) : t('video.unknown')}
                          {!exercise && <Badge tone="coral" className="mr-2">{t('video.unknown')}</Badge>}
                        </p>
                        <button onClick={() => removeDraft(index)} className="text-white/30 hover:text-coral">
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <label className="text-[10px] text-white/40">
                          {t('workouts.sets')}
                          <input
                            className="input mt-1 py-1 text-center text-xs"
                            inputMode="numeric"
                            value={ex.sets}
                            onChange={(e) => updateDraft(index, { sets: Number(e.target.value) || 1 })}
                          />
                        </label>
                        <label className="text-[10px] text-white/40">
                          {t('workouts.reps')}
                          <input
                            className="input mt-1 py-1 text-center text-xs"
                            value={ex.reps}
                            onChange={(e) => updateDraft(index, { reps: e.target.value })}
                          />
                        </label>
                        <label className="text-[10px] text-white/40">
                          {t('workouts.rest')}
                          <input
                            className="input mt-1 py-1 text-center text-xs"
                            inputMode="numeric"
                            value={ex.restSec}
                            onChange={(e) => updateDraft(index, { restSec: Number(e.target.value) || 60 })}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>

              {extraction.warningsFa.length > 0 && (
                <div className="rounded-xl border border-warn/20 bg-warn/5 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-warn">
                    <Info className="size-3.5" /> {fa ? 'هشدارها' : 'Warnings'}
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11px] leading-5 text-white/55">
                    {(fa ? extraction.warningsFa : extraction.warningsEn).map((warning) => (
                      <li key={warning}>• {warning}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[11px] leading-5 text-white/40">{t('video.editBeforeSave')}</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={save}>
                  <Check className="size-4" /> {t('video.saveAsPlan')}
                </Button>
                <Button variant="ghost" onClick={() => setExtraction(null)}>
                  {t('video.remove')} {t('video.parsedExercises')}
                </Button>
              </div>

              {existingPlan && (
                <p className="text-[11px] leading-5 text-white/35">
                  {fa
                    ? 'برنامه ذخیره‌شده به‌عنوان پیش‌نویس و در انتظار بررسی مربی است و برنامه فعال فعلی را خودکار جایگزین نمی‌کند.'
                    : 'The saved plan is a draft pending coach review and will not replace your active plan automatically.'}
                </p>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="space-y-2">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <ShieldCheck className="size-4 text-lime" /> {t('video.howItWorks')}
            </p>
            <ol className="space-y-2 text-[11px] leading-5 text-white/50">
              <li>۱. {t('video.step1')}</li>
              <li>۲. {t('video.step2')}</li>
              <li>۳. {t('video.step3')}</li>
            </ol>
            <p className="rounded-lg bg-white/5 p-2 text-[11px] leading-5 text-white/45">{t('video.manualHint')}</p>
          </Card>

          <Card className="space-y-2 border-teal/20 bg-teal/5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-teal">
              <Film className="size-3.5" /> {fa ? 'محدودیت پلتفرم' : 'Platform limits'}
            </p>
            <p className="text-[11px] leading-5 text-white/50">{t('video.restrictions')}</p>
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{t('video.parsedExercises')}</p>
            <div className="space-y-1">
              {extraction?.exercises.length ? (
                extraction.exercises.map((ex, i) => {
                  const exercise = exerciseById(ex.exerciseId);
                  return (
                    <div key={`${ex.exerciseId}-side-${i}`} className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1.5 text-[11px]">
                      <span className="text-white/60">{exercise ? (fa ? exercise.nameFa : exercise.nameEn) : ex.exerciseId}</span>
                      <span className="text-white/30">{formatNumber(ex.sets, fa)}×{toPersianDigits(ex.reps, fa)}</span>
                    </div>
                  );
                })
              ) : (
                <p className="py-3 text-center text-[11px] text-white/30">{t('video.manualHint')}</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={t('video.addManually')}>
        <div className="space-y-4">
          <label className="block text-xs text-white/55">
            {t('workouts.exercises')}
            <select className="select mt-1" value={addExerciseId} onChange={(e) => setAddExerciseId(e.target.value)}>
              <option value="">—</option>
              {db.exercises.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>
                  {fa ? exercise.nameFa : exercise.nameEn}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-white/55">
              {t('workouts.sets')}
              <input className="input mt-1" inputMode="numeric" value={addSets} onChange={(e) => setAddSets(e.target.value)} />
            </label>
            <label className="text-xs text-white/55">
              {t('workouts.reps')}
              <input className="input mt-1" value={addReps} onChange={(e) => setAddReps(e.target.value)} />
            </label>
          </div>
          <Button className="w-full" onClick={addManual} disabled={!addExerciseId}>
            <Plus className="size-4" /> {t('video.addManually')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
