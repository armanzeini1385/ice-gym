import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Apple,
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronLeft,
  Droplets,
  Dumbbell,
  Flame,
  MessageCircle,
  Moon,
  PlayCircle,
  ScanLine,
  Sparkles,
  Trophy,
  Users,
  Video,
  Zap
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Avatar, Badge, Button, Card, ProgressRing, StatCard } from '@/components/ui';
import { useDatabase } from '@/stores/database';
import {
  activeNutritionPlan,
  activePlanFor,
  activeSession,
  completedSessions,
  currentUser,
  latestMeasurement,
  memberDashboardStats,
  nextPlanDays,
  notificationsFor,
  nutritionTotalsForDate,
  recoveryLatest,
  recoveryScore,
  nextReservation,
  todaysPlanDay,
  userById,
  waterCups
} from '@/lib/selectors';
import { calcTargets } from '@/ai/engines/nutrition';
import { formatDate, formatNumber, formatPriceToman, formatSeconds, jalaliWeekday, toPersianDigits } from '@/lib/format';
import { dayKey, daysAgo, relativeTime } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { useUi } from '@/stores/ui';
import { currentLanguage } from '@/i18n';
import { sessionVolume } from '@/lib/selectors';

export default function MemberDashboard() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const checkIn = useDatabase((s) => s.checkInMember);
  const addWater = useDatabase((s) => s.addWater);

  if (!me) return null;
  const profile = db.athleteProfiles.find((p) => p.userId === me.id);
  const plan = activePlanFor(db, me.id);
  const todayDay = todaysPlanDay(plan);
  const session = activeSession(db, me.id);
  const stats = memberDashboardStats(db, me.id);
  const nutritionPlan = activeNutritionPlan(db, me.id);
  const targets = nutritionPlan
    ? { kcal: nutritionPlan.kcal, protein: nutritionPlan.protein, carbs: nutritionPlan.carbs, fat: nutritionPlan.fat }
    : profile
      ? calcTargets(profile)
      : { kcal: 2200, protein: 150, carbs: 240, fat: 70 };
  const totals = nutritionTotalsForDate(db, me.id);
  const cups = waterCups(db, me.id);
  const measurement = latestMeasurement(db, me.id);
  const coach = userById(db, me.coachId);
  const coachNote = db.coachFeedback.find((f) => f.memberId === me.id);
  const nextBooking = nextReservation(db, me.id);
  const nextService = nextBooking ? db.services.find((s) => s.id === nextBooking.serviceId) : undefined;
  const nextSpace = nextBooking ? db.spaces.find((s) => s.id === nextBooking.spaceId) : undefined;
  const recent = completedSessions(db, me.id).slice(0, 4);
  const badges = db.userAchievements
    .filter((ua) => ua.userId === me.id)
    .slice(-3)
    .map((ua) => db.achievements.find((a) => a.id === ua.achievementId))
    .filter(Boolean);
  const notifications = notificationsFor(db, me.id).slice(0, 3);
  const todayAttendance = db.attendance.find(
    (a) => a.userId === me.id && dayKey(new Date(a.at)) === dayKey(new Date())
  );

  const chartData = Array.from({ length: 7 }, (_, i) => {
    const date = daysAgo(6 - i);
    const sessions = db.sessions.filter(
      (s) =>
        s.userId === me.id &&
        s.status === 'completed' &&
        dayKey(new Date(s.startedAt)) === dayKey(date)
    );
    return {
      day: jalaliWeekday(date, lang).slice(0, 3),
      volume: sessions.reduce((sum, s) => sum + sessionVolume(s), 0)
    };
  });

  const nextDay = todayDay ? undefined : nextPlanDays(plan, new Date())[0];
  const sessionToday = db.sessions.find(
    (s) => s.userId === me.id && s.status === 'completed' && dayKey(new Date(s.startedAt)) === dayKey(new Date())
  );

  const weekWindow = Array.from({ length: 7 }, (_, index) => {
    const date = daysAgo(6 - index);
    const active = dayKey(date) === dayKey(new Date());
    return {
      key: dayKey(date),
      weekday: jalaliWeekday(date, lang),
      dayNum: new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { day: 'numeric' }).format(date),
      active,
      volume: chartData[index]?.volume ?? 0
    };
  });
  const weekTotal = chartData.reduce((sum, item) => sum + item.volume, 0);

  const quickActions = [
    { to: '/app/ai', label: lang === 'fa' ? 'مربی هوشمند' : 'AI coach', icon: Sparkles },
    { to: '/app/scanner', label: lang === 'fa' ? 'اسکنر غذا' : 'Food scanner', icon: ScanLine },
    { to: '/app/booking', label: lang === 'fa' ? 'رزرو خدمات' : 'Book a service', icon: CalendarDays },
    { to: '/app/progress', label: lang === 'fa' ? 'پیشرفت بدن' : 'Body progress', icon: Flame },
    { to: '/app/community', label: lang === 'fa' ? 'انجمن' : 'Community', icon: Users },
    { to: '/app/video', label: lang === 'fa' ? 'ویدیو به تمرین' : 'Video to workout', icon: Video }
  ];

  return (
    <div className="space-y-5">
      <section className="surface relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -end-24 -top-28 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />
        <div className="pointer-events-none absolute -start-16 bottom-0 h-40 w-40 rounded-full bg-teal/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <Avatar name={me.nameFa} size={52} />
            <div className="min-w-0">
              <p className="eyebrow">{jalaliWeekday(new Date(), lang)} · {formatDate(new Date().toISOString(), lang)}</p>
              <h1 className="mt-1 truncate text-[1.55rem] font-extrabold leading-tight tracking-tight sm:text-3xl">
                {t('member.greeting')}{lang === 'fa' ? '، ' : ', '}{lang === 'fa' ? me.nameFa.split(' ')[0] : me.nameEn.split(' ')[0]} 👋
              </h1>
              <p className="mt-1 text-xs text-white/45 sm:text-sm">{t('member.greetingSub')}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={todayAttendance ? 'lime' : 'neutral'}>
              <Check size={12} /> {todayAttendance ? t('member.checkedIn') : lang === 'fa' ? 'حضور امروز ثبت نشده' : 'Not checked in today'}
            </Badge>
            <Button
              size="sm"
              variant={todayAttendance ? 'outline' : 'teal'}
              disabled={Boolean(todayAttendance)}
              onClick={() => {
                checkIn(me.id, me.id);
                toast(t('member.checkedIn'));
              }}
            >
              {t('member.checkin')}
            </Button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
        <StatCard
          label={t('member.weeklyVolume')}
          value={`${formatNumber(stats.week.volume, lang)} ${lang === 'fa' ? 'ک‌گ' : 'kg'}`}
          hint={`${formatNumber(stats.week.count, lang)} ${lang === 'fa' ? 'جلسه این هفته' : 'sessions this week'}`}
          icon={<Dumbbell size={18} />}
          tone="lime"
        />
        <StatCard
          label={t('member.caloriesToday')}
          value={formatNumber(Math.round(totals.kcal), lang)}
          hint={`${lang === 'fa' ? 'هدف' : 'Target'} ${formatNumber(targets.kcal, lang)} ${t('common.kcal')}`}
          icon={<Apple size={18} />}
          tone="teal"
        />
        <StatCard
          label={t('member.streakDays')}
          value={formatNumber(stats.streak, lang)}
          hint={lang === 'fa' ? 'فعالیت پیوسته' : 'consecutive active days'}
          icon={<Zap size={18} />}
          tone="amber"
        />
        <StatCard
          label={t('member.recoveryScore')}
          value={formatNumber(stats.recovery, lang)}
          hint={`${lang === 'fa' ? 'سطح' : 'Level'} ${formatNumber(stats.level.level, lang)}`}
          icon={<Moon size={18} />}
          tone="deep"
        />
      </section>

      <section className="surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3 sm:justify-start">
          <div>
            <p className="eyebrow">{lang === 'fa' ? 'این هفته' : 'This week'}</p>
            <p className="mt-1 text-sm font-bold">{lang === 'fa' ? 'ریتم تمرین روزانه' : 'Daily training rhythm'}</p>
          </div>
          <span className="rounded-full border border-lime/25 bg-lime/10 px-2.5 py-1 text-[10px] font-semibold text-lime sm:hidden">
            {formatNumber(weekTotal, lang)} {lang === 'fa' ? 'کیلوگرم' : 'kg'}
          </span>
        </div>
        <div className="flex items-start justify-between gap-1.5 sm:justify-end sm:gap-3">
          {weekWindow.map((day) => (
            <div key={day.key} className="flex min-w-0 flex-col items-center gap-1.5">
              <span className="truncate text-[9px] text-white/35">{day.weekday}</span>
              <span className="week-chip" data-active={day.active} aria-current={day.active ? 'date' : undefined}>
                {day.dayNum}
              </span>
              <span className={cn('h-1 w-1 rounded-full', day.volume > 0 ? 'bg-lime' : 'bg-white/10')} />
            </div>
          ))}
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          <span className="eyebrow text-white/30">{lang === 'fa' ? 'حجم هفته' : 'Week volume'}</span>
          <span className="display-num text-lg font-extrabold text-lime">{formatNumber(weekTotal, lang)}</span>
        </div>
      </section>

      {session ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-teal/25 bg-teal/[0.06] px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-teal/15 p-2 text-teal"><PlayCircle size={18} /></span>
            <div>
              <p className="text-sm font-bold">{t('member.resumeBanner')}</p>
              <p className="text-[11px] text-white/45">{t('member.resumeBannerDesc')}</p>
            </div>
          </div>
          <Link to={`/app/player/${session.id}`}>
            <Button size="sm" variant="teal">{t('member.resumeWorkout')} <ArrowLeft size={14} /></Button>
          </Link>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <div className="lime-card relative overflow-hidden rounded-[1.75rem] p-5 sm:p-6">
            <div className="pointer-events-none absolute -end-12 -top-16 h-48 w-48 rounded-full bg-white/30 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-ink/55">{t('member.todayWorkout')}</p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight">
                  {todayDay ? (lang === 'fa' ? todayDay.labelFa : todayDay.labelEn) : t('member.restDay')}
                </h2>
                {todayDay ? (
                  <p className="mt-1 text-xs font-medium text-brand-ink/60">{lang === 'fa' ? todayDay.focusFa : todayDay.focusEn}</p>
                ) : null}
              </div>
              <span className="shrink-0 rounded-full bg-brand-ink/10 px-3 py-1 text-[10px] font-bold">
                {plan ? (plan.status === 'active' ? t('member.activePlan') : t('workouts.pending')) : t('member.noPlan')}
              </span>
            </div>

            {todayDay ? (
              <>
                <div className="relative mt-4 space-y-1.5">
                  {todayDay.exercises.slice(0, 4).map((pe) => {
                    const exercise = db.exercises.find((e) => e.id === pe.exerciseId);
                    return (
                      <div
                        key={pe.exerciseId + pe.sets}
                        className="flex items-center justify-between gap-3 rounded-xl bg-brand-ink/[0.07] px-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="rounded-lg bg-brand-ink/10 p-1.5"><Dumbbell size={14} /></span>
                          <span className="truncate text-xs font-semibold">
                            {exercise ? (lang === 'fa' ? exercise.nameFa : exercise.nameEn) : pe.exerciseId}
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-brand-ink/60">
                          {formatNumber(pe.sets, lang)} × {pe.reps}
                        </span>
                      </div>
                    );
                  })}
                  {todayDay.exercises.length > 4 ? (
                    <p className="ps-1 text-[10px] text-brand-ink/50">
                      +{formatNumber(todayDay.exercises.length - 4, lang)} {t('member.exercises')}
                    </p>
                  ) : null}
                </div>
                <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[10px] font-medium text-brand-ink/60">
                    <span>{t('member.estimatedTime')}: {formatNumber(todayDay.exercises.length * 9, lang)} {t('common.minutes')}</span>
                    <span>·</span>
                    <span>{formatNumber(todayDay.exercises.length, lang)} {t('member.exercises')}</span>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to="/app/plan"
                      className="btn-base h-9 border border-brand-ink/20 px-3.5 text-xs text-brand-ink hover:bg-brand-ink/10"
                    >
                      {t('member.viewPlan')}
                    </Link>
                    <Link
                      to={sessionToday ? `/app/player?s=${sessionToday.id}` : '/app/player'}
                      aria-disabled={!plan || plan.status !== 'active'}
                      onClick={(event) => {
                        if (!plan || plan.status !== 'active') event.preventDefault();
                      }}
                      className={cn(
                        'btn-base h-9 gap-2 px-3.5 text-xs',
                        plan?.status === 'active'
                          ? 'bg-brand-ink text-brand-paper shadow-lift hover:bg-brand-charcoal'
                          : 'pointer-events-none bg-brand-ink/25 text-brand-ink/45'
                      )}
                    >
                      <PlayCircle size={15} /> {sessionToday ? (lang === 'fa' ? 'مشاهده جلسه' : 'View session') : t('member.startWorkout')}
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <div className="relative mt-4">
                <p className="text-xs font-medium leading-6 text-brand-ink/60">
                  {plan
                    ? lang === 'fa'
                      ? `روز بعدی: ${nextDay ? nextDay.labelFa : '—'} — ${nextDay ? nextDay.focusFa : ''}`
                      : `Next day: ${nextDay?.labelEn ?? '—'} — ${nextDay?.focusEn ?? ''}`
                    : t('member.noPlanDesc')}
                </p>
                <div className="mt-4 flex gap-2">
                  {plan ? (
                    <Link
                      to="/app/plan"
                      className="btn-base h-9 border border-brand-ink/20 px-3.5 text-xs text-brand-ink hover:bg-brand-ink/10"
                    >
                      {t('member.viewPlan')}
                    </Link>
                  ) : (
                    <Link
                      to="/app/plan"
                      className="btn-base h-9 gap-2 bg-brand-ink px-3.5 text-xs text-brand-paper hover:bg-brand-charcoal"
                    >
                      <Sparkles size={14} /> {t('member.createWithAI')}
                    </Link>
                  )}
                  <Link to="/app/recovery" className="btn-base h-9 px-3.5 text-xs text-brand-ink hover:bg-brand-ink/10">
                    {t('nav.recovery')}
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Card>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{lang === 'fa' ? 'حجم تمرین ۷ روز اخیر' : '7-day training volume'}</h3>
              <Badge tone="teal">{lang === 'fa' ? 'کیلوگرم' : 'kg'}</Badge>
            </div>
            <div className="mt-3 h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--lime))" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="rgb(var(--lime))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--chart-axis)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'rgb(var(--surface-1))',
                      border: '1px solid rgb(var(--line) / 0.12)',
                      borderRadius: 14,
                      fontSize: 11,
                      boxShadow: 'var(--float-shadow)'
                    }}
                    labelStyle={{ color: 'rgb(var(--white) / 0.6)' }}
                    formatter={(value: number) => [`${formatNumber(value, lang)} ${lang === 'fa' ? 'کیلوگرم' : 'kg'}`, lang === 'fa' ? 'حجم' : 'Volume']}
                  />
                  <Area type="monotone" dataKey="volume" stroke="rgb(var(--lime))" strokeWidth={2.4} fill="url(#volumeFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold">{t('member.quickActions')}</h3>
              <Link to="/app/ai" className="text-[11px] text-lime hover:underline">{t('common.viewAll')}</Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {quickActions.map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="surface-soft surface-lift flex items-center gap-2.5 p-3 text-xs font-medium text-white/70"
                >
                  <span className="rounded-xl bg-lime/10 p-2 text-lime"><action.icon size={15} /></span>
                  {action.label}
                  <ChevronLeft size={13} className="ms-auto text-white/20 rtl:hidden" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{lang === 'fa' ? 'سطح و امتیاز' : 'Level and points'}</h3>
              <Badge tone="lime">{lang === 'fa' ? 'سطح' : 'Lv.'} {formatNumber(stats.level.level, lang)}</Badge>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <ProgressRing value={stats.level.progressPct} size={98}>
                <span className="text-xl font-extrabold text-lime">{formatNumber(stats.level.points, lang)}</span>
                <span className="text-[9px] text-white/35">{t('common.points')}</span>
              </ProgressRing>
              <div className="flex-1 space-y-2">
                <p className="text-xs text-white/50">
                  {stats.level.nextAt
                    ? lang === 'fa'
                      ? `${formatNumber(stats.level.nextAt - stats.level.points, lang)} امتیاز تا سطح بعدی`
                      : `${formatNumber(stats.level.nextAt - stats.level.points, lang)} points to next level`
                    : lang === 'fa'
                      ? 'به بالاترین سطح رسیده‌اید'
                      : 'Top level reached'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {badges.length ? (
                    badges.map((badge) => (
                      <span key={badge!.id} className="chip text-[10px]"><Trophy size={11} className="text-lime" /> {lang === 'fa' ? badge!.titleFa : badge!.titleEn}</span>
                    ))
                  ) : (
                    <span className="text-[10px] text-white/30">{lang === 'fa' ? 'هنوز نشانی نگرفته‌اید' : 'No badges yet'}</span>
                  )}
                </div>
                <Link to="/app/rewards" className="inline-block text-[11px] text-lime hover:underline">{lang === 'fa' ? 'همه دستاوردها' : 'All achievements'}</Link>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{t('member.caloriesToday')}</h3>
              <Link to="/app/nutrition" className="text-[11px] text-teal hover:underline">{t('nav.nutrition')}</Link>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <ProgressRing value={(totals.kcal / targets.kcal) * 100} size={92} tone="rgb(var(--teal))">
                <span className="text-base font-extrabold text-teal">{formatNumber(Math.round(totals.kcal), lang)}</span>
                <span className="text-[9px] text-white/35">/ {formatNumber(targets.kcal, lang)}</span>
              </ProgressRing>
              <div className="flex-1 space-y-2 text-[11px]">
                {[
                  { label: t('common.protein'), value: totals.protein, target: targets.protein, color: 'bg-lime' },
                  { label: t('common.carbs'), value: totals.carbs, target: targets.carbs, color: 'bg-teal' },
                  { label: t('common.fat'), value: totals.fat, target: targets.fat, color: 'bg-coral' }
                ].map((macro) => (
                  <div key={macro.label}>
                    <div className="flex justify-between text-white/45">
                      <span>{macro.label}</span>
                      <span>{formatNumber(Math.round(macro.value), lang)} / {formatNumber(Math.round(macro.target), lang)}{lang === 'fa' ? ' گرم' : 'g'}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className={`h-full rounded-full ${macro.color}`} style={{ width: `${Math.min(100, (macro.value / macro.target) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
              <div className="flex items-center gap-2 text-xs text-white/55">
                <Droplets size={15} className="text-teal" /> {formatNumber(cups, lang)} / {formatNumber(8, lang)} {t('member.waterGlasses')}
              </div>
              <Button size="sm" variant="ghost" onClick={() => addWater(me.id)}>
                + {t('member.addWater')}
              </Button>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{lang === 'fa' ? 'رزرو بعدی' : 'Next reservation'}</h3>
              <Link to="/app/booking" className="text-[11px] text-lime hover:underline">
                {lang === 'fa' ? 'رزرو خدمات' : 'Book a service'}
              </Link>
            </div>
            {nextBooking ? (
              <div className="mt-3 rounded-xl border border-white/5 bg-white/[0.03] p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold">{lang === 'fa' ? nextService?.nameFa : nextService?.nameEn}</p>
                  <Badge tone="teal">{toPersianDigits(nextBooking.startTime, lang)}</Badge>
                </div>
                <p className="mt-1 text-[10px] text-white/35">
                  {formatDate(nextBooking.date, lang)} · {lang === 'fa' ? nextSpace?.nameFa : nextSpace?.nameEn} · {formatNumber(nextBooking.durationMin, lang)} {t('common.minutes')}
                </p>
                <p className="mt-1.5 text-[10px] text-white/45">
                  {lang === 'fa' ? 'کد رزرو' : 'Booking code'}: {nextBooking.code}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-[11px] text-white/35">{lang === 'fa' ? 'رزرو فعالی ندارید.' : 'No active reservation.'}</p>
            )}
          </Card>

          {coachNote ? (
            <Card>
              <div className="flex items-center gap-2">
                <MessageCircle size={15} className="text-teal" />
                <h3 className="text-sm font-bold">{t('member.coachNote')}</h3>
              </div>
              <p className="mt-2 text-[11px] leading-6 text-white/50">“{coachNote.textFa}”</p>
              <p className="mt-1 text-[10px] text-white/30">
                {coach ? (lang === 'fa' ? coach.nameFa : coach.nameEn) : ''} · {relativeTime(coachNote.at, lang)}
              </p>
            </Card>
          ) : coach ? (
            <Card>
              <h3 className="text-sm font-bold">{t('member.myCoach')}</h3>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal text-sm font-bold text-ink-950">{coach.nameFa[0]}</span>
                <div>
                  <p className="text-xs font-semibold">{lang === 'fa' ? coach.nameFa : coach.nameEn}</p>
                  <p className="text-[10px] text-white/35">{lang === 'fa' ? coach.employeeTitleFa : coach.employeeTitleEn}</p>
                </div>
              </div>
            </Card>
          ) : null}

          <Card>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{t('member.recentActivity')}</h3>
              <Link to="/app/progress" className="text-[11px] text-lime hover:underline">{t('member.seeAll')}</Link>
            </div>
            <div className="mt-3 space-y-2">
              {recent.length ? (
                recent.map((sessionItem) => {
                  const day = plan?.days.find((d) => d.id === sessionItem.dayId);
                  return (
                    <div key={sessionItem.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-teal/40 text-teal">
                        <Dumbbell size={14} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-medium">{day ? (lang === 'fa' ? day.labelFa : day.labelEn) : lang === 'fa' ? 'تمرین' : 'Workout'}</p>
                        <p className="text-[10px] text-white/30">{formatDate(sessionItem.startedAt, lang)}</p>
                      </div>
                      <div className="text-end">
                        <p className="text-[11px] font-semibold text-lime">{formatNumber(sessionVolume(sessionItem), lang)} {lang === 'fa' ? 'کیلوگرم' : 'kg'}</p>
                        <p className="text-[10px] text-white/30">{formatSeconds(sessionItem.durationSec ?? 0, lang)}</p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-[11px] text-white/30">{lang === 'fa' ? 'هنوز جلسه‌ای ثبت نشده است.' : 'No sessions logged yet.'}</p>
              )}
            </div>
          </Card>

          {notifications.length ? (
            <Card>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">{t('common.notifications')}</h3>
                <Link to="/app/notifications" className="text-[11px] text-lime hover:underline">{t('common.viewAll')}</Link>
              </div>
              <div className="mt-2 divide-y divide-white/5">
                {notifications.map((n) => (
                  <div key={n.id} className="py-2">
                    <p className="text-[11px] font-medium text-white/75">{lang === 'fa' ? n.titleFa : n.titleEn}</p>
                    <p className="mt-0.5 line-clamp-1 text-[10px] text-white/35">{lang === 'fa' ? n.bodyFa : n.bodyEn}</p>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <p className="pb-2 text-center text-[10px] text-white/25">
        {lang === 'fa'
          ? 'داده‌ها در همین مرورگر ذخیره می‌شوند. برای اتصال ابری، Supabase و n8n را پیکربندی کنید.'
          : 'Data is stored in this browser. Configure Supabase and n8n for cloud sync.'}
      </p>
    </div>
  );
}
