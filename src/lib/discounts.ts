import type { Coupon, CouponScope, Database, FoodOrderItem } from '@/types';

export function normalizeCouponCode(code: string): string {
  return code
    .trim()
    .toUpperCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export interface CouponCheck {
  ok: boolean;
  code: 'ok' | 'invalid' | 'inactive' | 'not_started' | 'expired' | 'min_amount' | 'total_limit' | 'user_limit' | 'scope';
  discount: number;
  coupon?: Coupon;
  reasonFa: string;
  reasonEn: string;
}

const FAIL = (code: CouponCheck['code'], fa: string, en: string): CouponCheck => ({
  ok: false,
  code,
  discount: 0,
  reasonFa: fa,
  reasonEn: en
});

export function validateCoupon(
  db: Database,
  input: { code: string; amount: number; scope: CouponScope; userId: string; at?: Date }
): CouponCheck {
  const now = input.at ?? new Date();
  const normalized = normalizeCouponCode(input.code);
  if (!normalized) return FAIL('invalid', 'کد تخفیف را وارد کنید.', 'Enter a discount code.');
  const coupon = db.coupons.find((c) => normalizeCouponCode(c.code) === normalized);
  if (!coupon) return FAIL('invalid', 'کد تخفیف معتبر نیست.', 'This discount code is not valid.');
  if (!coupon.active) return FAIL('inactive', 'این کد تخفیف غیرفعال شده است.', 'This code is disabled.');
  if (now.getTime() < new Date(coupon.startsAt).getTime()) {
    return FAIL('not_started', 'زمان استفاده از این کد آغاز نشده است.', 'This code is not active yet.');
  }
  if (now.getTime() > new Date(coupon.endsAt).getTime()) {
    return FAIL('expired', 'این کد تخفیف منقضی شده است.', 'This code has expired.');
  }
  if (input.amount < coupon.minAmount) {
    return FAIL(
      'min_amount',
      `حداقل مبلغ برای این کد ${new Intl.NumberFormat('fa-IR').format(coupon.minAmount)} تومان است.`,
      `Minimum spend for this code is ${coupon.minAmount.toLocaleString()} Toman.`
    );
  }
  if (coupon.totalLimit !== undefined && coupon.usages.length >= coupon.totalLimit) {
    return FAIL('total_limit', 'سقف استفاده کلی این کد تکمیل شده است.', 'This code reached its total usage limit.');
  }
  const userUses = coupon.usages.filter((u) => u.userId === input.userId).length;
  if (userUses >= coupon.perUserLimit) {
    return FAIL('user_limit', 'سقف استفاده شما از این کد تکمیل شده است.', 'You reached your usage limit for this code.');
  }
  if (!coupon.scopes.includes(input.scope)) {
    return FAIL('scope', 'این کد برای این خدمت قابل استفاده نیست.', 'This code does not apply to this service.');
  }
  let discount =
    coupon.kind === 'percentage' ? Math.round((input.amount * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount !== undefined) discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.max(0, Math.min(discount, input.amount));
  return {
    ok: true,
    code: 'ok',
    discount,
    coupon,
    reasonFa: '',
    reasonEn: ''
  };
}

export function orderSubtotal(items: FoodOrderItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
}

export function applyDiscount(amount: number, discount: number): number {
  return Math.max(0, amount - discount);
}

export function usageRecord(userId: string, refId: string, amount: number): Coupon['usages'][number] {
  return { userId, refId, amount, at: new Date().toISOString() };
}
