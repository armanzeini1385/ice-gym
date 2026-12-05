import type { AthleteProfile, WorkoutPlan } from '@/types';
import { nowIso, uid } from '@/lib/utils';
import { normalizeText, toEnglishDigits } from '@/lib/text';
import { videoExtractionSchema, workoutPlanSchema, type VideoExtractionOutput } from '@/ai/schemas';

const ALLOWED_HOSTS = [
  'youtube.com',
  'youtu.be',
  'instagram.com',
  'aparat.com',
  't.me'
];

const KEYWORD_MAP: { patterns: RegExp; exerciseId: string }[] = [
  { patterns: /(اسکوات|ساکوات|squat)/, exerciseId: 'ex-back-squat' },
  { patterns: /(پرس سینه|bench press|بنچ)/, exerciseId: 'ex-bench-press' },
  { patterns: /(پرس بالاسینه|incline)/, exerciseId: 'ex-incline-dumbbell' },
  { patterns: /(پرس سرشانه|shoulder press|اورهد|overhead press)/, exerciseId: 'ex-overhead-press' },
  { patterns: /(نشر از جانب|نشر جانب|lateral raise)/, exerciseId: 'ex-lateral-raise' },
  { patterns: /(فیس پول|face pull)/, exerciseId: 'ex-face-pull' },
  { patterns: /(ددلیفت رومانیایی|رومانیایی|romanian deadlift|rdl)/, exerciseId: 'ex-romanian-deadlift' },
  { patterns: /(لانج|لانژ|lunge)/, exerciseId: 'ex-walking-lunge' },
  { patterns: /(پشت پا|leg curl)/, exerciseId: 'ex-leg-curl' },
  { patterns: /(جلو پا|leg extension)/, exerciseId: 'ex-leg-extension' },
  { patterns: /(پرس پا|leg press)/, exerciseId: 'ex-leg-press' },
  { patterns: /(ساق پا|ساق|calf)/, exerciseId: 'ex-calf-raise' },
  { patterns: /(جلو بازو|biceps curl|barbell curl)/, exerciseId: 'ex-barbell-curl' },
  { patterns: /(چکش|hammer curl)/, exerciseId: 'ex-hammer-curl' },
  { patterns: /(پشت بازو|triceps|pushdown)/, exerciseId: 'ex-triceps-pushdown' },
  { patterns: /(زیربغل|لت(?!ر)|lat pulldown|لت پول)/, exerciseId: 'ex-lat-pulldown' },
  { patterns: /(بارفیکس|pull up|pull-up)/, exerciseId: 'ex-pull-up' },
  { patterns: /(قایقی|seated row|bent row)/, exerciseId: 'ex-seated-row' },
  { patterns: /(روئینگ|rower)/, exerciseId: 'ex-rower' },
  { patterns: /(شنا سوئدی|push up|push-up)/, exerciseId: 'ex-push-up' },
  { patterns: /(دیپ|dips)/, exerciseId: 'ex-dips' },
  { patterns: /(پلانک|plank)/, exerciseId: 'ex-plank' },
  { patterns: /(کرانچ|crunch)/, exerciseId: 'ex-cable-crunch' },
  { patterns: /(بالا آوردن پا|leg raise)/, exerciseId: 'ex-hanging-leg-raise' },
  { patterns: /(کبدی|kettlebell|سوئینگ)/, exerciseId: 'ex-kettlebell-swing' },
  { patterns: /(بورپی|burpee)/, exerciseId: 'ex-burpee' },
  { patterns: /(تردمیل|treadmill)/, exerciseId: 'ex-treadmill-run' },
  { patterns: /(الپتیکال|elliptical)/, exerciseId: 'ex-elliptical' }
];

export interface VideoParseResult {
  ok: boolean;
  reasonFa?: string;
  reasonEn?: string;
  extraction?: VideoExtractionOutput;
}

function parsePrescription(text: string) {
  const normalized = toEnglishDigits(text);
  const setsReps = normalized.match(/(\d+)\s*(?:ست|set|sets)[^\d]{0,6}(\d+(?:\s*[-–]\s*\d+)?)/);
  if (setsReps) {
    return { sets: Math.min(10, Math.max(1, Number(setsReps[1]))), reps: setsReps[2].replace(/\s+/g, ''), restSec: 90 };
  }
  const times = normalized.match(/(\d+)\s*[x×*]\s*(\d+(?:\s*[-–]\s*\d+)?)/);
  if (times) {
    return { sets: Math.min(10, Math.max(1, Number(times[1]))), reps: times[2].replace(/\s+/g, ''), restSec: 90 };
  }
  return null;
}

