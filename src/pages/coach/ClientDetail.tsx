import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Activity,
  ArrowRight,
  Check,
  CircleAlert,
  Download,
  MessageSquare,
  Send,
  ShieldAlert,
  Target,
  TrendingUp,
  X
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import {
  activePlanFor,
  adherencePct,
  computeMembershipStatus,
  latestMeasurement,
  measurementsAsc,
  membershipFor,
  recoveryLatest,
  recoveryScore,
  weightChange30d
} from '@/lib/selectors';
import { personalRecords, totalVolume } from '@/lib/gamification';
import { analyzeProgress } from '@/ai/engines/progress';
import { exerciseById } from '@/data/exercises';
import { downloadFile, uid } from '@/lib/utils';
import { formatNumber, formatPriceToman, toPersianDigits } from '@/lib/format';
import { Avatar, Badge, Button, Card, Modal, PageHeader, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function CoachClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const setPlanStatus = useDatabase((s) => s.setPlanStatus);
  const activatePlan = useDatabase((s) => s.activatePlan);
  const addCoachFeedback = useDatabase((s) => s.addCoachFeedback);

  const me = db.users.find((u) => u.id === db.currentUserId);
  const client = db.users.find((u) => u.id === id);
  const [tab, setTab] = useState<'overview' | 'plans' | 'progress' | 'feedback'>('overview');
  const [reviewPlanId, setReviewPlanId] = useState<string | null>(null);
  const [reviewMode, setReviewMode] = useState<'approve' | 'reject'>('approve');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackKind, setFeedbackKind] = useState<'general' | 'plan' | 'nutrition' | 'performance'>('general');

  if (!me || !client) {
    return (
      <Card className="py-12 text-center text-sm text-white/40">
        {t('coach.noClients')}
        <div className="mt-3">
          <Button size="sm" variant="outline" onClick={() => navigate('/coach/clients')}>
            {t('coach.clientList')}
          </Button>
        </div>
      </Card>
    );
  }

  if (client.coachId !== me.id && me.role !== 'admin') {
    return (
      <Card className="flex flex-col items-center gap-2 py-12 text-center text-sm text-white/40">
        <ShieldAlert className="size-7 text-coral" />
        {fa ? 'این ورزشکار زیرنظر شما نیست و دسترسی به پرونده او مجاز نیست.' : 'This athlete is not under your supervision; access is denied.'}
        <Link to="/coach/clients"><Button size="sm" variant="outline">{t('coach.clientList')}</Button></Link>
      </Card>
    );
  }

  const profile = db.athleteProfiles.find((p) => p.userId === client.id);
  const membership = membershipFor(db, client.id);
  const status = membership ? computeMembershipStatus(membership) : 'expired';
  const plan = activePlanFor(db, client.id);
  const sessions = db.sessions
    .filter((s) => s.userId === client.id && s.status === 'completed')
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const plans = db.plans.filter((p) => p.userId === client.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pending = plans.filter((p) => p.status === 'pending_review');
  const feedbacks = db.coachFeedback
    .filter((f) => f.memberId === client.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const measurements = measurementsAsc(db, client.id);
  const latest = latestMeasurement(db, client.id);
  const weightChange = weightChange30d(db, client.id);
  const adherence = adherencePct(db, client.id, 14);
  const recovery = recoveryLatest(db, client.id);
  const records = [...personalRecords(db, client.id).entries()];

  const chart = measurements.map((m) => ({
    date: new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { month: 'short', day: 'numeric' }).format(new Date(m.date)),
    weight: m.weightKg
  }));

  const openReview = (planId: string, mode: 'approve' | 'reject') => {
    setReviewPlanId(planId);
    setReviewMode(mode);
    setNote('');
  };

  const submitReview = () => {
    if (!reviewPlanId) return;
    if (reviewMode === 'approve') {
      setPlanStatus(reviewPlanId, 'approved', me.id, note.trim() || undefined);
      activatePlan(reviewPlanId, me.id, note.trim() || undefined);
      toast(t('coach.planApproved'), 'success');
      if (note.trim()) {
        addCoachFeedback({ id: uid('cf'), coachId: me.id, memberId: client.id, textFa: note.trim(), at: new Date().toISOString(), kind: 'plan' });
      }
    } else {
      if (!note.trim()) {
        toast(t('coach.rejectReason'), 'error');
        return;
      }
      setPlanStatus(reviewPlanId, 'draft', me.id, note.trim());
      addCoachFeedback({ id: uid('cf'), coachId: me.id, memberId: client.id, textFa: note.trim(), at: new Date().toISOString(), kind: 'plan' });
      toast(t('coach.planRejected'), 'success');
    }
    setReviewPlanId(null);
    setNote('');
  };

  const sendFeedback = () => {
    if (!feedback.trim()) return;
    addCoachFeedback({
      id: uid('cf'),
      coachId: me.id,
      memberId: client.id,
      textFa: feedback.trim(),
      at: new Date().toISOString(),
      kind: feedbackKind
    });
    setFeedback('');
    toast(t('coach.feedbackSaved'), 'success');
  };

  const downloadReport = () => {
    if (!profile) return;
    const report = analyzeProgress(profile, sessions, measurements, adherence);
    const lines = [
      `${fa ? 'گزارش شاگرد' : 'Client report'} — ${fa ? client.nameFa : client.nameEn}`,
      `${fa ? 'تاریخ' : 'Date'}: ${new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'full' }).format(new Date())}`,
      '',
      fa ? report.summaryFa : report.summaryEn,
      '',
      `${fa ? 'پایبندی' : 'Adherence'}: ${toPersianDigits(String(adherence), fa)}${fa ? '٪' : '%'}`,
      `${fa ? 'جلسات کل' : 'Total sessions'}: ${formatNumber(sessions.length, fa)}`,
      `${fa ? 'حجم کل' : 'Total volume'}: ${formatNumber(Math.round(totalVolume(db, client.id)), fa)} ${fa ? 'کیلوگرم' : 'kg'}`,
      `${fa ? 'تغییر وزن ۳۰ روز' : 'Weight change (30d)'}: ${formatNumber(weightChange, fa)} ${fa ? 'کیلوگرم' : 'kg'}`,
      recovery ? `${fa ? 'ریکاوری امروز' : 'Recovery today'}: ${formatNumber(recoveryScore(recovery), fa)}/${formatNumber(100, fa)}` : '',
      '',
      `${fa ? 'توصیه‌ها' : 'Recommendations'}:`,
      ...(fa ? report.recommendationsFa : report.recommendationsEn).map((r) => `- ${r}`)
    ].filter((line) => line !== '');
    downloadFile(`keivan-client-${client.id}-${new Date().toISOString().slice(0, 10)}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
    toast(t('progress.reportGenerated'), 'success');
  };

  const tabs = [
    ['overview', t('coach.overview')],
    ['plans', t('coach.plansTab')],
    ['progress', t('coach.progressTab')],
    ['feedback', t('coach.feedbackTab')]
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/coach/clients" className="flex items-center gap-1 text-xs text-white/40 hover:text-lime">
          <ArrowRight className="size-3.5" /> {t('coach.clientList')}
        </Link>
        <Button size="sm" variant="outline" onClick={downloadReport}>
          <Download className="size-4" /> {t('coach.downloadClientReport')}
        </Button>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar name={fa ? client.nameFa : client.nameEn} size={56} />
            <div>
              <h1 className="text-lg font-extrabold">{fa ? client.nameFa : client.nameEn}</h1>
              <p className="mt-0.5 text-[11px] text-white/40" dir="ltr">{client.email} · {client.phone}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone={status === 'active' ? 'teal' : status === 'expiring' ? 'amber' : 'coral'}>
                  {status === 'active' ? t('membership.active') : status === 'expiring' ? t('membership.expiring') : t('membership.expired')}
                </Badge>
                {pending.length > 0 && <Badge tone="lime">{pending.length} {t('coach.pendingReviewBadge')}</Badge>}
                {recovery && <Badge tone="neutral">{t('recovery.score')}: {formatNumber(recoveryScore(recovery), fa)}</Badge>}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              [t('coach.sessionsDone'), formatNumber(sessions.length, fa)],
              [t('coach.adherence'), `${formatNumber(adherence, fa)}٪`],
              [t('coach.totalVolume'), formatNumber(Math.round(totalVolume(db, client.id)), fa)]
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl bg-white/5 px-3 py-2">
                <p className="text-sm font-extrabold text-lime">{value}</p>
                <p className="text-[9px] text-white/35">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'shrink-0 rounded-lg px-3 py-1.5 text-[11px]',
                tab === key ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {tab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <Card className="space-y-3">
            <p className="text-sm font-bold">{t('coach.overview')}</p>
            {profile ? (
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                {[
                  [t('profile.age'), formatNumber(profile.age, fa)],
                  [t('profile.height'), `${formatNumber(profile.heightCm, fa)} ${fa ? 'سانتی‌متر' : 'cm'}`],
                  [t('profile.weight'), `${formatNumber(latest?.weightKg ?? profile.weightKg, fa)} ${fa ? 'کیلوگرم' : 'kg'}`],
                  [t('profile.targetWeight'), `${formatNumber(profile.targetWeightKg, fa)} ${fa ? 'کیلوگرم' : 'kg'}`],
                  [t('profile.goal'), t(`profile.${profile.goal === 'fat_loss' ? 'goalFatLoss' : profile.goal === 'muscle_gain' ? 'goalMuscle' : profile.goal === 'strength' ? 'goalStrength' : profile.goal === 'endurance' ? 'goalEndurance' : 'goalGeneral'}`)],
                  [t('profile.experience'), t(`profile.exp${profile.experience.charAt(0).toUpperCase()}${profile.experience.slice(1)}`)]
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-lg bg-white/5 px-2.5 py-1.5">
                    <p className="text-[9px] text-white/30">{label}</p>
                    <p className="mt-0.5 text-white/65">{value}</p>
                  </div>
                ))}
                <div className="col-span-2 rounded-lg bg-white/5 px-2.5 py-1.5">
                  <p className="text-[9px] text-white/30">{t('profile.limitations')}</p>
                  <p className="mt-0.5 text-white/65">
                    {profile.limitations.length ? profile.limitations.join('، ') : (fa ? 'ندارد' : 'None')}
                  </p>
                </div>
                <div className="col-span-2 rounded-lg bg-white/5 px-2.5 py-1.5">
                  <p className="text-[9px] text-white/30">{t('profile.notes')}</p>
                  <p className="mt-0.5 leading-5 text-white/65">{profile.notesFa || '—'}</p>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-white/35">{t('progress.noData')}</p>
            )}
            <div className="rounded-xl border border-white/10 p-2.5">
              <p className="text-[11px] font-bold text-white/55">{t('membership.currentPlan')}</p>
              {membership ? (
                <p className="mt-1 text-[11px] text-white/45">
                  {formatPriceToman(membership.price, fa)} · {t('membership.expires')}:{' '}
                  {new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'medium' }).format(new Date(membership.endAt))}
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-coral">{t('membership.expired')}</p>
              )}
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">{t('coach.upcoming')}</p>
                <Badge tone={pending.length ? 'lime' : 'muted'}>{formatNumber(pending.length, fa)}</Badge>
              </div>
              {pending.length === 0 ? (
                <p className="py-2 text-center text-[11px] text-white/35">{t('coach.noPending')}</p>
              ) : (
                pending.map((item) => (
                  <div key={item.id} className="rounded-lg bg-white/5 p-2.5">
                    <p className="text-[11px] font-bold">{fa ? item.titleFa : item.titleEn}</p>
                    <p className="mt-0.5 text-[10px] text-white/35">{formatNumber(item.days.length, fa)} {fa ? 'روز' : 'days'} · {new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'medium' }).format(new Date(item.createdAt))}</p>
                    <div className="mt-1.5 flex gap-1.5">
                      <Button size="sm" className="flex-1" onClick={() => openReview(item.id, 'approve')}>
                        <Check className="size-3.5" /> {t('coach.approvePlan')}
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => openReview(item.id, 'reject')}>
                        <X className="size-3.5" /> {t('coach.rejectPlan')}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </Card>

            <Card className="space-y-2">
              <p className="text-sm font-bold">{t('coach.lastSession')}</p>
              {sessions.slice(0, 3).map((session) => (
                <div key={session.id} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[11px]">
                  <span className="text-white/55">
                    {new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'medium' }).format(new Date(session.startedAt))}
                  </span>
                  <span className="text-white/35">
                    {formatNumber(Math.round(session.entries.reduce((a, e) => a + e.weightKg * e.reps, 0)), fa)} {fa ? 'کیلوگرم' : 'kg'} ·{' '}
                    {formatNumber(session.entries.length, fa)} {t('workouts.sets')}
                  </span>
                </div>
              ))}
              {sessions.length === 0 && <p className="py-2 text-center text-[11px] text-white/35">{t('progress.noData')}</p>}
            </Card>
          </div>
        </div>
      )}

      {tab === 'plans' && (
        <div className="space-y-3">
          {plans.length === 0 && <Card className="py-10 text-center text-sm text-white/35">{t('workouts.empty')}</Card>}
          {plans.map((item) => (
            <Card key={item.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{fa ? item.titleFa : item.titleEn}</p>
                  <p className="mt-0.5 text-[10px] text-white/35">
                    {formatNumber(item.days.length, fa)} {fa ? 'روز' : 'days'} · {item.createdBy === 'ai' ? t('workouts.aiGenerated') : t('workouts.createdByCoach')} ·{' '}
                    {new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'medium' }).format(new Date(item.createdAt))}
                  </p>
                </div>
                <Badge tone={item.status === 'active' ? 'lime' : item.status === 'pending_review' ? 'amber' : item.status === 'archived' ? 'muted' : 'teal'}>
                  {t(`workouts.${item.status === 'pending_review' ? 'pending' : item.status}`)}
                </Badge>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {item.days.map((dayItem) => (
                  <div key={dayItem.id} className="rounded-lg bg-white/[0.03] p-2">
                    <p className="text-[11px] font-bold text-white/60">{fa ? dayItem.labelFa : dayItem.labelEn} · {fa ? dayItem.focusFa : dayItem.focusEn}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {dayItem.exercises.map((exercise, index) => {
                        const info = exerciseById(exercise.exerciseId);
                        return (
                          <span key={`${exercise.exerciseId}-${index}`} className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] text-white/40">
                            {info ? (fa ? info.nameFa : info.nameEn) : exercise.exerciseId} {formatNumber(exercise.sets, fa)}×{toPersianDigits(exercise.reps, fa)}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              {item.coachNoteFa && (
                <p className="rounded-lg bg-teal/10 p-2 text-[10px] text-teal">{t('workouts.coachNote')}: {item.coachNoteFa}</p>
              )}
              {item.status === 'pending_review' && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => openReview(item.id, 'approve')}>
                    <Check className="size-3.5" /> {t('coach.approvePlan')}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openReview(item.id, 'reject')}>
                    <X className="size-3.5" /> {t('coach.rejectPlan')}
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {tab === 'progress' && (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">{t('progress.chartWeight')}</p>
              <Badge tone={weightChange > 0 ? 'teal' : 'muted'}>
                <TrendingUp className="size-3" /> {weightChange > 0 ? '+' : ''}{formatNumber(weightChange, fa)} {fa ? 'کیلوگرم' : 'kg'}
              </Badge>
            </div>
            {chart.length > 1 ? (
              <div className="h-60" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chart} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ background: 'rgb(var(--surface-1))', border: '1px solid rgb(var(--line) / 0.12)', borderRadius: 14, fontSize: 11, boxShadow: 'var(--float-shadow)' }} />
                    <Line type="monotone" dataKey="weight" stroke="rgb(var(--lime))" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-12 text-center text-[11px] text-white/35">{t('progress.noData')}</p>
            )}
          </Card>

          <div className="space-y-4">
            <Card className="space-y-2">
              <p className="text-sm font-bold">{t('progress.prs')}</p>
              {records.length === 0 ? (
                <p className="py-2 text-center text-[11px] text-white/35">{t('progress.noRecordYet')}</p>
              ) : (
                records.slice(0, 6).map(([exerciseId, record]) => {
                  const info = exerciseById(exerciseId);
                  return (
                    <div key={exerciseId} className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px]">
                      <span className="text-white/55">{info ? (fa ? info.nameFa : info.nameEn) : exerciseId}</span>
                      <span className="font-bold text-lime">{formatNumber(record.max, fa)} {fa ? 'کیلوگرم' : 'kg'}</span>
                    </div>
                  );
                })
              )}
            </Card>
            <Card className="space-y-2">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <Target className="size-4 text-teal" /> {t('coach.performance')}
              </p>
              <div className="flex items-center justify-between text-[11px] text-white/45">
                <span>{t('coach.completionRate')}</span>
                <span className="text-white/70">{formatNumber(sessions.filter((s) => s.status === 'completed').length, fa)}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-white/45">
                <span>{t('coach.avgAdherence')}</span>
                <span className="text-white/70">{formatNumber(adherence, fa)}٪</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-white/45">
                <span>{t('recovery.score')}</span>
                <span className="text-white/70">{recovery ? formatNumber(recoveryScore(recovery), fa) : '—'}</span>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'feedback' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <Card className="space-y-3">
            <p className="text-sm font-bold">{t('coach.addFeedback')}</p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['general', t('coach.feedback')],
                  ['plan', t('coach.plansTab')],
                  ['nutrition', t('nutrition.title')],
                  ['performance', t('coach.performance')]
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFeedbackKind(key)}
                  className={cn('rounded-lg px-2 py-1 text-[10px]', feedbackKind === key ? 'bg-teal/20 text-teal' : 'bg-white/5 text-white/45')}
                >
                  {label}
                </button>
              ))}
            </div>
            <Textarea
              rows={4}
              placeholder={t('coach.feedbackPlaceholder')}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
            <Button className="w-full" onClick={sendFeedback} disabled={!feedback.trim()}>
              <Send className="size-4" /> {t('coach.send')}
            </Button>
            <p className="text-[10px] leading-5 text-white/30">
              {fa ? 'بازخورد به‌صورت اعلان برای ورزشکار ارسال می‌شود.' : 'Feedback is delivered to the athlete as a notification.'}
            </p>
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-bold">{t('coach.feedbackTab')}</p>
            {feedbacks.length === 0 ? (
              <p className="py-4 text-center text-[11px] text-white/35">{t('coach.noFeedback')}</p>
            ) : (
              feedbacks.map((item) => (
                <div key={item.id} className="rounded-xl bg-white/[0.03] p-2.5">
                  <div className="flex items-center justify-between text-[9px] text-white/30">
                    <span>{t(`coach.${item.kind === 'general' ? 'feedback' : item.kind === 'plan' ? 'plansTab' : item.kind === 'nutrition' ? 'feedbackTab' : 'performance'}`)}</span>
                    <span>{new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-US', { dateStyle: 'short' }).format(new Date(item.at))}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-white/60">{item.textFa}</p>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      <Modal
        open={Boolean(reviewPlanId)}
        onClose={() => setReviewPlanId(null)}
        title={reviewMode === 'approve' ? t('coach.approvePlan') : t('coach.rejectPlan')}
      >
        <div className="space-y-4">
          <p className="text-xs leading-6 text-white/60">
            {reviewMode === 'approve' ? t('coach.confirmApprove') : t('coach.rejectReason')}
          </p>
          <label className="block text-xs text-white/55">
            {reviewMode === 'approve' ? t('coach.planNote') : t('coach.rejectReason')}
            <Textarea rows={3} className="mt-1" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {reviewMode === 'reject' && !note.trim() && (
            <p className="flex items-center gap-1.5 text-[10px] text-warn/70">
              <CircleAlert className="size-3.5" /> {fa ? 'دلیل رد برای ورزشکار ارسال می‌شود.' : 'The rejection reason is sent to the athlete.'}
            </p>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setReviewPlanId(null)}>{t('common.cancel')}</Button>
            <Button
              variant={reviewMode === 'approve' ? 'primary' : 'danger'}
              className="flex-1"
              onClick={submitReview}
            >
              {reviewMode === 'approve' ? <Check className="size-4" /> : <X className="size-4" />}
              {reviewMode === 'approve' ? t('workouts.approve') : t('workouts.reject')}
            </Button>
          </div>
        </div>
      </Modal>

      <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-2 text-[10px] text-white/35">
        <Activity className="size-3.5 text-lime" />
        {fa
          ? 'این پرونده فقط برای مربی اختصاصی ورزشکار قابل مشاهده است؛ داده‌های بدنی و پزشکی خصوصی‌اند.'
          : 'This record is visible only to the assigned coach; body and medical data stay private.'}
        <MessageSquare className="mr-auto size-3.5 text-white/20" />
      </div>
    </div>
  );
}
