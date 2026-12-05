import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Flame,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { activePlanFor } from '@/lib/selectors';
import { exerciseById } from '@/data/exercises';
import { beep, createRecognizer, speak, speechSupported, stopSpeaking } from '@/lib/speech';
import { toEnglishDigits } from '@/lib/text';
import { nowIso, dayKey, uid } from '@/lib/utils';
import { formatNumber, formatSeconds, toPersianDigits } from '@/lib/format';
import type { SetEntry, WorkoutDay, WorkoutPlan, WorkoutSession } from '@/types';
import { Badge, Button, Card, Modal, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

const targetReps = (reps: string): number => {
  const match = reps.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).match(/\d+/);
  return match ? Number(match[0]) : 10;
};

const repsLabel = (reps: string, fa: boolean) =>
  toPersianDigits(fa ? reps.replace(/s$/i, ' ثانیه') : reps, fa);

export default function Player() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const navigate = useNavigate();
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const dayParam = searchParams.get('day');
  const toast = useUi((s) => s.toast);

  const db = useDatabase();
  const {
    startSession,
    logSet,
    finishSession,
    discardSession,
    updateSessionNote
  } = db;

  const me = db.users.find((u) => u.id === db.currentUserId);
  const plan = me ? activePlanFor(db, me.id) : undefined;
  const activeSession = db.sessions.find(
    (s) => s.userId === me?.id && s.status === 'in_progress'
  );
  const session: WorkoutSession | undefined =
    (sessionId ? db.sessions.find((s) => s.id === sessionId) : undefined) ?? activeSession;

  const planOfSession = session ? db.plans.find((p) => p.id === session.planId) : undefined;
  const currentPlan: WorkoutPlan | undefined = planOfSession ?? plan;
  const day: WorkoutDay | undefined = currentPlan?.days.find((d) =>
    session ? d.id === session.dayId : d.id === dayParam
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [weightInput, setWeightInput] = useState('');
  const [repsInput, setRepsInput] = useState('');
  const [restLeft, setRestLeft] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  const [voiceOn, setVoiceOn] = useState(true);
  const [coachLang, setCoachLang] = useState<'fa' | 'en'>(fa ? 'fa' : 'en');
  const [listening, setListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [note, setNote] = useState(session?.note ?? '');
  const [confirm, setConfirm] = useState<'finish' | 'discard' | null>(null);
  const [summaryId, setSummaryId] = useState<string | null>(null);
  const recognitionRef = useRef<ReturnType<typeof createRecognizer>>(null);
  const restAnnounced = useRef(false);

  const entriesFor = (exerciseId: string) =>
    session?.entries.filter((e) => e.exerciseId === exerciseId) ?? [];

  const completedExercise = (exerciseId: string, sets: number) =>
    entriesFor(exerciseId).length >= sets;

  const allDone = Boolean(
    day && day.exercises.length > 0 && day.exercises.every((ex) => completedExercise(ex.exerciseId, ex.sets))
  );

  useEffect(() => {
    if (!session || !day) return;
    const firstIncomplete = day.exercises.findIndex(
      (ex) => entriesFor(ex.exerciseId).length < ex.sets
    );
    setCurrentIndex(firstIncomplete >= 0 ? firstIncomplete : Math.max(0, day.exercises.length - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, day?.id]);

  useEffect(() => {
    setNote(session?.note ?? '');
  }, [session?.id, session?.note]);

  const current = day?.exercises[currentIndex];
  const currentExercise = current ? exerciseById(current.exerciseId) : undefined;
  const doneSets = current ? entriesFor(current.exerciseId).length : 0;

  useEffect(() => {
    if (!current || !currentExercise) return;
    const previous = db.sessions
      .filter((s) => s.userId === me?.id && s.id !== session?.id)
      .flatMap((s) => s.entries)
      .filter((e) => e.exerciseId === current.exerciseId);
    const last = previous.sort((a, b) => +new Date(b.doneAt) - +new Date(a.doneAt))[0];
    setWeightInput(String(last?.weightKg ?? current.weightKg ?? ''));
    setRepsInput(String(last?.reps ?? targetReps(current.reps)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.exerciseId, currentIndex, session?.id]);

  useEffect(() => {
    if (!session || session.status !== 'in_progress') return;
    const tick = () =>
      setElapsed(Math.max(0, Math.round((Date.now() - Date.parse(session.startedAt)) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [session?.id, session?.status, session?.startedAt]);

  useEffect(() => {
    if (restLeft <= 0) return;
    const timer = setTimeout(() => setRestLeft((v) => v - 1), 1000);
    return () => clearTimeout(timer);
  }, [restLeft]);

  useEffect(() => {
    if (restLeft > 0) {
      restAnnounced.current = false;
      return;
    }
    if (restTotal > 0 && !restAnnounced.current) {
      restAnnounced.current = true;
      beep(660, 0.2);
      if (voiceOn) {
        speak(coachLang === 'fa' ? 'استراحت تمام شد. ادامه بده' : 'Rest finished. Continue', coachLang);
      }
    }
  }, [restLeft, restTotal, voiceOn, coachLang]);

  useEffect(() => {
    if (!voiceOn) return;
    if (!current || !currentExercise) return;
    speak(
      coachLang === 'fa'
        ? `${currentExercise.nameFa}، ${current.sets} ست، ${current.reps} تکرار`
        : `${currentExercise.nameEn}, ${current.sets} sets, ${current.reps} reps`,
      coachLang
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, coachLang, voiceOn]);

  useEffect(() => () => stopSpeaking(), []);

  const startRest = (seconds: number) => {
    setRestTotal(seconds);
    setRestLeft(seconds);
  };

  const skipRest = () => {
    setRestLeft(0);
    setRestTotal(0);
  };

  const goTo = (index: number) => {
    if (!day) return;
    const clamped = Math.min(Math.max(index, 0), day.exercises.length - 1);
    setCurrentIndex(clamped);
  };

  const logCurrentSet = () => {
    if (!session || !current || !me) return;
    const weight = Number(toEnglishDigits(weightInput)) || 0;
    const reps = Number(toEnglishDigits(repsInput)) || targetReps(current.reps);
    const entry: SetEntry = {
      exerciseId: current.exerciseId,
      setIndex: doneSets,
      weightKg: weight,
      reps,
      doneAt: nowIso()
    };
    logSet(session.id, entry);
    beep(920, 0.1);
    if (voiceOn) {
      speak(
        coachLang === 'fa'
          ? `ست ${doneSets + 1} از ${current.sets} ثبت شد`
          : `Set ${doneSets + 1} of ${current.sets} logged`,
        coachLang
      );
    }
    startRest(current.restSec || 60);
    if (doneSets + 1 >= current.sets && day && currentIndex < day.exercises.length - 1) {
      setTimeout(() => setCurrentIndex((i) => Math.min(i + 1, day.exercises.length - 1)), 500);
    }
  };

  const openFinish = () => {
    if (!session) return;
    if (session.entries.length === 0) {
      toast(fa ? 'حداقل یک ست ثبت کنید تا جلسه ثبت شود' : 'Log at least one set first', 'error');
      return;
    }
    setConfirm('finish');
  };

  const doFinish = () => {
    if (!session) return;
    if (note.trim()) updateSessionNote(session.id, note.trim());
    finishSession(session.id, note.trim() || undefined);
    stopSpeaking();
    setConfirm(null);
    setSummaryId(session.id);
  };

  const doDiscard = () => {
    if (!session) return;
    discardSession(session.id);
    setConfirm(null);
    toast(fa ? 'جلسه لغو شد' : 'Session discarded', 'info');
    navigate('/app');
  };

  const startDay = (dayId: string) => {
    if (!me || !plan) return;
    const id = startSession(me.id, plan.id, dayId);
    navigate(`/app/player/${id}`, { replace: true });
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognizer = createRecognizer(coachLang);
    if (!recognizer) {
      setVoiceHint(
        fa
          ? 'مرورگر شما فرمان صوتی را پشتیبانی نمی‌کند. از کروم یا اج استفاده کنید.'
          : 'Speech recognition is not supported in this browser. Try Chrome or Edge.'
      );
      return;
    }
    recognitionRef.current = recognizer;
    setVoiceHint(fa ? 'صحبت کنید…' : 'Listening…');
    setListening(true);
    recognizer.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim().toLowerCase() ?? '';
      setVoiceHint(`«${transcript}»`);
      if (/بعدی|next/.test(transcript)) goTo(currentIndex + 1);
      else if (/ثبت|لاگ|log/.test(transcript)) logCurrentSet();
      else if (/استراحت|rest/.test(transcript)) startRest(current?.restSec ?? 60);
      else if (/ادامه|skip/.test(transcript)) skipRest();
      else if (/پایان|تمام|finish/.test(transcript)) openFinish();
    };
    recognizer.onerror = () => {
      setListening(false);
      setVoiceHint(fa ? 'صدا تشخیص داده نشد، دوباره امتحان کنید.' : 'Could not hear you. Try again.');
    };
    recognizer.onend = () => setListening(false);
    try {
      recognizer.start();
    } catch {
      setListening(false);
    }
  };

  const toggleVoice = () => {
    setVoiceOn((v) => {
      if (v) stopSpeaking();
      return !v;
    });
  };

  const summary = summaryId ? db.sessions.find((s) => s.id === summaryId) : undefined;

  if (!me) return null;

  if (!session || !day || !currentPlan) {
    const days = plan?.days ?? [];
    const selectedDay = days.find((d) => d.id === dayParam);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">{t('nav.player')}</h1>
          <Link to="/app/plan" className="text-xs text-lime hover:underline">
            {t('workouts.title')}
          </Link>
        </div>
        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-white/60">
            <CircleAlert className="size-4 text-lime" />
            {plan
              ? fa
                ? 'یک روز تمرینی را انتخاب کنید تا جلسه شروع شود.'
                : 'Pick a training day to start a session.'
              : fa
                ? 'برنامه فعالی ندارید. ابتدا از صفحه برنامه، برنامه بسازید.'
                : 'You have no active plan. Create one from the Plan page first.'}
          </div>
          {plan && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {days.map((d) => (
                <div
                  key={d.id}
                  className={cn(
                    'rounded-2xl border p-4 transition',
                    selectedDay?.id === d.id
                      ? 'border-lime/50 bg-lime/5'
                      : 'border-white/10 bg-white/[0.02]'
                  )}
                >
                  <p className="text-sm font-bold">{fa ? d.labelFa : d.labelEn}</p>
                  <p className="mt-1 text-xs text-white/50">
                    {fa ? d.focusFa : d.focusEn} · {formatNumber(d.exercises.length, fa)} {t('workouts.exercises')}
                  </p>
                  <Button size="sm" className="mt-3 w-full" onClick={() => startDay(d.id)}>
                    <Play className="size-4" />
                    {fa ? 'شروع' : 'Start'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    );
  }

  if (summary) {
    const volume = summary.entries.reduce((acc, e) => acc + e.weightKg * e.reps, 0);
    const exercisesDone = new Set(summary.entries.map((e) => e.exerciseId)).size;
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-6">
        <Card className="space-y-5 text-center">
          <div className="mx-auto grid size-16 place-items-center rounded-full bg-lime/15 text-lime">
            <Trophy className="size-8" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">{fa ? 'جلسه ثبت شد!' : 'Session recorded!'}</h1>
            <p className="mt-1 text-sm text-white/55">
              {fa ? day.labelFa : day.labelEn} · {fa ? currentPlan.titleFa : currentPlan.titleEn}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: fa ? 'مدت' : 'Duration', value: formatSeconds(summary.durationSec ?? elapsed, fa) },
              { label: fa ? 'ست' : 'Sets', value: formatNumber(summary.entries.length, fa) },
              {
                label: fa ? 'حجم (کیلوگرم)' : 'Volume (kg)',
                value: formatNumber(volume, fa)
              }
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-white/5 p-3">
                <p className="text-lg font-extrabold text-lime">{item.value}</p>
                <p className="mt-1 text-[11px] text-white/50">{item.label}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-white/50">
            {fa
              ? `${formatNumber(exercisesDone, fa)} حرکت ثبت شد · امتیاز باشگاه به‌صورت خودکار افزوده شد`
              : `${exercisesDone} exercises logged · club points added automatically`}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="flex-1" onClick={() => navigate('/app')}>
              {fa ? 'بازگشت به داشبورد' : 'Back to dashboard'}
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setSummaryId(null);
                setCurrentIndex(0);
                startDay(day.id);
              }}
            >
              <RotateCcw className="size-4" />
              {fa ? 'تکرار همین جلسه' : 'Repeat this session'}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const progressPct = day.exercises.length
    ? Math.round((day.exercises.filter((ex) => completedExercise(ex.exerciseId, ex.sets)).length / day.exercises.length) * 100)
    : 0;
  const totalDoneSets = session.entries.length;

  return (
    <div className="space-y-5 pb-36">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-white/45">{fa ? currentPlan.titleFa : currentPlan.titleEn}</p>
          <h1 className="text-xl font-extrabold sm:text-2xl">{fa ? day.labelFa : day.labelEn}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="lime">
            <Timer className="size-3.5" /> {formatSeconds(elapsed, fa)}
          </Badge>
          <Badge tone="teal">{formatNumber(totalDoneSets, fa)} {fa ? 'ست ثبت‌شده' : 'sets logged'}</Badge>
          <Button size="sm" variant="ghost" onClick={openFinish}>
            <Check className="size-4" />
            {t('player.finishWorkout')}
          </Button>
        </div>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-l from-lime to-teal transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {day.exercises.map((ex, index) => {
            const exercise = exerciseById(ex.exerciseId);
            const setsDone = entriesFor(ex.exerciseId).length;
            const done = setsDone >= ex.sets;
            return (
              <Card
                key={`${ex.exerciseId}-${index}`}
                className={cn(
                  'transition-all',
                  index === currentIndex ? 'border-lime/40 ring-1 ring-lime/20' : 'opacity-80'
                )}
              >
                <button
                  className="flex w-full items-start justify-between gap-3 text-right"
                  onClick={() => goTo(index)}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold',
                        done ? 'bg-lime text-ink-950' : 'bg-white/10 text-white/60'
                      )}
                    >
                      {done ? <Check className="size-4" /> : toPersianDigits(String(index + 1), fa)}
                    </span>
                    <div>
                      <p className="text-sm font-bold">
                        {fa ? exercise?.nameFa : exercise?.nameEn}
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/45">
                        {formatNumber(ex.sets, fa)} × {repsLabel(ex.reps, fa)} · {fa ? 'استراحت' : 'Rest'} {formatNumber(ex.restSec, fa)}{fa ? ' ثانیه' : 's'}
                      </p>
                    </div>
                  </div>
                  <Badge tone={done ? 'lime' : 'muted'}>
                    {formatNumber(setsDone, fa)}/{formatNumber(ex.sets, fa)}
                  </Badge>
                </button>

                {index === currentIndex && (
                  <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1 text-xs text-white/55">
                        {fa ? 'وزن (کیلوگرم)' : 'Weight (kg)'}
                        <input
                          className="input mt-1 text-center text-lg font-bold"
                          inputMode="decimal"
                          value={weightInput}
                          onChange={(e) => setWeightInput(e.target.value)}
                        />
                      </label>
                      <label className="block space-y-1 text-xs text-white/55">
                        {fa ? 'تکرار' : 'Reps'}
                        <input
                          className="input mt-1 text-center text-lg font-bold"
                          inputMode="numeric"
                          value={repsInput}
                          onChange={(e) => setRepsInput(e.target.value)}
                        />
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <Button className="flex-1" onClick={logCurrentSet}>
                        <Check className="size-4" />
                        {fa ? `ثبت ست ${toPersianDigits(String(setsDone + 1), fa)}` : `Log set ${setsDone + 1}`}
                      </Button>
                      <Button variant="outline" onClick={() => startRest(ex.restSec || 60)}>
                        <Timer className="size-4" />
                        {t('player.rest')}
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: ex.sets }).map((_, setIdx) => {
                        const entry = entriesFor(ex.exerciseId).find((e) => e.setIndex === setIdx);
                        return (
                          <span
                            key={setIdx}
                            className={cn(
                              'rounded-lg px-2.5 py-1 text-[11px]',
                              entry ? 'bg-teal/15 text-teal' : 'bg-white/5 text-white/40'
                            )}
                          >
                            {fa ? 'ست' : 'Set'} {toPersianDigits(String(setIdx + 1), fa)}
                            {entry ? ` · ${formatNumber(entry.weightKg, fa)}×${formatNumber(entry.reps, fa)}` : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}

          {allDone && (
            <Card className="flex flex-col items-center gap-3 border-lime/30 text-center">
              <Trophy className="size-8 text-lime" />
              <p className="text-sm font-bold">
                {fa ? 'همه حرکات امروز کامل شد. جلسه را ثبت کنید.' : 'All exercises complete. Record the session.'}
              </p>
              <Button onClick={openFinish}>
                <Check className="size-4" />
                {fa ? 'ثبت نهایی جلسه' : 'Finish session'}
              </Button>
            </Card>
          )}

          <Card className="space-y-2">
            <label className="text-xs text-white/55">{fa ? 'یادداشت جلسه' : 'Session note'}</label>
            <Textarea
              rows={2}
              value={note}
              placeholder={fa ? 'مثلاً: امروز سنگین‌تر رفتم، زانو خوب بود…' : 'e.g. heavier today, knee felt fine…'}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => {
                if (session && note.trim()) updateSessionNote(session.id, note.trim());
              }}
            />
            <p className="text-[11px] text-white/35">
              {fa ? 'ذخیره خودکار فعال است؛ با بستن صفحه پیشرفت از بین نمی‌رود.' : 'Autosave is on; progress survives a page reload.'}
            </p>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">{fa ? 'مربی صوتی' : 'Voice coach'}</p>
              <div className="flex gap-1">
                <button
                  onClick={() => setCoachLang('fa')}
                  className={cn('rounded-lg px-2 py-1 text-[11px]', coachLang === 'fa' ? 'bg-lime text-ink-950' : 'bg-white/10 text-white/60')}
                >
                  فا
                </button>
                <button
                  onClick={() => setCoachLang('en')}
                  className={cn('rounded-lg px-2 py-1 text-[11px]', coachLang === 'en' ? 'bg-lime text-ink-950' : 'bg-white/10 text-white/60')}
                >
                  EN
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={voiceOn ? 'teal' : 'outline'}
                size="sm"
                className="flex-1"
                onClick={toggleVoice}
                disabled={!speechSupported()}
              >
                {voiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                {voiceOn ? (fa ? 'صدا روشن' : 'Voice on') : fa ? 'صدا خاموش' : 'Voice off'}
              </Button>
              <Button
                variant={listening ? 'danger' : 'outline'}
                size="sm"
                className="flex-1"
                onClick={toggleMic}
              >
                {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                {listening ? (fa ? 'قطع' : 'Stop') : fa ? 'فرمان صوتی' : 'Voice command'}
              </Button>
            </div>
            {voiceHint && <p className="text-[11px] leading-5 text-white/45">{voiceHint}</p>}
            <p className="text-[11px] leading-5 text-white/35">
              {fa
                ? 'دستورها: بعدی، ثبت، استراحت، ادامه، پایان. تشخیص گفتار به مرورگر و اجازه میکروفون نیاز دارد.'
                : 'Commands: next, log, rest, skip, finish. Recognition needs a supported browser and mic permission.'}
            </p>
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{fa ? 'حرکات روز' : 'Day exercises'}</p>
            {day.exercises.map((ex, idx) => {
              const exercise = exerciseById(ex.exerciseId);
              const done = completedExercise(ex.exerciseId, ex.sets);
              return (
                <button
                  key={`${ex.exerciseId}-side-${idx}`}
                  onClick={() => goTo(idx)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-xl px-3 py-2 text-right text-xs transition',
                    idx === currentIndex ? 'bg-lime/10 text-lime' : 'text-white/60 hover:bg-white/5'
                  )}
                >
                  <span className="truncate">{fa ? exercise?.nameFa : exercise?.nameEn}</span>
                  {done ? <Check className="size-3.5 shrink-0 text-teal" /> : <ChevronLeft className="size-3.5 shrink-0" />}
                </button>
              );
            })}
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between text-xs text-white/55">
              <span>{fa ? 'حرکت' : 'Exercise'}</span>
              <span>
                {toPersianDigits(String(currentIndex + 1), fa)} / {toPersianDigits(String(day.exercises.length), fa)}
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => goTo(currentIndex - 1)}>
                <ChevronRight className="size-4" />
                {fa ? 'قبلی' : 'Prev'}
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onClick={() => goTo(currentIndex + 1)}>
                {fa ? 'بعدی' : 'Next'}
                <ChevronLeft className="size-4" />
              </Button>
            </div>
            <Button variant="ghost" size="sm" className="w-full text-coral" onClick={() => setConfirm('discard')}>
              <X className="size-4" />
              {fa ? 'لغو جلسه' : 'Discard session'}
            </Button>
          </Card>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-[11px] leading-5 text-white/40">
            <Flame className="mb-1 inline size-3.5 text-lime" /> {fa
              ? 'اگر ست را اشتباه ثبت کردید، دوباره همان شماره ست را ثبت کنید؛ مقدار قبلی جایگزین می‌شود.'
              : 'Logged a set wrong? Log the same set number again to replace it.'}
          </div>
        </div>
      </div>

      {restLeft > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-lime/20 bg-ink-950/95 px-4 py-3 backdrop-blur-xl md:bottom-0">
          <div className="mx-auto flex max-w-4xl items-center gap-3">
            <div className="relative grid size-14 shrink-0 place-items-center">
              <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
                <circle cx="22" cy="22" r="19" fill="none" stroke="rgb(var(--line) / 0.14)" strokeWidth="3" />
                <circle
                  cx="22"
                  cy="22"
                  r="19"
                  fill="none"
                  stroke="rgb(var(--lime))"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 19}
                  strokeDashoffset={2 * Math.PI * 19 * (1 - restLeft / Math.max(restTotal, 1))}
                />
              </svg>
              <span className="text-sm font-extrabold text-lime">
                {toPersianDigits(String(restLeft), fa)}
              </span>
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold">{fa ? 'استراحت بین ست‌ها' : 'Rest between sets'}</p>
              <p className="text-[11px] text-white/45">
                {current && currentExercise ? (fa ? currentExercise.nameFa : currentExercise.nameEn) : ''}
              </p>
            </div>
            <div className="flex gap-1.5">
              <Button variant="ghost" size="sm" onClick={() => setRestLeft((v) => v + 15)}>
                +۱۵
              </Button>
              <Button variant="outline" size="sm" onClick={() => setRestLeft((v) => Math.max(0, v - 15))}>
                −۱۵
              </Button>
              <Button variant="teal" size="sm" onClick={skipRest}>
                <SkipForward className="size-4" />
                {fa ? 'رد کردن' : 'Skip'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === 'discard' ? (fa ? 'لغو جلسه' : 'Discard session') : fa ? 'ثبت جلسه' : 'Finish session'}
      >
        <div className="space-y-4">
          <p className="text-sm leading-6 text-white/65">
            {confirm === 'discard'
              ? fa
                ? 'ست‌های این جلسه ثبت نهایی نمی‌شوند. ادامه می‌دهید؟'
                : 'This session will be abandoned. Continue?'
              : fa
                ? 'جلسه با تمام ست‌های ثبت‌شده بسته می‌شود و امتیاز و رکوردها به‌روزرسانی می‌شوند.'
                : 'The session will be closed with logged sets. Points and records update.'}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setConfirm(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant={confirm === 'discard' ? 'danger' : 'primary'}
              className="flex-1"
              onClick={confirm === 'discard' ? doDiscard : doFinish}
            >
              {confirm === 'discard' ? (fa ? 'بله، لغو کن' : 'Yes, discard') : fa ? 'ثبت کن' : 'Finish'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
