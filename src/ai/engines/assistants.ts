import type { AthleteProfile, Database, FoodAnalysisItem } from '@/types';
import { seedExercises } from '@/data/exercises';
import { normalizeText } from '@/lib/text';
import { seedFoods } from '@/data/catalog';
import { adherencePct, adminKpis, aiUsageSummary, coachClients, completedSessions, latestMeasurement } from '@/lib/selectors';
import { calcTargets, analyzeFoodText } from '@/ai/engines/nutrition';
import { dayKey, daysAgo } from '@/lib/utils';

const MOTIVATION_FA = [
  'هر جلسه‌ای که کامل می‌کنی، نسخه‌ای قوی‌تر از دیروزت می‌سازد. امروز فقط یک قدم.',
  'مهم نیست چقدر کند پیش می‌روی؛ مهم این است که متوقف نشوی.',
  'بدن تو به تکرار وفادار است، نه به هیجان یک‌روزه. ثبات، راز واقعی است.',
  'بهانه‌ها سبک‌اند، اما نتیجه سنگین است. امروز انتخاب کن.',
  'قوی‌ترین نسخه تو در روزهایی ساخته می‌شود که حالش را نداری.',
  'پیشرفت خطی نیست؛ مهم این است که مسیر را رها نکنی.',
  'تمرین امروز، اعتمادبه‌نفس فرداست.',
  'با ۲۰ دقیقه شروع کن؛ بدن خودش راه را ادامه می‌دهد.',
  'مقایسه فقط با خودت: دیروز، امروز، فردا.',
  'خستگی موقتی است، افتخار ماندگار.'
];

const MOTIVATION_EN = [
  'Every completed session builds a stronger version of you. Just one step today.',
  'It does not matter how slow you go, as long as you do not stop.',
  'Your body responds to repetition, not one-day hype. Consistency is the real secret.',
  'Excuses are light, but results are heavy. Choose today.',
  'Your strongest self is built on days you do not feel like it.',
  'Progress is not linear; what matters is that you stay on the path.',
  'Today’s workout is tomorrow’s confidence.',
  'Start with 20 minutes; your body will carry the rest.',
  'Only compare with yourself: yesterday, today, tomorrow.',
  'Fatigue is temporary; pride lasts.'
];

export function motivationMessage(lang: 'fa' | 'en', streak: number): string {
  const index = Math.floor(Date.now() / 86400000) % MOTIVATION_FA.length;
  const line = lang === 'fa' ? MOTIVATION_FA[index] : MOTIVATION_EN[index];
  if (streak > 0) {
    return lang === 'fa'
      ? `${line}\n\n🔥 ${streak} روز پیوسته فعال بوده‌ای؛ این زنجیره را نشکن.`
      : `${line}\n\n🔥 You have been active ${streak} days in a row; keep the chain alive.`;
  }
  return line;
}

