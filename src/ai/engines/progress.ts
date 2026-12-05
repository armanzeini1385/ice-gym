import type { AthleteProfile, BodyMeasurement, WorkoutSession } from '@/types';
import { dayKey, daysAgo } from '@/lib/utils';
import { progressReportSchema, type ProgressReportOutput } from '@/ai/schemas';

function volume(sessions: WorkoutSession[]) {
  return sessions.reduce(
    (sum, s) => sum + s.entries.reduce((v, e) => v + e.weightKg * e.reps, 0),
    0
  );
}

export function analyzeProgress(
  profile: AthleteProfile,
  sessions: WorkoutSession[],
  measurements: BodyMeasurement[],
  adherencePct: number
): ProgressReportOutput {
  const from = daysAgo(30);
  const recentSessions = sessions.filter(
    (s) => s.status === 'completed' && new Date(s.startedAt) >= from
  );
  const series = measurements.filter((m) => m.date >= dayKey(daysAgo(35))).sort((a, b) => a.date.localeCompare(b.date));
  const first = series[0]?.weightKg ?? profile.weightKg;
  const last = series.at(-1)?.weightKg ?? profile.weightKg;
  const change = +(last - first).toFixed(1);
  const monthlyVolume = Math.round(volume(recentSessions));

  const desiredSessions = Math.round(profile.trainingDays * 4.2);
  const fa: string[] = [];
  const en: string[] = [];

  const directionGood =
    (profile.goal === 'fat_loss' && change <= 0) ||
    (profile.goal === 'muscle_gain' && change >= 0) ||
    profile.goal === 'strength' ||
    profile.goal === 'endurance' ||
    profile.goal === 'general';

  if (directionGood) {
    fa.push(
      change === 0
        ? 'وزن شما در یک ماه گذشته ثابت مانده است؛ اگر هدف حجم است، کالری را کمی افزایش دهید.'
        : 'روند تغییر وزن شما با هدف انتخابی هم‌راستاست؛ همین مسیر را ادامه دهید.'
    );
    en.push(
      change === 0
        ? 'Your weight has been stable over the past month; if your goal is muscle gain, raise calories slightly.'
        : 'Your weight trend matches your selected goal; keep going.'
    );
  } else {
    fa.push('روند وزن با هدف شما هم‌راستا نیست؛ برنامه تغذیه را با کارشناس بازبینی کنید.');
    en.push('Your weight trend is not aligned with your goal; review the nutrition plan with a dietitian.');
  }

  if (recentSessions.length < desiredSessions) {
    fa.push(
      `در ۳۰ روز گذشته ${recentSessions.length} جلسه ثبت شده است؛ هدف حدود ${desiredSessions} جلسه بود. ثبات تمرین را افزایش دهید.`
    );
    en.push(
      `You completed ${recentSessions.length} sessions in 30 days versus a target of about ${desiredSessions}. Improve consistency.`
    );
  } else {
    fa.push('تعداد جلسات تمرین شما در یک ماه گذشته به هدف رسیده است؛ عالی است.');
    en.push('Your training frequency met the monthly target. Well done.');
  }

  if (adherencePct < 70) {
    fa.push('ثبت وعده‌های غذایی کامل نیست؛ برای تحلیل دقیق‌تر تغذیه، همه وعده‌ها را ثبت کنید.');
    en.push('Meal logging is incomplete; log all meals for a more accurate nutrition analysis.');
  } else {
    fa.push('پایبندی تغذیه‌ای شما خوب است؛ پروتئین را در هر وعده حفظ کنید.');
    en.push('Your nutrition adherence is good; keep protein in every meal.');
  }

  if (profile.limitations.length > 0) {
    fa.push('با توجه به محدودیت‌های جسمی ثبت‌شده، حرکات جایگزین را از کتابخانه تمرین انتخاب کنید.');
    en.push('Given your recorded limitations, use alternative movements from the exercise library.');
  }

  const summaryFa = `طی ۳۰ روز گذشته ${recentSessions.length} جلسه با حجم ${monthlyVolume.toLocaleString('fa-IR')} کیلوگرم تمرین کرده‌اید و وزن شما ${change > 0 ? '+' : ''}${change} کیلوگرم تغییر داشته است.`;
  const summaryEn = `Over the last 30 days you completed ${recentSessions.length} sessions with ${monthlyVolume.toLocaleString('en-US')} kg of volume, and your weight changed by ${change > 0 ? '+' : ''}${change} kg.`;

  const report: ProgressReportOutput = {
    weightChangeKg: change,
    sessionsLast30: recentSessions.length,
    volumeLast30: monthlyVolume,
    adherencePct,
    summaryFa,
    summaryEn,
    recommendationsFa: fa,
    recommendationsEn: en
  };
  return progressReportSchema.parse(report);
}
