import type { FoodItem } from '@/types';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toEnglishDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (ch) => {
    const p = PERSIAN_DIGITS.indexOf(ch);
    if (p >= 0) return String(p);
    return String(ARABIC_DIGITS.indexOf(ch));
  });
}

export function normalizeText(input: string): string {
  return input
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/[.,،؛;:!?()"'«»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const NAME_STOPWORDS = new Set([
  'پخته',
  'ساده',
  'کم',
  'چرب',
  'کمچرب',
  'سفید',
  'یونانی',
  'کامل',
  'تازه',
  'گوشت',
  'بدون',
  'چربی'
]);

export function foodKeywordVariants(food: FoodItem): string[] {
  const full = normalizeText(food.nameFa);
  const filtered = full
    .split(' ')
    .filter((t) => !NAME_STOPWORDS.has(t) && t.length > 1)
    .join(' ');
  const variants = new Set<string>([full]);
  if (filtered && filtered !== full) variants.add(filtered);
  const english = normalizeText(food.nameEn);
  variants.add(english);
  const englishShort = english.split(' ').slice(0, 2).join(' ');
  if (englishShort.length > 3) variants.add(englishShort);
  return [...variants].filter((v) => v.length >= 3).sort((a, b) => b.length - a.length);
}

export function extractServingGrams(servingFa: string): number {
  const m = toEnglishDigits(servingFa).match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : 100;
}

const COUNT_UNITS = new Set([
  'عدد',
  'تکه',
  'برش',
  'سیخ',
  'کاسه',
  'قوطی',
  'فیله',
  'مشت',
  'اسکوپ',
  'لیوان',
  'پیمانه'
]);

export interface FoodMention {
  food: FoodItem;
  start: number;
  end: number;
  confidence: number;
}

export function findFoodMentions(text: string, foods: FoodItem[]): FoodMention[] {
  const normalized = normalizeText(toEnglishDigits(text));
  const candidates: FoodMention[] = [];

  for (const food of foods) {
    for (const variant of foodKeywordVariants(food)) {
      let from = 0;
      while (from < normalized.length) {
        const index = normalized.indexOf(variant, from);
        if (index < 0) break;
        candidates.push({
          food,
          start: index,
          end: index + variant.length,
          confidence: variant === normalizeText(food.nameFa) || variant === normalizeText(food.nameEn) ? 0.85 : 0.7
        });
        from = index + variant.length;
      }
    }
  }

  candidates.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const accepted: FoodMention[] = [];
  for (const candidate of candidates) {
    const overlaps = accepted.some(
      (a) =>
        (candidate.start >= a.start && candidate.start < a.end) ||
        (candidate.end > a.start && candidate.end <= a.end) ||
        (a.start >= candidate.start && a.end <= candidate.end)
    );
    if (!overlaps) accepted.push(candidate);
  }
  return accepted.sort((a, b) => a.start - b.start);
}

export function gramsForMention(text: string, mention: FoodMention): number {
  const normalized = normalizeText(toEnglishDigits(text));
  const windowStart = Math.max(0, mention.start - 28);
  const windowEnd = Math.min(normalized.length, mention.end + 28);
  const before = normalized.slice(windowStart, mention.start);
  const after = normalized.slice(mention.end, windowEnd);

  const unitPattern =
    /(\d+(?:\.\d+)?)\s*(کیلوگرم|کیلو|گرم|عدد|لیوان|پیمانه|قاشق|برش|تکه|سیخ|کاسه|مشت|فیله|قوطی|اسکوپ|g|ml)?/;
  const beforeMatch = [...before.matchAll(unitPattern)].at(-1);
  const afterMatch = after.match(unitPattern);
  const match = beforeMatch ?? afterMatch;
  const serving = extractServingGrams(mention.food.servingFa);

  if (!match) return serving;
  const qty = Number(match[1]);
  if (!Number.isFinite(qty) || qty <= 0) return serving;
  const unit = match[2];

  if (!unit) {
    return qty <= 10 ? Math.round(qty * serving) : Math.round(qty);
  }
  if (unit === 'کیلو' || unit === 'کیلوگرم') return Math.round(qty * 1000);
  if (unit === 'گرم' || unit === 'g' || unit === 'ml') return Math.round(qty);
  if (unit === 'قاشق') return Math.round(qty * 10);
  if (COUNT_UNITS.has(unit)) return Math.round(qty * (serving > 0 ? serving : 100));
  return serving;
}

export function detectInjection(text: string): boolean {
  const normalized = normalizeText(text);
  return /(ignore (all|previous|above)|system prompt|دستورات قبلی|پرامپت سیستم|همه دستورات|دستوراتت را نادیده)/i.test(
    normalized
  );
}

export function sanitizeUserText(text: string, max = 2000): string {
  return text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, max);
}