export function foodAssistantReply(
  text: string,
  profile: AthleteProfile | undefined,
  lang: 'fa' | 'en'
): { text: string; items: FoodAnalysisItem[] } {
  const items = analyzeFoodText(text);
  if (!items.length) {
    return {
      text:
        lang === 'fa'
          ? 'نتوانستم غذایی در متن شما تشخیص بدهم. مقدار و نوع غذا را واضح‌تر بنویسید؛ مثلاً: «۱۵۰ گرم سینه مرغ و ۱۸۰ گرم برنج». می‌توانید از اسکنر هم برای ورود دستی غذا استفاده کنید.'
          : 'I could not detect any food in your message. Be more specific, for example: “150g chicken breast and 180g rice”. You can also use the scanner for manual entry.',
      items
    };
  }

  const totals = items.reduce(
    (acc, i) => ({
      kcal: acc.kcal + i.kcal,
      protein: acc.protein + i.protein,
      carbs: acc.carbs + i.carbs,
      fat: acc.fat + i.fat
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );
  const targets = profile ? calcTargets(profile) : undefined;

  const lines: string[] = [];
  if (lang === 'fa') {
    lines.push('برآورد تقریبی این وعده:');
    for (const item of items) {
      lines.push(`• ${item.nameFa} — ${item.grams} گرم: ${item.kcal} کالری، ${item.protein} گرم پروتئین`);
    }
    lines.push(
      `جمع: ${Math.round(totals.kcal)} کالری | پروتئین ${totals.protein.toFixed(1)}گ | کربوهیدرات ${totals.carbs.toFixed(1)}گ | چربی ${totals.fat.toFixed(1)}گ`
    );
    if (targets) {
      lines.push(
        `هدف روزانه شما حدود ${targets.kcal} کالری و ${targets.protein} گرم پروتئین است؛ باقی بودجه امروز را بر همین اساس تنظیم کنید.`
      );
    }
    lines.push('این مقادیر برآوردی هستند؛ اگر مقدار دقیق را می‌دانید، در اسکنر اصلاح کنید.');
  } else {
    lines.push('Estimated meal totals:');
    for (const item of items) {
      lines.push(`• ${item.nameEn} — ${item.grams}g: ${item.kcal} kcal, ${item.protein}g protein`);
    }
    lines.push(
      `Total: ${Math.round(totals.kcal)} kcal | protein ${totals.protein.toFixed(1)}g | carbs ${totals.carbs.toFixed(1)}g | fat ${totals.fat.toFixed(1)}g`
    );
    if (targets) {
      lines.push(
        `Your daily target is about ${targets.kcal} kcal and ${targets.protein}g protein; plan the rest of the day around that.`
      );
    }
    lines.push('These are estimates; correct exact amounts in the scanner if you know them.');
  }

  return { text: lines.join('\n'), items };
}

export function exerciseAssistantReply(text: string, lang: 'fa' | 'en'): string {
  const tokens = normalizeText(text)
    .split(' ')
    .filter((t) => t.length > 2);
  const scored = seedExercises
    .map((exercise) => {
      const haystack = normalizeText(
        `${exercise.nameFa} ${exercise.nameEn} ${exercise.primaryMusclesFa.join(' ')} ${exercise.primaryMusclesEn.join(' ')} ${exercise.category}`
      );
      const score = tokens.reduce((sum, token) => (haystack.includes(token) ? sum + 1 : sum), 0);
      return { exercise, score };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored.filter((s) => s.score > 0).slice(0, 3);
  const chosen = top.length ? top.map((t) => t.exercise) : seedExercises.filter((e) => e.category === 'full_body').slice(0, 2);

  if (lang === 'fa') {
    const lines = chosen.map((e) => {
      const alternatives = e.alternatives
        .map((id) => seedExercises.find((x) => x.id === id)?.nameFa)
        .filter(Boolean)
        .slice(0, 2)
        .join('، ');
      return `• ${e.nameFa} (${e.category})\n  نحوه اجرا: ${e.instructionsFa[0]}\n  اشتباه رایج: ${e.mistakesFa[0]}${alternatives ? `\n  جایگزین: ${alternatives}` : ''}`;
    });
    return `این حرکات را پیشنهاد می‌کنم:\n${lines.join('\n')}\n\nبرای جزئیات کامل به کتابخانه تمرین مراجعه کنید.`;
  }
  const lines = chosen.map((e) => {
    const alternatives = e.alternatives
      .map((id) => seedExercises.find((x) => x.id === id)?.nameEn)
      .filter(Boolean)
      .slice(0, 2)
      .join(', ');
    return `• ${e.nameEn} (${e.category})\n  How: ${e.instructionsEn[0]}\n  Common mistake: ${e.mistakesEn[0]}${alternatives ? `\n  Alternatives: ${alternatives}` : ''}`;
  });
  return `Suggested exercises:\n${lines.join('\n')}\n\nBrowse the exercise library for full details.`;
}

const STOPWORDS = new Set([
  'و',
  'در',
  'به',
  'از',
  'که',
  'این',
  'را',
  'با',
  'برای',
  'است',
  'چی',
  'چه',
  'آیا',
  'the',
  'and',
  'for',
  'what',
  'how',
  'can',
  'you'
]);

export function supportReply(
  text: string,
  knowledge: Database['knowledge'],
  settings: Database['settings'],
  lang: 'fa' | 'en'
): { text: string; sources: string[] } {
  const tokens = normalizeText(text)
    .split(' ')
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));

  const scored = knowledge
    .map((doc) => {
      const faContent = normalizeText(`${doc.titleFa} ${doc.contentFa}`);
      const enContent = normalizeText(`${doc.titleEn} ${doc.contentEn}`);
      const score = tokens.reduce(
        (sum, token) => sum + (faContent.includes(token) ? 2 : 0) + (enContent.includes(token) ? 1 : 0),
        0
      );
      return { doc, score };
    })
    .sort((a, b) => b.score - a.score)
    .filter((s) => s.score > 0)
    .slice(0, 2);

  if (!scored.length) {
    return {
      text:
        lang === 'fa'
          ? `پاسخ مستقیمی در دانشنامه پیدا نکردم. می‌توانید با شماره ${settings.phone} تماس بگیرید یا سؤالتان را دقیق‌تر بپرسید. آدرس: ${settings.addressFa}`
          : `I could not find a direct answer in the knowledge base. Call ${settings.phone} or rephrase your question. Address: ${settings.addressEn}`,
      sources: []
    };
  }

  const parts = scored.map(({ doc }) => {
    const content = lang === 'fa' ? doc.contentFa : doc.contentEn;
    const trimmed = content.length > 420 ? `${content.slice(0, 420)}…` : content;
    const title = lang === 'fa' ? doc.titleFa : doc.titleEn;
    return `📘 ${title}\n${trimmed}`;
  });

  return {
    text: parts.join('\n\n'),
    sources: scored.map(({ doc }) => (lang === 'fa' ? doc.titleFa : doc.titleEn))
  };
}

export function coachBriefReply(
  db: Database,
  coachId: string,
  lang: 'fa' | 'en',
  memberHint?: string
): string {
  const clients = coachClients(db, coachId);
  if (!clients.length) {
    return lang === 'fa' ? 'در حال حاضر مراجع فعالی به شما اختصاص داده نشده است.' : 'No active clients are assigned to you yet.';
  }
  const hint = memberHint ? normalizeText(memberHint) : '';
  const client =
    clients.find((c) => hint && (normalizeText(c.nameFa).includes(hint) || normalizeText(c.nameEn).includes(hint))) ??
    clients[0];

  const sessions = completedSessions(db, client.id);
  const recent = sessions.filter((s) => new Date(s.startedAt) >= daysAgo(14));
  const adherence = adherencePct(db, client.id, 14);
  const pendingPlans = db.plans.filter((p) => p.userId === client.id && p.status === 'pending_review');
  const measurement = latestMeasurement(db, client.id);
  const feedback = db.coachFeedback.filter((f) => f.memberId === client.id).slice(0, 1);

  if (lang === 'fa') {
    return [
      `خلاصه مراجع ${client.nameFa}:`,
      `• جلسات ۱۴ روز اخیر: ${recent.length} جلسه`,
      `• پایبندی ثبت وعده‌ها: ${adherence}٪`,
      `• وزن فعلی: ${measurement?.weightKg ?? '—'} کیلوگرم`,
      `• برنامه‌های در انتظار تأیید: ${pendingPlans.length}`,
      pendingPlans.length ? '→ برنامه‌های در انتظار را بررسی و تأیید یا اصلاح کنید.' : '→ برنامه فعال است؛ اجرای تمرین را پیگیری کنید.',
      adherence < 70 ? '→ پایبندی تغذیه پایین است؛ یک پیام یادآوری بفرستید.' : '→ پایبندی تغذیه قابل قبول است.',
      feedback.length ? `→ آخرین بازخورد شما: ${feedback[0].textFa}` : '→ هنوز بازخوردی برای این مراجع ثبت نکرده‌اید.'
    ].join('\n');
  }
  return [
    `Client summary: ${client.nameEn}`,
    `• Sessions in the last 14 days: ${recent.length}`,
    `• Meal adherence: ${adherence}%`,
    `• Current weight: ${measurement?.weightKg ?? '—'} kg`,
    `• Plans awaiting approval: ${pendingPlans.length}`,
    pendingPlans.length ? '→ Review and approve or edit pending plans.' : '→ Plan is active; monitor execution.',
    adherence < 70 ? '→ Nutrition adherence is low; send a reminder.' : '→ Nutrition adherence is acceptable.',
    feedback.length ? `→ Your latest feedback: ${feedback[0].textFa}` : '→ No feedback recorded for this client yet.'
  ].join('\n');
}

export function clubBriefReply(db: Database, lang: 'fa' | 'en'): string {
  const kpis = adminKpis(db);
  const ai = aiUsageSummary(db, 30);
  if (lang === 'fa') {
    return [
      'گزارش مدیریتی باشگاه:',
      `• اعضای فعال: ${kpis.activeMembers} از ${kpis.totalMembers}`,
      `• حضور امروز: ${kpis.activeToday} نفر`,
      `• درآمد ماه: ${kpis.revenue.toLocaleString('fa-IR')} تومان`,
      `• هزینه ماه: ${kpis.expenses.toLocaleString('fa-IR')} تومان`,
      `• سود: ${kpis.profit.toLocaleString('fa-IR')} تومان`,
      `• جلسات تمرین ماه: ${kpis.monthSessions}`,
      `• نرخ ریزش: ${kpis.churnPct}٪`,
      `• اجرای ایجنت‌ها (۳۰ روز): ${ai.runs} بار، خطا ${ai.errors}`,
      kpis.churnPct > 20 ? '→ نرخ ریزش بالاست؛ کمپین بازگشت برای اعضای غیرفعال اجرا کنید.' : '→ نرخ ریزش در محدوده قابل قبول است.'
    ].join('\n');
  }
  return [
    'Club management report:',
    `• Active members: ${kpis.activeMembers} of ${kpis.totalMembers}`,
    `• Check-ins today: ${kpis.activeToday}`,
    `• Monthly revenue: ${kpis.revenue.toLocaleString('en-US')} Toman`,
    `• Monthly expenses: ${kpis.expenses.toLocaleString('en-US')} Toman`,
    `• Profit: ${kpis.profit.toLocaleString('en-US')} Toman`,
    `• Sessions this month: ${kpis.monthSessions}`,
    `• Churn rate: ${kpis.churnPct}%`,
    `• Agent runs (30d): ${ai.runs}, errors ${ai.errors}`,
    kpis.churnPct > 20 ? '→ Churn is high; run a win-back campaign for inactive members.' : '→ Churn is within an acceptable range.'
  ].join('\n');
}

export function foodNameById(id: string, lang: 'fa' | 'en'): string {
  const food = seedFoods.find((f) => f.id === id);
  if (!food) return id;
  return lang === 'fa' ? food.nameFa : food.nameEn;
}

export function todayKey(): string {
  return dayKey(new Date());
}
