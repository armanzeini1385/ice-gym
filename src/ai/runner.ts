import type { AiAgent, ChatMessage, User } from '@/types';
import { useDatabase, type Store } from '@/stores/database';
import { currentLanguage } from '@/i18n';
import { nowIso, uid } from '@/lib/utils';
import { monthKey } from '@/lib/utils';
import { detectInjection, normalizeText, sanitizeUserText } from '@/lib/text';
import { generateWorkoutPlan } from '@/ai/engines/workout';
import { analyzeFoodText, calcTargets, generateNutritionPlan } from '@/ai/engines/nutrition';
import { parseVideoDescription, buildPlanFromVideo } from '@/ai/engines/video';
import { analyzeProgress } from '@/ai/engines/progress';
import { buildRecoveryAdvice } from '@/ai/engines/recovery';
import {
  clubBriefReply,
  coachBriefReply,
  exerciseAssistantReply,
  foodAssistantReply,
  motivationMessage,
  supportReply
} from '@/ai/engines/assistants';
import { routeMessage } from '@/ai/engines/supervisor';
import { callRemoteAgent, resolveRemoteEndpoint } from '@/ai/adapters';
import {
  adherencePct,
  adminKpis,
  completedSessions,
  measurementsAsc,
  recoveryLatest
} from '@/lib/selectors';
import { currentStreak } from '@/lib/gamification';
import { exerciseById } from '@/data/exercises';

export class AgentDisabledError extends Error {
  code = 'AGENT_DISABLED';
  constructor() {
    super('AGENT_DISABLED');
  }
}

export class AgentAccessError extends Error {
  code = 'AGENT_ACCESS_DENIED';
  constructor() {
    super('AGENT_ACCESS_DENIED');
  }
}

export class AgentLimitError extends Error {
  code = 'AGENT_LIMIT_REACHED';
  constructor() {
    super('AGENT_LIMIT_REACHED');
  }
}

export interface RunAgentInput {
  agentCode: string;
  userId: string;
  messages: ChatMessage[];
}

export interface RunAgentResult {
  agentCode: string;
  text: string;
  structured?: unknown;
  provider: 'local' | 'n8n' | 'openai';
  ms: number;
  costUsd: number;
  note?: string;
}

interface HandlerContext {
  text: string;
  userId: string;
  user: User;
  db: Store;
  agent: AiAgent;
  lang: 'fa' | 'en';
}

type LocalHandler = (ctx: HandlerContext) => Promise<{ text: string; structured?: unknown }> | { text: string; structured?: unknown };

