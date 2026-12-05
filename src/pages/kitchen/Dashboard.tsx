import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlarmClock, ChefHat, CircleCheck, CircleX, CookingPot, PackageCheck, Timer } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, EmptyState, PageHeader, StatCard, Tabs } from '@/components/ui';
import type { FoodOrder, OrderStatus } from '@/types';
import { cn } from '@/lib/utils';

const STATUS_LABELS: Record<OrderStatus, { fa: string; en: string }> = {
  new: { fa: 'جدید', en: 'New' },
  accepted: { fa: 'پذیرفته شد', en: 'Accepted' },
  preparing: { fa: 'در حال آماده‌سازی', en: 'Preparing' },
  ready: { fa: 'آماده تحویل', en: 'Ready' },
  served: { fa: 'تحویل حضوری', en: 'Served' },
  picked_up: { fa: 'تحویل گرفته شد', en: 'Picked up' },
  completed: { fa: 'تکمیل شد', en: 'Completed' },
  cancelled: { fa: 'لغو شد', en: 'Cancelled' },
  rejected: { fa: 'رد شد', en: 'Rejected' }
};

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; fa: string; en: string }[]>> = {
  new: [
    { status: 'accepted', fa: 'پذیرش سفارش', en: 'Accept order' },
    { status: 'rejected', fa: 'رد سفارش', en: 'Reject' }
  ],
  accepted: [{ status: 'preparing', fa: 'شروع آماده‌سازی', en: 'Start preparing' }],
  preparing: [{ status: 'ready', fa: 'آماده شد', en: 'Mark ready' }],
  ready: [
    { status: 'served', fa: 'تحویل در سالن', en: 'Served at table' },
    { status: 'picked_up', fa: 'تحویل بیرون‌بر', en: 'Picked up' }
  ],
  served: [{ status: 'completed', fa: 'تکمیل', en: 'Complete' }],
  picked_up: [{ status: 'completed', fa: 'تکمیل', en: 'Complete' }]
};

function tone(status: OrderStatus) {
  if (status === 'new') return 'teal' as const;
  if (status === 'preparing' || status === 'accepted') return 'amber' as const;
  if (status === 'ready') return 'lime' as const;
  if (status === 'cancelled' || status === 'rejected') return 'coral' as const;
  return 'neutral' as const;
}

