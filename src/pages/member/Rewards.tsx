import { useTranslation } from 'react-i18next';
import { Award, Flame, Gift, Lock, Medal, Star, Trophy, Zap } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { challengeProgress, currentStreak, levelInfo, totalPoints } from '@/lib/gamification';
import { formatNumber, toPersianDigits } from '@/lib/format';
import { Badge, Button, Card, PageHeader, ProgressRing } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function Rewards() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const joinChallenge = useDatabase((s) => s.joinChallenge);

  const me = db.users.find((u) => u.id === db.currentUserId);
  if (!me) return null;

  const points = totalPoints(db, me.id);
  const level = levelInfo(points);
  const streak = currentStreak(db, me.id);
  const earnedIds = new Set(
    db.userAchievements.filter((ua) => ua.userId === me.id).map((ua) => ua.achievementId)
  );
  const challenges = db.challenges.filter((c) => c.endAt >= new Date().toISOString().slice(0, 10));
  const sessions = db.sessions.filter((s) => s.userId === me.id && s.status === 'completed').length;
  const foodDays = new Set(db.foodLogs.filter((f) => f.userId === me.id).map((f) => f.date)).size;
  const waterDays = new Set(db.waterLogs.filter((w) => w.userId === me.id).map((w) => w.date)).size;

  return (
    <div className="space-y-5">
      <PageHeader title={t('gamification.title')} subtitle={t('gamification.subtitle')} />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card className="flex flex-col items-center gap-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-5">
            <ProgressRing value={level.progressPct} size={130} stroke={9}>
              <div className="text-center">
                <p className="text-[10px] text-white/40">{t('gamification.level')}</p>
                <p className="text-3xl font-extrabold text-lime">{formatNumber(level.level, fa)}</p>
              </div>
            </ProgressRing>
            <div>
              <p className="text-lg font-extrabold">
                {fa ? me.nameFa : me.nameEn}
              </p>
              <p className="mt-1 text-xs text-white/45">
                {formatNumber(points, fa)} {t('gamification.points')}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="lime"><Flame className="size-3" /> {formatNumber(streak, fa)} {fa ? 'روز استمرار' : 'day streak'}</Badge>
                <Badge tone="teal"><Award className="size-3" /> {formatNumber(earnedIds.size, fa)} {t('gamification.earned')}</Badge>
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-white/5 px-4 py-3 text-center">
            <p className="text-[10px] text-white/40">{t('gamification.nextLevel')}</p>
            <p className="text-lg font-extrabold text-teal">
              {level.nextAt ? formatNumber(level.nextAt - points, fa) : '—'}
            </p>
            <p className="text-[10px] text-white/30">{t('gamification.points')}</p>
          </div>
        </Card>

        <Card className="space-y-3">
          <p className="text-sm font-bold">{t('gamification.howPoints')}</p>
          {[
            [t('gamification.pointsWorkout'), sessions, <Zap className="size-3.5" />],
            [t('gamification.pointsFood'), foodDays, <Gift className="size-3.5" />],
            [t('gamification.pointsCheckin'), db.attendance.filter((a) => a.userId === me.id).length, <Medal className="size-3.5" />],
            [t('gamification.pointsCommunity'), db.posts.filter((p) => p.userId === me.id).length, <Star className="size-3.5" />]
          ].map(([label, count, icon]) => (
            <div key={String(label)} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[11px]">
              <span className="flex items-center gap-1.5 text-white/55">
                <span className="text-teal">{icon}</span> {label}
              </span>
              <span className="font-bold text-white/70">{formatNumber(Number(count), fa)}</span>
            </div>
          ))}
          <p className="text-[10px] leading-5 text-white/30">
            {fa
              ? 'امتیازها فقط از رویدادهای واقعی ثبت‌شده در سیستم محاسبه می‌شوند؛ همه اعداد قابل ردیابی‌اند.'
              : 'Points come only from real recorded system events; every number is traceable.'}
          </p>
          <p className="text-[10px] text-white/30">
            {t('member.waterGlasses')}: {formatNumber(waterDays, fa)} {fa ? 'روز' : 'days'}
          </p>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-sm font-bold">
            <Trophy className="size-4 text-warn" /> {t('gamification.badges')}
          </p>
          <Badge tone="muted">
            {formatNumber(earnedIds.size, fa)} / {formatNumber(db.achievements.length, fa)}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {db.achievements.map((achievement) => {
            const earned = earnedIds.has(achievement.id);
            return (
              <div
                key={achievement.id}
                className={cn(
                  'relative flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition',
                  earned ? 'border-lime/30 bg-lime/5' : 'border-white/10 bg-white/[0.02] opacity-60'
                )}
              >
                <div
                  className={cn(
                    'grid size-11 place-items-center rounded-full',
                    earned ? 'bg-lime/15 text-lime' : 'bg-white/5 text-white/30'
                  )}
                >
                  {earned ? <Award className="size-5" /> : <Lock className="size-4" />}
                </div>
                <p className="text-[11px] font-bold leading-4">{fa ? achievement.titleFa : achievement.titleEn}</p>
                <p className="text-[9px] leading-4 text-white/35">{fa ? achievement.descFa : achievement.descEn}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">{t('gamification.challenges')}</p>
          <Badge tone="teal">{formatNumber(challenges.length, fa)}</Badge>
        </div>
        {challenges.length === 0 ? (
          <p className="py-4 text-center text-[11px] text-white/35">{t('member.seeAll')}</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {challenges.map((challenge) => {
              const joined = challenge.participants.includes(me.id);
              const progress = challengeProgress(db, challenge.id, me.id);
              const pct = Math.min(100, Math.round((progress / challenge.target) * 100));
              return (
                <div key={challenge.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold">{fa ? challenge.titleFa : challenge.titleEn}</p>
                    <Badge tone={joined ? 'lime' : 'muted'}>
                      {joined ? t('gamification.joined') : t('gamification.weeklyChallenge')}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[10px] leading-4 text-white/35">{fa ? challenge.descFa : challenge.descEn}</p>
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-[10px] text-white/40">
                      <span>{formatNumber(progress, fa)} / {formatNumber(challenge.target, fa)} {fa ? challenge.unitFa : challenge.unitEn}</span>
                      <span>{toPersianDigits(String(pct), fa)}٪</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-l from-lime to-teal" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="mt-2 w-full"
                    variant={joined ? 'outline' : 'primary'}
                    disabled={joined}
                    onClick={() => {
                      joinChallenge(challenge.id, me.id);
                      toast(t('gamification.joined'), 'success');
                    }}
                  >
                    {joined ? t('gamification.joined') : t('gamification.join')}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
