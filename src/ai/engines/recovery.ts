import type { RecoveryLog } from '@/types';
import { recoveryScore } from '@/lib/selectors';
import { recoveryAdviceSchema, type RecoveryAdviceOutput } from '@/ai/schemas';

const RED_FLAG_PATTERN =
  /(درد قفسه سینه|تنگی نفس|سرگیجه شدید|بیهوش|خونریزی|شکستگی|درد شدید و ناگهانی|chest pain|shortness of breath|severe dizziness|fainting|numbness)/i;

export function buildRecoveryAdvice(log?: RecoveryLog): RecoveryAdviceOutput {
  const score = recoveryScore(log);
  const level: RecoveryAdviceOutput['level'] = score < 45 ? 'low' : score < 70 ? 'medium' : 'high';
  const adviceFa: string[] = [];
  const adviceEn: string[] = [];
  const redFlag = Boolean(log?.note && RED_FLAG_PATTERN.test(log.note));

  if (!log) {
    return {
      score: 0,
      level: 'low',
      adviceFa: [
        'وضعیت ریکاوری امروز ثبت نشده است. خواب، انرژی و کوفتگی را ثبت کنید تا تحلیل دقیق‌تری دریافت کنید.'
      ],
      adviceEn: [
        'No recovery check-in for today. Record sleep, energy and soreness for a better analysis.'
      ],
      redFlag: false
    };
  }

  if (log.sleepHours < 7) {
    adviceFa.push('مدت خواب کمتر از حد مطلوب است؛ امشب ۷ تا ۹ ساعت خواب باکیفیت را هدف بگیرید.');
    adviceEn.push('Sleep duration is below optimal; aim for 7–9 hours tonight.');
  }
  if (log.sleepQuality <= 6) {
    adviceFa.push('کیفیت خواب پایین است؛ نور صفحه‌نمایش و کافئین عصر را کاهش دهید.');
    adviceEn.push('Sleep quality is low; reduce evening screen light and caffeine.');
  }
  if (log.soreness >= 7) {
    adviceFa.push('کوفتگی عضلانی بالاست؛ امروز شدت تمرین را کم کنید و حرکات سبک بازیابی انجام دهید.');
    adviceEn.push('Muscle soreness is high; reduce training intensity and use light recovery work today.');
  }
  if (log.stress >= 7) {
    adviceFa.push('سطح استرس بالاست؛ ۱۰ دقیقه تنفس عمیق یا پیاده‌روی آرام در ریکاوری کمک می‌کند.');
    adviceEn.push('Stress is high; 10 minutes of deep breathing or an easy walk supports recovery.');
  }
  if (log.energy <= 4) {
    adviceFa.push('انرژی پایین است؛ آب و وعده حاوی پروتئین و کربوهیدرات را فراموش نکنید.');
    adviceEn.push('Energy is low; prioritize hydration and a protein-and-carb meal.');
  }
  if (level === 'high') {
    adviceFa.push('آمادگی بدنی شما خوب است؛ یک جلسه تمرین معمول امروز مناسب به نظر می‌رسد.');
    adviceEn.push('Your readiness is good; a normal training session looks appropriate today.');
  }
  if (redFlag) {
    adviceFa.unshift(
      'علائم ذکرشده نیاز به بررسی فوری پزشکی دارد. تمرین را متوقف کنید و با پزشک تماس بگیرید.'
    );
    adviceEn.unshift(
      'The symptoms you mentioned need urgent medical review. Stop training and contact a doctor.'
    );
  }

  adviceFa.push('این توصیه‌ها آموزشی است و جایگزین تشخیص یا درمان پزشکی نیست.');
  adviceEn.push('This guidance is educational and is not a substitute for medical diagnosis or treatment.');

  return recoveryAdviceSchema.parse({
    score,
    level,
    adviceFa,
    adviceEn,
    redFlag
  });
}