function timeLabel(iso: string, fa: boolean) {
  return new Date(iso).toLocaleTimeString(fa ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit' });
}

export default function KitchenDashboard() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const setOrderStatus = useDatabase((s) => s.setOrderStatus);
  const [tab, setTab] = useState<'live' | 'history'>('live');

  const live = useMemo(
    () => db.foodOrders.filter((o) => !['completed', 'cancelled', 'rejected'].includes(o.status)),
    [db.foodOrders]
  );
  const history = useMemo(
    () => db.foodOrders.filter((o) => ['completed', 'cancelled', 'rejected'].includes(o.status)).slice(0, 20),
    [db.foodOrders]
  );

  const now = Date.now();
  const overdue = live.filter(
    (o) => new Date(o.scheduledAt).getTime() < now && !['ready'].includes(o.status)
  ).length;

  const stockRows = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return db.menuItems
      .slice(0, 8)
      .map((item) => {
        const sold = db.foodOrders
          .filter((o) => o.createdAt.slice(0, 10) === today && !['cancelled', 'rejected'].includes(o.status))
          .flatMap((o) => o.items)
          .filter((line) => line.itemId === item.id)
          .reduce((sum, line) => sum + line.qty, 0);
        return { item, sold, left: Math.max(0, item.stockDaily - sold) };
      });
  }, [db.foodOrders, db.menuItems]);

  const advance = (order: FoodOrder, status: OrderStatus) => {
    setOrderStatus(order.id, status, me?.id ?? 'u-chef');
    toast(
      fa
        ? `${STATUS_LABELS[status].fa} — ${order.code}`
        : `${STATUS_LABELS[status].en} — ${order.code}`,
      'success'
    );
  };

  const orderCard = (order: FoodOrder) => {
    const member = db.users.find((u) => u.id === order.userId);
    const isLate = new Date(order.scheduledAt).getTime() < now && order.status !== 'ready';
    const options = NEXT[order.status] ?? [];
    return (
      <Card key={order.id} className={cn('space-y-3', isLate && 'border-coral/40 bg-coral/[0.04]')}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold tracking-wide">{order.code}</span>
              <Badge tone={tone(order.status)}>{fa ? STATUS_LABELS[order.status].fa : STATUS_LABELS[order.status].en}</Badge>
              {isLate ? (
                <Badge tone="coral">
                  <AlarmClock className="size-3" /> {fa ? 'تأخیر' : 'Late'}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-white/45">
              {member ? (fa ? member.nameFa : member.nameEn) : order.userId} ·{' '}
              {order.fulfillment === 'dine_in' ? (fa ? 'سرو در باشگاه' : 'Dine in') : fa ? 'بیرون‌بر' : 'Takeaway'}
            </p>
          </div>
          <div className="text-end">
            <p className="flex items-center gap-1 text-sm font-bold">
              <Timer className="size-4 text-white/40" /> {timeLabel(order.scheduledAt, fa)}
            </p>
            <p className="text-[11px] text-white/40">
              {fa ? 'ثبت' : 'Placed'} {timeLabel(order.createdAt, fa)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <ul className="space-y-1.5 text-xs">
            {order.items.map((line) => (
              <li key={line.itemId} className="flex items-center justify-between gap-2">
                <span>
                  <span className="font-semibold">{fa ? line.nameFa : line.nameEn}</span>
                  <span className="text-white/35"> × {line.qty}</span>
                </span>
                <span className="text-white/45">{line.kcal * line.qty} kcal</span>
              </li>
            ))}
          </ul>
          {order.note ? (
            <p className="mt-2 border-t border-white/10 pt-2 text-[11px] text-warn/80">
              {fa ? 'یادداشت عضو: ' : 'Member note: '}
              {order.note}
            </p>
          ) : null}
        </div>

        {options.length ? (
          <div className="flex flex-wrap gap-2">
            {options.map((option) => (
              <Button
                key={option.status}
                size="sm"
                variant={option.status === 'rejected' ? 'danger' : 'primary'}
                onClick={() => advance(order, option.status)}
              >
                {fa ? option.fa : option.en}
              </Button>
            ))}
            {['new', 'accepted', 'preparing'].includes(order.status) ? (
              <Button size="sm" variant="danger" onClick={() => advance(order, 'cancelled')}>
                {fa ? 'لغو سفارش' : 'Cancel'}
              </Button>
            ) : null}
          </div>
        ) : null}
      </Card>
    );
  };

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'عملیات آشپزخانه' : 'Kitchen operations'}
        title={fa ? 'صف سفارش‌های آشپزخانه' : 'Kitchen order queue'}
        subtitle={
          fa
            ? 'سفارش‌ها را از ثبت تا تحویل پیش ببرید؛ تأخیرها و موجودی روز به‌صورت زنده محاسبه می‌شود.'
            : 'Move orders from placement to hand-off. Delays and daily stock are calculated live.'
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={fa ? 'در صف' : 'In queue'} value={live.length} icon={<ChefHat className="size-5" />} />
        <StatCard
          label={fa ? 'در حال پخت' : 'Cooking'}
          value={live.filter((o) => o.status === 'preparing').length}
          icon={<CookingPot className="size-5" />}
          tone="amber"
        />
        <StatCard
          label={fa ? 'آماده تحویل' : 'Ready'}
          value={live.filter((o) => o.status === 'ready').length}
          icon={<PackageCheck className="size-5" />}
          tone="teal"
        />
        <StatCard label={fa ? 'تأخیر' : 'Late'} value={overdue} icon={<AlarmClock className="size-5" />} tone="coral" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div>
          <Tabs
            className="mb-4"
            value={tab}
            onChange={(key) => setTab(key as 'live' | 'history')}
            tabs={[
              { key: 'live', label: fa ? 'سفارش‌های فعال' : 'Live orders', count: live.length },
              { key: 'history', label: fa ? 'تاریخچه امروز' : 'Recent history', count: history.length }
            ]}
          />
          {tab === 'live' ? (
            live.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {live.map(orderCard)}
              </div>
            ) : (
              <EmptyState icon={<CircleCheck className="size-6" />} title={fa ? 'صف خالی است' : 'The queue is clear'} description={fa ? 'سفارش جدیدی در انتظار نیست.' : 'No orders are waiting right now.'} />
            )
          ) : history.length ? (
            <div className="space-y-3">{history.map(orderCard)}</div>
          ) : (
            <EmptyState icon={<CircleX className="size-6" />} title={fa ? 'تاریخچه‌ای نیست' : 'No history yet'} />
          )}
        </div>

        <Card className="h-fit">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
            <PackageCheck className="size-4 text-teal" />
            {fa ? 'موجودی روز' : "Today's stock"}
          </h3>
          <div className="space-y-2">
            {stockRows.map(({ item, sold, left }) => (
              <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate">{fa ? item.nameFa : item.nameEn}</span>
                <span className={cn('shrink-0 font-semibold', left === 0 ? 'text-coral' : left < 4 ? 'text-warn' : 'text-white/60')}>
                  {fa ? `${left} از ${item.stockDaily}` : `${left} / ${item.stockDaily}`}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 border-t border-white/10 pt-3 text-[11px] text-white/35">
            {fa
              ? 'موجودی از تعداد فروش امروز کسر می‌شود و با لغو سفارش برمی‌گردد.'
              : "Stock is deducted from today's sales and returns when an order is cancelled."}
          </p>
        </Card>
      </div>
    </>
  );
}
