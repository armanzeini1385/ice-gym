import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, TicketPercent, Trash2 } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select } from '@/components/ui';
import { formatPriceToman } from '@/lib/format';
import type { Coupon, CouponScope } from '@/types';

const SCOPES: { value: CouponScope; fa: string; en: string }[] = [
  { value: 'membership', fa: 'عضویت', en: 'Membership' },
  { value: 'training', fa: 'تمرین', en: 'Training' },
  { value: 'pool', fa: 'استخر', en: 'Pool' },
  { value: 'snow', fa: 'اتاق برف', en: 'Snow' },
  { value: 'massage', fa: 'ماساژ', en: 'Massage' },
  { value: 'salon', fa: 'سالن زیبایی', en: 'Salon' },
  { value: 'carwash', fa: 'کارواش', en: 'Carwash' },
  { value: 'spa', fa: 'اسپا', en: 'Spa' },
  { value: 'recovery', fa: 'ریکاوری', en: 'Recovery' },
  { value: 'food', fa: 'غذا', en: 'Food' }
];

function blank(): Coupon {
  return {
    id: `coupon-${Date.now()}`,
    code: '',
    kind: 'percentage',
    value: 10,
    minAmount: 0,
    maxDiscount: undefined,
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    perUserLimit: 1,
    scopes: ['food'],
    active: true,
    descriptionFa: '',
    descriptionEn: '',
    usages: []
  };
}

