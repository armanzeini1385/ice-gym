import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChefHat,
  Clock,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Timer,
  Trash2,
  UtensilsCrossed
} from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { useUi } from '@/stores/ui';
import { soldToday, workoutWindow } from '@/lib/food';
import { formatCurrency, formatNumber, formatTime, toPersianDigits } from '@/lib/format';
import { dayKey } from '@/lib/utils';
import { Badge, Button, Card, EmptyState, Input, PageHeader, Select, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { DeliveryTiming, FoodOrder, MenuCategory } from '@/types';

const CATEGORY_LABELS: Record<MenuCategory, { fa: string; en: string }> = {
  pre_workout: { fa: 'پیش از تمرین', en: 'Pre-workout' },
  intra_workout: { fa: 'حین تمرین', en: 'Intra-workout' },
  post_workout: { fa: 'پس از تمرین', en: 'Post-workout' },
  main: { fa: 'غذای اصلی', en: 'Main' },
  diet: { fa: 'رژیمی', en: 'Diet' },
  protein: { fa: 'پروتئین', en: 'Protein' },
  snack: { fa: 'میان‌وعده', en: 'Snack' },
  drink: { fa: 'نوشیدنی', en: 'Drink' },
  supplement: { fa: 'مکمل', en: 'Supplement' }
};

const TIMING_LABELS: Record<DeliveryTiming, { fa: string; en: string }> = {
  start: { fa: 'ابتدای تمرین', en: 'Workout start' },
  mid: { fa: 'میانه تمرین', en: 'Workout middle' },
  end: { fa: 'پایان تمرین', en: 'Workout end' },
  after: { fa: 'بعد از تمرین', en: 'After workout' },
  custom: { fa: 'زمان دلخواه', en: 'Custom time' }
};

const SOURCE_LABELS: Record<'session' | 'reservation' | 'plan' | 'none', { fa: string; en: string }> = {
  session: { fa: 'تمرین در جریان', en: 'Active workout' },
  reservation: { fa: 'رزرو امروز', en: "Today's reservation" },
  plan: { fa: 'برنامه تمرین', en: 'Training plan' },
  none: { fa: 'بدون تمرین', en: 'No workout' }
};

const STATUS_LABELS: Record<FoodOrder['status'], { fa: string; en: string }> = {
  new: { fa: 'ثبت شد', en: 'New' },
  accepted: { fa: 'پذیرفته شد', en: 'Accepted' },
  preparing: { fa: 'در حال آماده‌سازی', en: 'Preparing' },
  ready: { fa: 'آماده تحویل', en: 'Ready' },
  served: { fa: 'سرو شد', en: 'Served' },
  picked_up: { fa: 'تحویل گرفته شد', en: 'Picked up' },
  completed: { fa: 'تکمیل شد', en: 'Completed' },
  cancelled: { fa: 'لغو شد', en: 'Cancelled' },
  rejected: { fa: 'رد شد', en: 'Rejected' }
};

export default function FoodPage() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const toast = useUi((s) => s.toast);
  const me = db.users.find((u) => u.id === db.currentUserId);
  const createFoodOrder = useDatabase((s) => s.createFoodOrder);
  const cancelFoodOrder = useDatabase((s) => s.cancelFoodOrder);

  const [category, setCategory] = useState<'all' | MenuCategory>('all');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [fulfillment, setFulfillment] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [timing, setTiming] = useState<DeliveryTiming>('after');
  const [customTime, setCustomTime] = useState('');
  const [coupon, setCoupon] = useState('');
  const [note, setNote] = useState('');

  const today = dayKey(new Date());
  const window = me ? workoutWindow(db, me.id) : null;

  const menu = useMemo(
    () =>
      db.menuItems
        .filter((m) => m.active)
        .filter((m) => category === 'all' || m.category === category)
        .filter((m) => {
          if (!query.trim()) return true;
          const q = query.trim().toLowerCase();
          return (
            m.nameFa.toLowerCase().includes(q) ||
            m.nameEn.toLowerCase().includes(q) ||
            m.tags.some((tag) => tag.toLowerCase().includes(q))
          );
        }),
    [db.menuItems, category, query]
  );

  const myOrders = db.foodOrders
    .filter((o) => o.userId === me?.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (!me) return null;

  const lines = Object.entries(cart)
    .map(([id, qty]) => {
      const item = db.menuItems.find((m) => m.id === id);
      return item ? { item, qty } : null;
    })
    .filter((line): line is { item: (typeof db.menuItems)[number]; qty: number } => Boolean(line) && line!.qty > 0);

  const subtotal = lines.reduce((sum, line) => sum + line.item.price * line.qty, 0);
  const cartCount = lines.reduce((sum, line) => sum + line.qty, 0);
  const macros = lines.reduce(
    (acc, line) => ({
      kcal: acc.kcal + line.item.kcal * line.qty,
      protein: acc.protein + line.item.protein * line.qty
    }),
    { kcal: 0, protein: 0 }
  );

  const setQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const submit = () => {
    if (!cartCount) {
      toast(fa ? 'سبد سفارش خالی است.' : 'Your cart is empty.', 'error');
      return;
    }
    const result = createFoodOrder({
      userId: me.id,
      items: lines.map((line) => ({ itemId: line.item.id, qty: line.qty })),
      fulfillment,
      timing,
      customTime: timing === 'custom' ? customTime : undefined,
      couponCode: coupon.trim() || undefined,
      note: note.trim() || undefined
    });
    if (!result.ok) {
      const suggestion = result.suggestedTime
        ? fa
          ? ` نزدیک‌ترین زمان ممکن: ${toPersianDigits(result.suggestedTime, true)}`
          : ` Closest possible time: ${result.suggestedTime}`
        : '';
      toast(`${fa ? result.messageFa : result.messageEn}${suggestion}`, 'error');
      return;
    }
    toast(fa ? result.messageFa : result.messageEn, 'success');
    setCart({});
    setCoupon('');
    setNote('');
    setCustomTime('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={fa ? 'سفارش غذا و کافه باشگاه' : 'Club caf\u00e9 & food ordering'}
        subtitle={
          fa
            ? 'منوی باشگاه با ماکروها و موجودی روزانه؛ زمان تحویل با برنامه تمرین شما هماهنگ می‌شود.'
            : 'Club menu with macros and daily stock; delivery is aligned with your workout window.'
        }
      />

      {window && window.source !== 'none' ? (
        <Card className="flex flex-wrap items-center gap-2 border-teal/25 bg-teal/[0.06] py-3 text-[11px] text-teal">
          <Timer className="size-4" />
          <span className="font-semibold">{fa ? 'پنجره تمرین امروز:' : "Today's workout window:"}</span>
          <span>
            {toPersianDigits(window.startTime, fa)} — {toPersianDigits(window.endTime, fa)}
            <span className="ms-1 text-teal/70">
              ({fa ? SOURCE_LABELS[window.source].fa : SOURCE_LABELS[window.source].en})
            </span>
          </span>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={fa ? 'جستجو در منو…' : 'Search the menu…'}
              aria-label={fa ? 'جستجو در منو' : 'Search menu'}
            />
            <Select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} aria-label={fa ? 'دسته' : 'Category'}>
              <option value="all">{fa ? 'همه دسته‌ها' : 'All categories'}</option>
              {(Object.keys(CATEGORY_LABELS) as MenuCategory[]).map((key) => (
                <option key={key} value={key}>
                  {fa ? CATEGORY_LABELS[key].fa : CATEGORY_LABELS[key].en}
                </option>
              ))}
            </Select>
          </div>

          {menu.length === 0 ? (
            <Card>
              <EmptyState title={fa ? 'آیتمی یافت نشد' : 'No items found'} />
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {menu.map((item) => {
                const sold = soldToday(db, item.id, today);
                const remaining = Math.max(0, item.stockDaily - sold);
                return (
                  <Card key={item.id} className="flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold leading-6">{fa ? item.nameFa : item.nameEn}</p>
                        <Badge tone={remaining > 0 ? 'lime' : 'coral'}>
                          {remaining > 0
                            ? `${formatNumber(remaining, fa)} ${fa ? 'موجود' : 'left'}`
                            : fa
                              ? 'تمام شد'
                              : 'Sold out'}
                        </Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-white/45">
                        {fa ? item.descFa : item.descEn}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[9px] text-white/35">
                        <span className="rounded-md bg-white/5 px-1.5 py-0.5">{CATEGORY_LABELS[item.category][fa ? 'fa' : 'en']}</span>
                        <span className="rounded-md bg-white/5 px-1.5 py-0.5">
                          {formatNumber(item.kcal, fa)} {fa ? 'کالری' : 'kcal'}
                        </span>
                        <span className="rounded-md bg-white/5 px-1.5 py-0.5">
                          {formatNumber(item.protein, fa)}g {fa ? 'پروتئین' : 'protein'}
                        </span>
                        <span className="rounded-md bg-white/5 px-1.5 py-0.5">
                          <Clock className="inline size-2.5" /> {formatNumber(item.prepMinutes, fa)}′
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-lime">{formatCurrency(item.price, fa ? 'fa' : 'en')}</span>
                      {cart[item.id] ? (
                        <div className="flex items-center gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => setQty(item.id, -1)} aria-label="minus">
                            <Minus className="size-3.5" />
                          </Button>
                          <span className="w-5 text-center text-xs font-bold">{toPersianDigits(cart[item.id], fa)}</span>
                          <Button size="sm" variant="outline" onClick={() => setQty(item.id, 1)} aria-label="plus" disabled={cart[item.id] >= remaining}>
                            <Plus className="size-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <Button size="sm" variant="outline" disabled={remaining === 0} onClick={() => setQty(item.id, 1)}>
                          <Plus className="size-3.5" /> {fa ? 'افزودن' : 'Add'}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 text-sm font-bold">
                <ShoppingBag className="size-4 text-lime" /> {fa ? 'سفارش‌های من' : 'My orders'}
              </p>
              <Badge tone="teal">{formatNumber(myOrders.length, fa)}</Badge>
            </div>
            {myOrders.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-white/35">{fa ? 'هنوز سفارشی ثبت نکرده‌اید.' : 'No orders yet.'}</p>
            ) : (
              <div className="space-y-2">
                {myOrders.slice(0, 8).map((order) => (
                  <div key={order.id} className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-white/75">
                        {order.code} · {formatNumber(order.items.reduce((n, i) => n + i.qty, 0), fa)} {fa ? 'آیتم' : 'items'}
                      </p>
                      <Badge tone={order.status === 'cancelled' || order.status === 'rejected' ? 'coral' : order.status === 'completed' ? 'teal' : 'amber'}>
                        {STATUS_LABELS[order.status][fa ? 'fa' : 'en']}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[10px] text-white/35">
                      {fa ? (order.fulfillment === 'dine_in' ? 'سرو در باشگاه' : 'بیرون‌بر') : order.fulfillment === 'dine_in' ? 'Dine-in' : 'Takeaway'}
                      {' · '}
                      {fa ? TIMING_LABELS[order.timing].fa : TIMING_LABELS[order.timing].en}
                      {' · '}
                      {formatTime(new Date(order.scheduledAt), fa ? 'fa' : 'en')}
                      {' · '}
                      {formatCurrency(order.total, fa ? 'fa' : 'en')}
                    </p>
                    {order.items.map((line) => (
                      <p key={line.itemId} className="mt-1 text-[10px] text-white/45">
                        {fa ? line.nameFa : line.nameEn} × {toPersianDigits(line.qty, fa)}
                      </p>
                    ))}
                    {['new', 'accepted'].includes(order.status) ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="mt-2 text-coral"
                        onClick={() => {
                          cancelFoodOrder(order.id, me.id);
                          toast(fa ? 'سفارش لغو شد.' : 'Order cancelled.', 'info');
                        }}
                      >
                        <Trash2 className="size-3.5" /> {fa ? 'لغو سفارش' : 'Cancel order'}
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card className="h-fit space-y-3 lg:sticky lg:top-24">
          <p className="flex items-center gap-2 text-sm font-bold">
            <UtensilsCrossed className="size-4 text-lime" /> {fa ? 'سبد سفارش' : 'Order cart'}
          </p>

          {lines.length === 0 ? (
            <p className="py-6 text-center text-[11px] text-white/35">{fa ? 'سبد خالی است.' : 'Cart is empty.'}</p>
          ) : (
            <div className="space-y-2">
              {lines.map(({ item, qty }) => (
                <div key={item.id} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-white/60">{fa ? item.nameFa : item.nameEn}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    <button className="rounded-md bg-white/5 p-1 text-white/50" onClick={() => setQty(item.id, -1)} aria-label="minus">
                      <Minus className="size-3" />
                    </button>
                    <span className="w-4 text-center font-bold">{toPersianDigits(qty, fa)}</span>
                    <button className="rounded-md bg-white/5 p-1 text-white/50" onClick={() => setQty(item.id, 1)} aria-label="plus">
                      <Plus className="size-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="divider" />
          <div className="grid grid-cols-2 gap-2 text-[10px] text-white/40">
            <span>{fa ? 'کالری' : 'Kcal'}: {formatNumber(macros.kcal, fa)}</span>
            <span>{fa ? 'پروتئین' : 'Protein'}: {formatNumber(macros.protein, fa)}g</span>
          </div>

          <label className="block text-[10px] text-white/40">
            {fa ? 'نحوه تحویل' : 'Fulfillment'}
            <Select className="mt-1" value={fulfillment} onChange={(e) => setFulfillment(e.target.value as typeof fulfillment)}>
              <option value="dine_in">{fa ? 'سرو در باشگاه' : 'Dine-in'}</option>
              <option value="takeaway">{fa ? 'بیرون‌بر' : 'Takeaway'}</option>
            </Select>
          </label>

          <label className="block text-[10px] text-white/40">
            {fa ? 'زمان تحویل نسبت به تمرین' : 'Delivery timing'}
            <Select className="mt-1" value={timing} onChange={(e) => setTiming(e.target.value as DeliveryTiming)}>
              {(Object.keys(TIMING_LABELS) as DeliveryTiming[]).map((key) => (
                <option key={key} value={key}>
                  {fa ? TIMING_LABELS[key].fa : TIMING_LABELS[key].en}
                </option>
              ))}
            </Select>
          </label>

          {timing === 'custom' ? (
            <Input type="time" value={customTime} onChange={(e) => setCustomTime(e.target.value)} aria-label={fa ? 'ساعت دلخواه' : 'Custom time'} />
          ) : null}

          <label className="block text-[10px] text-white/40">
            {fa ? 'کد تخفیف' : 'Discount code'}
            <div className="relative mt-1">
              <Tag className="absolute end-2 top-1/2 size-3.5 -translate-y-1/2 text-white/25" />
              <Input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="KEIVAN..." className="pe-8" />
            </div>
          </label>

          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={fa ? 'توضیحات سفارش…' : 'Order notes…'} />

          <div className="flex items-center justify-between rounded-xl bg-lime/10 px-3 py-2">
            <span className="text-[11px] text-white/55">{fa ? 'جمع سبد' : 'Subtotal'}</span>
            <span className="text-sm font-extrabold text-lime">{formatCurrency(subtotal, fa ? 'fa' : 'en')}</span>
          </div>

          <Button className="w-full" onClick={submit} disabled={!cartCount}>
            <ChefHat className="size-4" /> {fa ? 'ثبت سفارش' : 'Place order'}
          </Button>
          <p className="text-center text-[9px] leading-4 text-white/25">
            {fa
              ? 'قیمت‌ها سمت سرور محاسبه می‌شود؛ زمان پیشنهادی هرگز به‌صورت خودکار جابه‌جا نمی‌شود.'
              : 'Totals are computed server-side; suggested times are never silently moved.'}
          </p>
        </Card>
      </div>
    </div>
  );
}
