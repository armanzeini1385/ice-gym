import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  BedDouble,
  Brain,
  Check,
  Droplets,
  Flame,
  HeartPulse,
  Moon,
  ShieldAlert,
  StretchHorizontal,
  Zap
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { recoveryLatest, recoveryScore } from '@/lib/selectors';
import { buildRecoveryAdvice } from '@/ai/engines/recovery';
import { dayKey, daysAgo, uid } from '@/lib/utils';
import { formatNumber } from '@/lib/format';
import type { RecoveryLog } from '@/types';
import { Badge, Button, Card, PageHeader, ProgressRing } from '@/components/ui';
import { cn } from '@/lib/utils';

const sliders = [
  { key: 'sleepQuality', label: 'sleepQuality', icon: <Moon className="size-3.5" /> },
  { key: 'energy', label: 'energy', icon: <Zap className="size-3.5" /> },
  { key: 'soreness', label: 'soreness', icon: <Activity className="size-3.5" /> },
  { key: 'stress', label: 'stress', icon: <Brain className="size-3.5" /> }
] as const;

type SliderKey = (typeof sliders)[number]['key'];

export default function Recovery() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const saveRecovery = useDatabase((s) => s.saveRecovery);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const latest = me ? recoveryLatest(db, me.id) : undefined;
  const logs = useMemo(
    () =>
      me
        ? db.recoveryLogs
            .filter((r) => r.userId === me.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [db.recoveryLogs, me]
  );

  const today = dayKey(new Date());
  const todayLog = logs.find((l) => l.date === today);
  const base = todayLog ?? latest;

  const [sleep, setSleep] = useState(base?.sleepHours ?? 7.5);
  const [values, setValues] = useState<Record<SliderKey, number>>({
    sleepQuality: base?.sleepQuality ?? 7,
    energy: base?.energy ?? 7,
    soreness: base?.soreness ?? 3,
    stress: base?.stress ?? 4
  });
  const [note, setNote] = useState(base?.note ?? '');

  if (!me) return null;

  const advice = buildRecoveryAdvice(base);
  const score = base ? recoveryScore(base) : 0;
  const scoreLabel =
    score >= 80 ? t('recovery.scoreExcellent') : score >= 60 ? t('recovery.scoreGood') : score >= 40 ? t('recovery.scoreFair') : t('recovery.scorePoor');
  const adviceText =
    score >= 80
      ? t('recovery.adviceExcellent')
      : score >= 60
        ? t('recovery.adviceGood')
        : score >= 40
          ? t('recovery.adviceFair')
          : t('recovery.advicePoor');

  const trend = Array.from({ length: 7 }).map((_, i) => {
    const date = dayKey(daysAgo(6 - i));
    const log = logs.find((l) => l.date === date);
    return {
      date,
      score: log ? recoveryScore(log) : 0,
      label: new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { weekday: 'short' }).format(new Date(date))
    };
  });

  const save = () => {
    const log: RecoveryLog = {
      id: todayLog?.id ?? uid('rc'),
      userId: me.id,
      date: today,
      sleepHours: sleep,
      sleepQuality: values.sleepQuality,
      energy: values.energy,
      soreness: values.soreness,
      stress: values.stress,
      note: note.trim() || undefined
    };
    saveRecovery(log);
    toast(t('recovery.saved'), 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t('recovery.title')} subtitle={t('recovery.subtitle')} />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4">
          <Card className="flex flex-col items-center gap-3 py-6">
            <ProgressRing
              value={score}
              size={150}
              stroke={10}
              tone={
                score >= 80
                  ? 'rgb(var(--teal))'
                  : score >= 60
                    ? 'rgb(var(--lime))'
                    : score >= 40
                      ? 'rgb(var(--warn))'
                      : 'rgb(var(--coral))'
              }
            >
              <div className="text-center">
                <p className="text-3xl font-extrabold">{formatNumber(score, fa)}</p>
                <p className="text-[10px] text-white/40">{t('recovery.score')}</p>
              </div>
            </ProgressRing>
            <Badge tone={score >= 80 ? 'teal' : score >= 60 ? 'lime' : score >= 40 ? 'muted' : 'coral'}>
              {scoreLabel}
            </Badge>
            <p className="max-w-xs text-center text-xs leading-6 text-white/55">{adviceText}</p>
            {!base && <p className="text-[11px] text-white/35">{t('recovery.noLogs')}</p>}
          </Card>

          <Card className="space-y-3">
            <p className="text-sm font-bold">{t('recovery.weeklyTrend')}</p>
            <div className="flex h-28 items-end justify-between gap-2">
              {trend.map((day) => (
                <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
                  <div className="relative flex h-20 w-full items-end overflow-hidden rounded-lg bg-white/5">
                    <div
                      className={cn(
                        'w-full rounded-lg transition-all',
                        day.score >= 80 ? 'bg-teal/70' : day.score >= 60 ? 'bg-lime/70' : day.score >= 40 ? 'bg-warn/60' : day.score > 0 ? 'bg-coral/60' : 'bg-white/10'
                      )}
                      style={{ height: `${Math.max(4, day.score)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-white/35">{day.label}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] leading-5 text-white/35">
              {fa
                ? 'امتیاز روزهایی که وضعیت ثبت نکرده‌اید صفر نمایش داده می‌شود؛ این عدد تشخیص پزشکی نیست.'
                : 'Days without a check-in show zero; this score is not a medical diagnosis.'}
            </p>
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{t('recovery.advice')}</p>
            <ul className="space-y-1.5 text-[11px] leading-5 text-white/60">
              {(fa ? advice.adviceFa : advice.adviceEn).map((item) => (
                <li key={item} className="flex gap-1.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-teal" /> {item}
                </li>
              ))}
            </ul>
            {advice.redFlag && (
              <div className="flex items-start gap-2 rounded-xl border border-coral/30 bg-coral/10 p-2.5 text-[11px] leading-5 text-coral">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                {fa
                  ? 'در یادداشت شما نشانه‌ای از درد یا آسیب دیده شد. لطفاً با پزشک یا فیزیوتراپیست مشورت کنید.'
                  : 'Your note mentions pain or injury. Please consult a doctor or physiotherapist.'}
              </div>
            )}
            <p className="rounded-lg bg-white/5 p-2 text-[10px] leading-5 text-white/35">{t('recovery.disclaimer')}</p>
          </Card>
        </div>

        <Card className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{todayLog ? t('recovery.today') : t('recovery.logToday')}</p>
            {todayLog && <Badge tone="teal">{t('recovery.saved')}</Badge>}
          </div>

          <div>
            <label className="flex items-center justify-between text-xs text-white/60">
              <span className="flex items-center gap-1.5"><BedDouble className="size-4 text-lime" /> {t('recovery.sleepHours')}</span>
              <span className="font-bold text-white">{formatNumber(sleep, fa)}</span>
            </label>
            <input
              type="range"
              min={3}
              max={12}
              step={0.5}
              value={sleep}
              onChange={(e) => setSleep(Number(e.target.value))}
              className="mt-2 w-full accent-lime"
            />
          </div>

          {sliders.map((slider) => (
            <div key={slider.key}>
              <label className="flex items-center justify-between text-xs text-white/60">
                <span className="flex items-center gap-1.5">{slider.icon} {t(`recovery.${slider.label}`)}</span>
                <span className="font-bold text-white">{formatNumber(values[slider.key], fa)}/۱۰</span>
              </label>
              <input
                type="range"
                min={1}
                max={10}
                value={values[slider.key]}
                onChange={(e) => setValues((v) => ({ ...v, [slider.key]: Number(e.target.value) }))}
                className="mt-2 w-full accent-teal"
              />
            </div>
          ))}

          <label className="block text-xs text-white/55">
            {t('recovery.note')}
            <textarea
              className="input mt-1 min-h-16 resize-y text-xs leading-6"
              placeholder={fa ? 'مثلاً: خواب خوب بود، کمی گرفتگی همسترینگ…' : 'e.g. slept well, slight hamstring tightness…'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          <Button className="w-full" onClick={save}>
            <Check className="size-4" /> {t('recovery.save')}
          </Button>

          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: <HeartPulse className="size-4" />, key: 'recoveryPlan', text: fa ? 'فعال' : 'Active' },
              { icon: <Droplets className="size-4" />, key: 'hydrate', text: fa ? '۲.۵ لیتر' : '2.5 L' },
              { icon: <StretchHorizontal className="size-4" />, key: 'mobility', text: fa ? '۱۰ دقیقه' : '10 min' }
            ].map((item) => (
              <div key={item.key} className="rounded-xl bg-white/5 p-2.5 text-center">
                <div className="mx-auto mb-1 grid size-8 place-items-center rounded-lg bg-teal/10 text-teal">{item.icon}</div>
                <p className="text-[10px] text-white/50">{t(`recovery.${item.key}`)}</p>
                <p className="text-[11px] font-bold text-white/80">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-warn/5 p-2.5 text-[10px] leading-5 text-warn/70">
            <Flame className="size-3.5 shrink-0" />
            {fa
              ? 'اگر دما، تپش قلب غیرعادی یا درد قفسه سینه دارید، تمرین را متوقف کنید و به پزشک مراجعه کنید.'
              : 'If you have fever, unusual heart rate or chest pain, stop training and seek medical care.'}
          </div>
        </Card>
      </div>
    </div>
  );
}