export default function AdminCoupons() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const saveCoupon = useDatabase((s) => s.saveCoupon);
  const deleteCoupon = useDatabase((s) => s.deleteCoupon);
  const [editing, setEditing] = useState<Coupon | null>(null);

  const save = () => {
    if (!editing) return;
    if (!editing.code.trim() || editing.value <= 0) {
      toast(fa ? 'کد و مقدار تخفیف الزامی است.' : 'Code and discount value are required.', 'error');
      return;
    }
    saveCoupon({ ...editing, code: editing.code.trim().toUpperCase(), maxDiscount: editing.maxDiscount || undefined }, me?.id ?? 'u-admin');
    toast(fa ? 'کد تخفیف ذخیره شد.' : 'Coupon saved.');
    setEditing(null);
  };

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'موتور تخفیف' : 'Discount engine'}
        title={fa ? 'کدهای تخفیف' : 'Discount codes'}
        subtitle={
          fa
            ? 'درصدی یا مبلغ ثابت، با سقف، حداقل خرید، بازه زمانی و محدوده سرویس. کدها روی هم انباشته نمی‌شوند.'
            : 'Percentage or fixed amount with caps, minimum spend, date range and service scope. Codes do not stack.'
        }
        actions={
          <Button onClick={() => setEditing(blank())}>
            <Plus className="size-4" /> {fa ? 'کد جدید' : 'New code'}
          </Button>
        }
      />

      {db.coupons.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {db.coupons.map((coupon) => {
            const expired = new Date(coupon.endsAt).getTime() < Date.now();
            const used = coupon.usages.length;
            return (
              <Card key={coupon.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <TicketPercent className="size-4 text-lime" />
                      <span className="font-mono text-sm font-bold tracking-wider">{coupon.code}</span>
                      <Badge tone={!coupon.active ? 'muted' : expired ? 'coral' : 'lime'}>
                        {!coupon.active ? (fa ? 'غیرفعال' : 'Inactive') : expired ? (fa ? 'منقضی' : 'Expired') : fa ? 'فعال' : 'Active'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-white/45">{fa ? coupon.descriptionFa : coupon.descriptionEn}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" onClick={() => setEditing(coupon)} aria-label="edit">
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        deleteCoupon(coupon.id, me?.id ?? 'u-admin');
                        toast(fa ? 'کد حذف شد.' : 'Coupon deleted.');
                      }}
                      aria-label="delete"
                    >
                      <Trash2 className="size-4 text-coral" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-white/45">
                  <span>
                    {fa ? 'مقدار' : 'Value'}: <b className="text-white/70">{coupon.kind === 'percentage' ? `${coupon.value}%` : formatPriceToman(coupon.value, fa)}</b>
                  </span>
                  <span>
                    {fa ? 'حداقل خرید' : 'Min spend'}: <b className="text-white/70">{formatPriceToman(coupon.minAmount, fa)}</b>
                  </span>
                  <span>
                    {fa ? 'سقف' : 'Cap'}: <b className="text-white/70">{coupon.maxDiscount ? formatPriceToman(coupon.maxDiscount, fa) : fa ? 'ندارد' : 'None'}</b>
                  </span>
                  <span>
                    {fa ? 'استفاده' : 'Used'}: <b className="text-white/70">{used}{coupon.totalLimit ? ` / ${coupon.totalLimit}` : ''}</b>
                  </span>
                  <span className="col-span-2">
                    {fa ? 'محدوده' : 'Scope'}: {coupon.scopes.map((s) => SCOPES.find((x) => x.value === s)?.[fa ? 'fa' : 'en'] ?? s).join('، ')}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<TicketPercent className="size-6" />} title={fa ? 'کد تخفیفی ثبت نشده' : 'No coupons yet'} />
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={fa ? 'کد تخفیف' : 'Discount code'} wide>
        {editing ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={fa ? 'کد' : 'Code'}>
              <Input dir="ltr" value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value })} />
            </Field>
            <Field label={fa ? 'نوع' : 'Type'}>
              <Select value={editing.kind} onChange={(e) => setEditing({ ...editing, kind: e.target.value as Coupon['kind'] })}>
                <option value="percentage">{fa ? 'درصدی' : 'Percentage'}</option>
                <option value="fixed">{fa ? 'مبلغ ثابت' : 'Fixed amount'}</option>
              </Select>
            </Field>
            <Field label={fa ? 'مقدار' : 'Value'}>
              <Input type="number" min={1} value={editing.value} onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })} />
            </Field>
            <Field label={fa ? 'حداقل خرید' : 'Minimum spend'}>
              <Input type="number" min={0} value={editing.minAmount} onChange={(e) => setEditing({ ...editing, minAmount: Number(e.target.value) })} />
            </Field>
            <Field label={fa ? 'سقف تخفیف (اختیاری)' : 'Max discount (optional)'}>
              <Input
                type="number"
                min={0}
                value={editing.maxDiscount ?? ''}
                onChange={(e) => setEditing({ ...editing, maxDiscount: e.target.value ? Number(e.target.value) : undefined })}
              />
            </Field>
            <Field label={fa ? 'سقف کل استفاده (اختیاری)' : 'Total limit (optional)'}>
              <Input
                type="number"
                min={0}
                value={editing.totalLimit ?? ''}
                onChange={(e) => setEditing({ ...editing, totalLimit: e.target.value ? Number(e.target.value) : undefined })}
              />
            </Field>
            <Field label={fa ? 'سقف هر کاربر' : 'Per-user limit'}>
              <Input type="number" min={1} value={editing.perUserLimit} onChange={(e) => setEditing({ ...editing, perUserLimit: Number(e.target.value) })} />
            </Field>
            <Field label={fa ? 'تاریخ شروع' : 'Start date'}>
              <Input
                type="date"
                value={editing.startsAt.slice(0, 10)}
                onChange={(e) => setEditing({ ...editing, startsAt: new Date(`${e.target.value}T00:00:00`).toISOString() })}
              />
            </Field>
            <Field label={fa ? 'تاریخ پایان' : 'End date'}>
              <Input
                type="date"
                value={editing.endsAt.slice(0, 10)}
                onChange={(e) => setEditing({ ...editing, endsAt: new Date(`${e.target.value}T23:59:59`).toISOString() })}
              />
            </Field>
            <Field label={fa ? 'توضیح فارسی' : 'Persian description'} className="sm:col-span-2">
              <Input value={editing.descriptionFa} onChange={(e) => setEditing({ ...editing, descriptionFa: e.target.value })} />
            </Field>
            <Field label={fa ? 'توضیح انگلیسی' : 'English description'} className="sm:col-span-2">
              <Input dir="ltr" value={editing.descriptionEn} onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <span className="label">{fa ? 'سرویس‌های مجاز' : 'Allowed services'}</span>
              <div className="flex flex-wrap gap-2">
                {SCOPES.map((scope) => {
                  const checked = editing.scopes.includes(scope.value);
                  return (
                    <label key={scope.value} className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px]">
                      <input
                        type="checkbox"
                        className="size-3.5 accent-lime"
                        checked={checked}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            scopes: e.target.checked ? [...editing.scopes, scope.value] : editing.scopes.filter((s) => s !== scope.value)
                          })
                        }
                      />
                      {fa ? scope.fa : scope.en}
                    </label>
                  );
                })}
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs sm:col-span-2">
              <input type="checkbox" className="size-4 accent-lime" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
              {fa ? 'کد فعال باشد' : 'Coupon is active'}
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                {fa ? 'انصراف' : 'Cancel'}
              </Button>
              <Button onClick={save}>{fa ? 'ذخیره کد' : 'Save coupon'}</Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
