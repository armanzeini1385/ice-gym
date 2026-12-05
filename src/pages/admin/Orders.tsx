import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlarmClock, ChefHat, PackageCheck, Receipt, WalletCards } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, EmptyState, PageHeader, StatCard, Tabs } from '@/components/ui';
import { formatPriceToman } from '@/lib/format';
import type { FoodOrder, OrderStatus } from '@/types';

const STATUS_LABELS: Record<OrderStatus, { fa: string; en: string }> = {
  new: { fa: 'جدید', en: 'New' },
  accepted: { fa: 'پذیرفته شد', en: 'Accepted' },
  preparing: { fa: 'در حال آماده‌سازی', en: 'Preparing' },
  ready: { fa: 'آماده', en: 'Ready' },
  served: { fa: 'سرو شد', en: 'Served' },
  picked_up: { fa: 'تحویل شد', en: 'Picked up' },
  completed: { fa: 'تکمیل', en: 'Completed' },
  cancelled: { fa: 'لغو', en: 'Cancelled' },
  rejected: { fa: 'رد', en: 'Rejected' }
};

const FLOW: OrderStatus[] = ['new', 'accepted', 'preparing', 'ready', 'served', 'completed'];

export default function AdminOrders() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const setOrderStatus = useDatabase((s) => s.setOrderStatus);
  const cancelFoodOrder = useDatabase((s) => s.cancelFoodOrder);
  const [tab, setTab] = useState<'active' | 'all'>('active');

  const rows = useMemo(() => {
    const list = [...db.foodOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return tab === 'active'
      ? list.filter((o) => !['completed', 'cancelled', 'rejected', 'served', 'picked_up'].includes(o.status))
      : list;
  }, [db.foodOrders, tab]);

  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = db.foodOrders.filter((o) => o.createdAt.slice(0, 10) === today);
  const revenue = todayOrders.filter((o) => !['cancelled', 'rejected'].includes(o.status)).reduce((sum, o) => sum + o.total, 0);

  const nextStatus = (order: FoodOrder): OrderStatus | undefined => {
    if (order.status === 'ready') return order.fulfillment === 'takeaway' ? 'picked_up' : 'served';
    const index = FLOW.indexOf(order.status);
    return index >= 0 && index < FLOW.length - 1 ? FLOW[index + 1] : undefined;
  };

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'مدیریت سفارش‌ها' : 'Order management'}
        title={fa ? 'سفارش‌های غذا' : 'Food orders'}
        subtitle={fa ? 'پیگیری سفارش‌ها، درآمد روز و لغو مجاز پیش از تحویل.' : 'Track orders, daily revenue, and cancellations before hand-off.'}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={fa ? 'سفارش امروز' : "Today's orders"} value={todayOrders.length} icon={<Receipt className="size-5" />} />
        <StatCard label={fa ? 'درآمد امروز' : "Today's revenue"} value={formatPriceToman(revenue, fa)} icon={<WalletCards className="size-5" />} tone="teal" />
        <StatCard label={fa ? 'در صف' : 'Queued'} value={db.foodOrders.filter((o) => ['new', 'accepted'].includes(o.status)).length} icon={<ChefHat className="size-5" />} tone="amber" />
        <StatCard label={fa ? 'آماده' : 'Ready'} value={db.foodOrders.filter((o) => o.status === 'ready').length} icon={<PackageCheck className="size-5" />} />
      </div>

      <Tabs
        className="mb-4"
        value={tab}
        onChange={(key) => setTab(key as 'active' | 'all')}
        tabs={[
          { key: 'active', label: fa ? 'فعال' : 'Active' },
          { key: 'all', label: fa ? 'همه سفارش‌ها' : 'All orders', count: db.foodOrders.length }
        ]}
      />

      {rows.length ? (
        <div className="space-y-2">
          {rows.map((order) => {
            const member = db.users.find((u) => u.id === order.userId);
            const next = nextStatus(order);
            const late = new Date(order.scheduledAt).getTime() < Date.now() && !['ready', 'served', 'picked_up', 'completed'].includes(order.status);
            return (
              <Card key={order.id} className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold">{order.code}</span>
                    <Badge tone={order.status === 'new' ? 'teal' : order.status === 'ready' ? 'lime' : order.status === 'cancelled' || order.status === 'rejected' ? 'coral' : 'neutral'}>
                      {fa ? STATUS_LABELS[order.status].fa : STATUS_LABELS[order.status].en}
                    </Badge>
                    {late ? (
                      <Badge tone="coral">
                        <AlarmClock className="size-3" /> {fa ? 'تأخیر' : 'Late'}
                      </Badge>
                    ) : null}
                    <span className="text-[11px] text-white/40">
                      {member ? (fa ? member.nameFa : member.nameEn) : order.userId}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-white/40">
                    {order.items.map((l) => `${fa ? l.nameFa : l.nameEn} ×${l.qty}`).join(' · ')}
                  </p>
                  <p className="mt-1 text-[11px] text-white/45">
                    {formatPriceToman(order.total, fa)}
                    {order.discountAmount > 0 ? ` · ${fa ? 'تخفیف' : 'discount'} ${formatPriceToman(order.discountAmount, fa)}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {next && !['cancelled', 'rejected', 'completed'].includes(order.status) ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setOrderStatus(order.id, next, me?.id ?? 'u-admin');
                        toast(fa ? STATUS_LABELS[next].fa : STATUS_LABELS[next].en);
                      }}
                    >
                      {fa ? STATUS_LABELS[next].fa : STATUS_LABELS[next].en}
                    </Button>
                  ) : null}
                  {!['completed', 'cancelled', 'served', 'picked_up'].includes(order.status) ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        cancelFoodOrder(order.id, me?.id ?? 'u-admin');
                        toast(fa ? 'سفارش لغو شد.' : 'Order cancelled.');
                      }}
                    >
                      {fa ? 'لغو' : 'Cancel'}
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<Receipt className="size-6" />} title={fa ? 'سفارشی یافت نشد' : 'No orders found'} />
      )}
    </>
  );
}