const handlers: Record<string, LocalHandler> = {
  fitness_trainer: ({ text, userId, db, lang }) => {
    const profile = db.athleteProfiles.find((p) => p.userId === userId);
    if (!profile) {
      return {
        text:
          lang === 'fa'
            ? 'برای ساخت برنامه تمرینی، ابتدا پروفایل ورزشی خود را در بخش پروفایل تکمیل کنید.'
            : 'Complete your athlete profile first so I can build a training plan.'
      };
    }
    const wantsPlan = /(برنامه|plan|generate)/.test(normalizeText(text));
    if (wantsPlan) {
      const plan = generateWorkoutPlan(profile, userId);
      useDatabase.getState().savePlan(plan);
      const dayLines = plan.days
        .map((d) => `• ${lang === 'fa' ? d.labelFa : d.labelEn} — ${d.exercises.length} ${lang === 'fa' ? 'حرکت' : 'exercises'}`)
        .join('\n');
      return {
        text:
          lang === 'fa'
            ? `برنامه «${plan.titleFa}» ساخته شد و در وضعیت «در انتظار تأیید مربی» قرار گرفت.\n${dayLines}\n\nمی‌توانید جزئیات را در صفحه برنامه تمرینی ببینید و برای تأیید به مربی ارسال کنید.`
            : `Your plan “${plan.titleEn}” was generated and is pending coach review.\n${dayLines}\n\nOpen the workout plan page to review it and send it to your coach.`,
        structured: { kind: 'workout_plan', planId: plan.id }
      };
    }
    const sessions = completedSessions(db, userId);
    const advice =
      lang === 'fa'
        ? `بر اساس پروفایل شما (هدف: ${profile.goal === 'fat_loss' ? 'چربی‌سوزی' : profile.goal === 'muscle_gain' ? 'حجم‌دهی' : profile.goal === 'strength' ? 'قدرت' : profile.goal === 'endurance' ? 'استقامت' : 'تناسب اندام'})\n• ${profile.trainingDays} روز تمرین در هفته\n• ${sessions.length} جلسه ثبت‌شده\n\nاگر برنامه جدید می‌خواهید بنویسید «برنامه تمرین بساز».`
        : `Based on your profile (goal: ${profile.goal.replace('_', ' ')})\n• ${profile.trainingDays} training days per week\n• ${sessions.length} sessions logged\n\nSay “build my workout plan” to generate a new plan.`;
    return { text: advice, structured: { kind: 'advice' } };
  },

  nutrition_planner: ({ text, userId, db, lang }) => {
    const profile = db.athleteProfiles.find((p) => p.userId === userId);
    if (!profile) {
      return {
        text:
          lang === 'fa'
            ? 'برای محاسبه کالری و ساخت برنامه غذایی، ابتدا پروفایل ورزشی را کامل کنید.'
            : 'Complete your athlete profile first so I can calculate calories and build a meal plan.'
      };
    }
    const targets = calcTargets(profile);
    const wantsPlan = /(برنامه|plan|رژیم|diet)/.test(normalizeText(text));
    if (wantsPlan) {
      const plan = generateNutritionPlan(profile, userId);
      useDatabase.getState().saveNutritionPlan(plan);
      return {
        text:
          lang === 'fa'
            ? `برنامه غذایی با ${plan.kcal} کالری، پروتئین ${plan.protein} گرم، کربوهیدرات ${plan.carbs} گرم و چربی ${plan.fat} گرم ساخته شد.\nاین برنامه در انتظار بازبینی کارشناس تغذیه است.\n\nجزئیات وعده‌ها را در صفحه تغذیه ببینید.`
            : `A nutrition plan with ${plan.kcal} kcal, ${plan.protein}g protein, ${plan.carbs}g carbs and ${plan.fat}g fat was created.\nIt is pending dietitian review.\n\nSee the nutrition page for meal details.`,
        structured: { kind: 'nutrition_plan', planId: plan.id }
      };
    }
    return {
      text:
        lang === 'fa'
          ? `محاسبه بر پایه فرمول Mifflin-St Jeor:\n• BMR: ${targets.bmr} کالری\n• TDEE: ${targets.tdee} کالری\n• هدف روزانه: ${targets.kcal} کالری\n• پروتئین: ${targets.protein} گرم\n• کربوهیدرات: ${targets.carbs} گرم\n• چربی: ${targets.fat} گرم\n• آب: حدود ${targets.waterCups} لیوان\n\nبرای ساخت برنامه وعده‌ها بنویسید «برنامه غذایی بساز».`
          : `Mifflin-St Jeor estimate:\n• BMR: ${targets.bmr} kcal\n• TDEE: ${targets.tdee} kcal\n• Daily target: ${targets.kcal} kcal\n• Protein: ${targets.protein}g\n• Carbs: ${targets.carbs}g\n• Fat: ${targets.fat}g\n• Water: about ${targets.waterCups} cups\n\nSay “build my meal plan” to generate meals.`,
      structured: { kind: 'targets', targets }
    };
  },

  food_recognition: ({ text, lang }) => {
    const items = analyzeFoodText(text);
    if (!items.length) {
      return {
        text:
          lang === 'fa'
            ? 'غذایی در متن تشخیص داده نشد. برای تحلیل متنی، نام و مقدار غذا را بنویسید؛ برای عکس، از اسکنر هوشمند استفاده کنید (تشخیص خودکار تصویر در نسخه محلی غیرفعال است و ورود دستی انجام می‌شود).'
            : 'No food detected in the text. Describe the food and amount for text analysis, or use the smart scanner (automatic image recognition is disabled in local mode; entry is manual).'
      };
    }
    const lines = items.map(
      (i) =>
        `• ${lang === 'fa' ? i.nameFa : i.nameEn} — ${i.grams}${lang === 'fa' ? ' گرم' : 'g'}: ${i.kcal} kcal (${i.protein}g P)`
    );
    return {
      text:
        lang === 'fa'
          ? `این اقلام را شناسایی کردم:\n${lines.join('\n')}\n\nمقادیر تقریبی است؛ در اسکنر قابل اصلاح است.`
          : `Detected items:\n${lines.join('\n')}\n\nValues are estimates and editable in the scanner.`,
      structured: { kind: 'food_items', items }
    };
  },

  video_analyzer: ({ text, userId, db, lang }) => {
    const profile = db.athleteProfiles.find((p) => p.userId === userId);
    if (!profile) {
      return {
        text:
          lang === 'fa'
            ? 'برای تبدیل ویدیو به برنامه، ابتدا پروفایل ورزشی را کامل کنید.'
            : 'Complete your athlete profile before converting a video into a plan.'
      };
    }
    const urlMatch = text.match(/https?:\/\/[^\s]+/);
    if (!urlMatch) {
      return {
        text:
          lang === 'fa'
            ? 'لطفاً لینک ویدیو را همراه با توضیح حرکات بفرستید. مثال: «https://youtu.be/... — ۳ ست اسکوات، ۳ ست پرس سینه». فقط متن توضیحات تحلیل می‌شود.'
            : 'Send the video link together with the exercise description, e.g. “https://youtu.be/... — 3 sets squat, 3 sets bench press”. Only the description text is analyzed.'
      };
    }
    const description = text.replace(urlMatch[0], ' ');
    const parsed = parseVideoDescription(urlMatch[0], description);
    if (!parsed.ok || !parsed.extraction) {
      return {
        text: lang === 'fa' ? parsed.reasonFa ?? 'تحلیل انجام نشد.' : parsed.reasonEn ?? 'Analysis failed.',
        structured: { kind: 'video_error' }
      };
    }
    const plan = buildPlanFromVideo(profile, userId, parsed.extraction);
    useDatabase.getState().savePlan(plan);
    const names = parsed.extraction.exercises
      .map((e) => exerciseById(e.exerciseId))
      .filter(Boolean)
      .map((e) => (lang === 'fa' ? e!.nameFa : e!.nameEn));
    return {
      text:
        lang === 'fa'
          ? `از توضیحات ویدیو ${parsed.extraction.exercises.length} حرکت استخراج شد:\n${names.map((n) => `• ${n}`).join('\n')}\n\nیک برنامه پیش‌نویس ساخته شد و در انتظار تأیید مربی است.\n${parsed.extraction.warningsFa.join('\n')}`
          : `${parsed.extraction.exercises.length} exercises were extracted from the video description:\n${names.map((n) => `• ${n}`).join('\n')}\n\nA draft plan was created and is pending coach review.\n${parsed.extraction.warningsEn.join('\n')}`,
      structured: { kind: 'video_plan', planId: plan.id }
    };
  },

  progress_analyzer: ({ userId, db, lang }) => {
    const profile = db.athleteProfiles.find((p) => p.userId === userId);
    if (!profile) {
      return { text: lang === 'fa' ? 'ابتدا پروفایل ورزشی را کامل کنید.' : 'Complete your athlete profile first.' };
    }
    const report = analyzeProgress(
      profile,
      completedSessions(db, userId),
      measurementsAsc(db, userId),
      adherencePct(db, userId, 14)
    );
    const body = lang === 'fa' ? report.summaryFa : report.summaryEn;
    const recs = lang === 'fa' ? report.recommendationsFa : report.recommendationsEn;
    return {
      text: `${body}\n\n${recs.map((r) => `• ${r}`).join('\n')}`,
      structured: { kind: 'progress_report', report }
    };
  },

  recovery_assistant: ({ userId, db, lang }) => {
    const log = recoveryLatest(db, userId);
    const advice = buildRecoveryAdvice(log);
    const list = lang === 'fa' ? advice.adviceFa : advice.adviceEn;
    return {
      text: list.map((a) => `• ${a}`).join('\n'),
      structured: { kind: 'recovery_advice', advice }
    };
  },

  motivation_coach: ({ userId, db, lang }) => ({
    text: motivationMessage(lang, currentStreak(db, userId)),
    structured: { kind: 'motivation' }
  }),

  coach_assistant: ({ text, userId, db, lang }) => ({
    text: coachBriefReply(db, userId, lang, text),
    structured: { kind: 'coach_brief' }
  }),

  club_management: ({ db, lang }) => ({
    text: clubBriefReply(db, lang),
    structured: { kind: 'club_brief', kpis: adminKpis(db) }
  }),

  food_assistant: ({ text, userId, db, lang }) => {
    const profile = db.athleteProfiles.find((p) => p.userId === userId);
    const reply = foodAssistantReply(text, profile, lang);
    return { text: reply.text, structured: { kind: 'food_items', items: reply.items } };
  },

  exercise_assistant: ({ text, lang }) => ({
    text: exerciseAssistantReply(text, lang),
    structured: { kind: 'exercise_list' }
  }),

  support_assistant: ({ text, db, lang }) => {
    const reply = supportReply(text, db.knowledge, db.settings, lang);
    return { text: reply.text, structured: { kind: 'support', sources: reply.sources } };
  },

  supervisor_router: async ({ text, userId, db, user, agent, lang }) => {
    const allowed = db.agents
      .filter(
        (a) =>
          a.code !== agent.code &&
          a.enabled &&
          (user.role === 'admin' || a.accessRole.includes(user.role))
      )
      .map((a) => a.code);
    const target = routeMessage(text, allowed.length ? allowed : ['support_assistant']);
    const targetAgent = db.agents.find((a) => a.code === target);
    const inner = await runAgent({ agentCode: target, userId, messages: [{ role: 'user', content: text, at: nowIso() }] });
    const prefix =
      lang === 'fa'
        ? `درخواست شما به ایجنت «${targetAgent?.nameFa ?? target}» سپرده شد.\n\n`
        : `Your request was routed to “${targetAgent?.nameEn ?? target}”.\n\n`;
    return {
      text: prefix + inner.text,
      structured: { kind: 'routed', routedTo: target, inner: inner.structured }
    };
  }
};

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function currentSpend(db: Store, agentId: string): number {
  const month = monthKey(new Date());
  return db.aiUsage
    .filter((u) => u.agentId === agentId && monthKey(new Date(u.at)) === month)
    .reduce((sum, u) => sum + u.costUsd, 0);
}