export function parseVideoDescription(url: string, description: string): VideoParseResult {
  let host = '';
  try {
    host = new URL(url.trim()).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return {
      ok: false,
      reasonFa: 'لینک واردشده معتبر نیست. لطفاً آدرس کامل ویدیو را وارد کنید.',
      reasonEn: 'The link is not valid. Please enter the full video URL.'
    };
  }

  if (!ALLOWED_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))) {
    return {
      ok: false,
      reasonFa: `پلتفرم ${host} پشتیبانی نمی‌شود. لینک یوتیوب، اینستاگرام یا آپارات را وارد کنید.`,
      reasonEn: `Host ${host} is not supported. Use YouTube, Instagram or Aparat.`
    };
  }

  const normalized = normalizeText(description);
  const found = new Set<string>();
  for (const rule of KEYWORD_MAP) {
    if (rule.patterns.test(normalized)) found.add(rule.exerciseId);
  }

  if (found.size === 0) {
    return {
      ok: false,
      reasonFa:
        'هیچ حرکت شناخته‌شده‌ای در توضیحات پیدا نشد. توضیح تمرین را دستی وارد کنید یا متن کامل‌تری از حرکات ویدیو بچسبانید.',
      reasonEn:
        'No known exercise was found in the description. Describe the workout manually or paste a fuller exercise list.'
    };
  }

  const segments = description.split(/[؛;\n|]+/).map((segment) => segment.trim()).filter(Boolean);
  const defaultPrescription = { sets: 3, reps: '10-12', restSec: 90 };
  const fallbackPrescription = parsePrescription(description) ?? defaultPrescription;

  const exercises = [...found].map((exerciseId) => {
    const rule = KEYWORD_MAP.find((item) => item.exerciseId === exerciseId);
    const segment = rule ? segments.find((item) => rule.patterns.test(normalizeText(item))) : undefined;
    const prescription = (segment ? parsePrescription(segment) : null) ?? fallbackPrescription;
    return {
      exerciseId,
      sets: prescription.sets,
      reps: prescription.reps,
      restSec: prescription.restSec
    };
  });

  const warningsFa: string[] = [
    'این ابزار فقط متن توضیحات ویدیو را تحلیل می‌کند و محتوای پلتفرم را دانلود یا دور نمی‌زند.'
  ];
  const warningsEn: string[] = [
    'This tool only analyzes the description text you provide. It never downloads or bypasses platform content.'
  ];
  if (host === 'instagram.com') {
    warningsFa.push('توضیحات پست اینستاگرام ممکن است کوتاه باشد؛ در صورت نیاز حرکات را دستی تکمیل کنید.');
    warningsEn.push('Instagram captions can be short; complete the exercise list manually if needed.');
  }

  const extraction: VideoExtractionOutput = videoExtractionSchema.parse({
    titleFa: 'برنامه استخراج‌شده از ویدیو',
    titleEn: 'Plan extracted from video',
    sourceHost: host,
    exercises,
    warningsFa,
    warningsEn
  });

  return { ok: true, extraction };
}

export function buildPlanFromVideo(
  profile: AthleteProfile,
  userId: string,
  extraction: VideoExtractionOutput
): WorkoutPlan {
  const plan: WorkoutPlan = {
    id: uid('wp'),
    userId,
    titleFa: extraction.titleFa,
    titleEn: extraction.titleEn,
    goal: profile.goal,
    level: profile.experience,
    status: 'pending_review',
    createdBy: 'ai',
    createdAt: nowIso(),
    days: [
      {
        id: uid('pd'),
        index: 0,
        labelFa: 'روز ویدیویی',
        labelEn: 'Video Day',
        focusFa: `الهام‌گرفته از ${extraction.sourceHost}`,
        focusEn: `Inspired by ${extraction.sourceHost}`,
        exercises: extraction.exercises
      }
    ],
    history: [
      { at: nowIso(), action: 'video_import', actorId: userId },
      { at: nowIso(), action: 'pending_coach_review', actorId: userId }
    ]
  };
  return workoutPlanSchema.parse(plan) as WorkoutPlan;
}
