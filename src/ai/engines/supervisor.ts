import { normalizeText } from '@/lib/text';

const RULES: { agentCode: string; patterns: RegExp; weight: number }[] = [
  { agentCode: 'video_analyzer', patterns: /(ویدیو|لینک|یوتیوب|youtube|instagram|اینستاگرام|آپارات|aparat)/, weight: 5 },
  { agentCode: 'nutrition_planner', patterns: /(برنامه\s*غذایی|رژیم|کالری روزانه|meal plan|diet)/, weight: 5 },
  { agentCode: 'food_assistant', patterns: /(غذا|کالری|پروتئین|کربوهیدرات|چربی|meal|food|calorie|macros)/, weight: 3 },
  { agentCode: 'recovery_assistant', patterns: /(خواب|ریکاوری|درد|کوفتگی|استرس|خستگی|recovery|sleep|sore|stress)/, weight: 4 },
  { agentCode: 'progress_analyzer', patterns: /(پیشرفت|وزن|عکس|اندازه|progress|weight|measurement)/, weight: 3 },
  { agentCode: 'motivation_coach', patterns: /(انگیزه|بی‌انگیزه|خسته‌ام|حوصله|motivation|lazy)/, weight: 4 },
  { agentCode: 'club_management', patterns: /(درآمد|هزینه|گزارش مدیریت|اعضا|مالی|revenue|expense|kpi)/, weight: 4 },
  { agentCode: 'coach_assistant', patterns: /(مراجع|شاگرد|کلاینت|برنامه او|client)/, weight: 3 },
  { agentCode: 'exercise_assistant', patterns: /(حرکت|تمرین|عضله|اسکوات|پرس|ددلیفت|exercise|movement|squat|bench|deadlift)/, weight: 2 },
  { agentCode: 'support_assistant', patterns: /(ساعت|آدرس|عضویت|پرداخت|شماره|تماس|قوانین|membership|address|phone|payment|rules)/, weight: 2 },
  { agentCode: 'fitness_trainer', patterns: /(برنامه\s*تمرین|تمرین|حجم|قدرت|fat|muscle|workout plan|training)/, weight: 1 }
];

export function routeMessage(text: string, allowedAgents: string[]): string {
  const normalized = normalizeText(text);
  let best = 'support_assistant';
  let bestScore = 0;
  for (const rule of RULES) {
    if (!allowedAgents.includes(rule.agentCode)) continue;
    if (!rule.patterns.test(normalized)) continue;
    if (rule.weight > bestScore) {
      best = rule.agentCode;
      bestScore = rule.weight;
    }
  }
  return best;
}