export async function runAgent(input: RunAgentInput): Promise<RunAgentResult> {
  const started = performance.now();
  const lang = currentLanguage();
  const db = useDatabase.getState();
  const agent = db.agents.find((a) => a.code === input.agentCode);
  if (!agent) throw new Error(`AGENT_NOT_FOUND:${input.agentCode}`);
  const user = db.users.find((u) => u.id === input.userId);
  if (!user) throw new Error('USER_NOT_FOUND');

  const lastUser = [...input.messages].reverse().find((m) => m.role === 'user');
  const text = sanitizeUserText(lastUser?.content ?? '');

  const log = (
    ok: boolean,
    provider: 'local' | 'n8n' | 'openai',
    output: string,
    costUsd: number,
    error?: string,
    tokens?: { in: number; out: number }
  ) => {
    const ms = Math.max(1, Math.round(performance.now() - started));
    useDatabase.getState().logAiUsage({
      id: uid('aiu'),
      agentId: agent.id,
      userId: input.userId,
      at: nowIso(),
      tokensIn: tokens?.in ?? estimateTokens(text),
      tokensOut: tokens?.out ?? estimateTokens(output),
      costUsd,
      ms,
      ok,
      provider,
      error
    });
    return ms;
  };

  if (!agent.enabled) {
    log(false, 'local', '', 0, 'agent_disabled', { in: 0, out: 0 });
    throw new AgentDisabledError();
  }

  if (user.role !== 'admin' && !agent.accessRole.includes(user.role)) {
    log(false, 'local', '', 0, 'access_denied', { in: 0, out: 0 });
    throw new AgentAccessError();
  }

  if (currentSpend(db, agent.id) >= agent.monthlyLimitUsd) {
    log(false, 'local', '', 0, 'monthly_limit_reached', { in: 0, out: 0 });
    throw new AgentLimitError();
  }

  if (detectInjection(text)) {
    const safe =
      lang === 'fa'
        ? 'این درخواست با قوانین امنیتی هم‌خوان نیست. من فقط می‌توانم به سؤال‌های مرتبط با باشگاه، تمرین و تغذیه پاسخ دهم و دستورات سیستمی را تغییر نمی‌دهم.'
        : 'This request conflicts with the security policy. I can only help with club, training and nutrition questions and cannot change system instructions.';
    const ms = log(true, 'local', safe, 0);
    return { agentCode: agent.code, text: safe, structured: { blocked: true }, provider: 'local', ms, costUsd: 0 };
  }

  const providerSetting = db.settings.aiProvider;
  const endpoint = resolveRemoteEndpoint(providerSetting);

  if (providerSetting !== 'local' && endpoint) {
    try {
      const remote = await callRemoteAgent(endpoint, {
        agentCode: agent.code,
        workflowId: agent.workflowId,
        promptVersion: agent.promptVersion,
        systemPrompt: agent.systemPrompt,
        model: agent.model,
        userId: input.userId,
        messages: input.messages,
        timeoutSec: agent.timeoutSec
      });
      const tokensIn = remote.usage?.tokensIn ?? estimateTokens(
        agent.systemPrompt + input.messages.map((m) => m.content).join(' ')
      );
      const tokensOut = remote.usage?.tokensOut ?? estimateTokens(remote.text);
      const costUsd = remote.usage?.costUsd ?? +(((tokensIn + tokensOut) / 1000) * 0.002).toFixed(6);
      const ms = log(true, providerSetting, remote.text, costUsd, undefined, { in: tokensIn, out: tokensOut });
      return {
        agentCode: agent.code,
        text: remote.text,
        structured: remote.structured,
        provider: providerSetting,
        ms,
        costUsd
      };
    } catch (error) {
      log(false, providerSetting, '', 0, error instanceof Error ? error.message : 'remote_failed');
    }
  }

  const handler = handlers[agent.code];
  if (!handler) {
    log(false, 'local', '', 0, 'handler_missing', { in: 0, out: 0 });
    throw new Error(`AGENT_HANDLER_MISSING:${agent.code}`);
  }

  let result: { text: string; structured?: unknown };
  try {
    result = await handler({ text, userId: input.userId, user, db, agent, lang });
  } catch (error) {
    log(false, 'local', '', 0, error instanceof Error ? error.message : 'local_failed');
    throw error;
  }

  const note =
    providerSetting !== 'local' && !endpoint
      ? lang === 'fa'
        ? 'سرویس ابری پیکربندی نشده است؛ این پاسخ به‌صورت محلی تولید شد.'
        : 'The cloud service is not configured; this answer was generated locally.'
      : providerSetting !== 'local'
        ? lang === 'fa'
          ? 'ارتباط با سرویس ابری برقرار نشد؛ این پاسخ به‌صورت محلی تولید شد.'
          : 'The cloud service was unreachable; this answer was generated locally.'
        : undefined;

  const finalText = note ? `${result.text}\n\nℹ️ ${note}` : result.text;
  const ms = log(true, 'local', finalText, 0);
  return {
    agentCode: agent.code,
    text: finalText,
    structured: result.structured,
    provider: 'local',
    ms,
    costUsd: 0,
    note
  };
}
