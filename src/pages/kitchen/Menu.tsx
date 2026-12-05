import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Package, Save, UtensilsCrossed } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, Input, PageHeader, StatCard } from '@/components/ui';
import type { MenuCategory, MenuItem } from '@/types';
import { cn } from '@/lib/utils';

const CATEGORY_LABELS: Record<MenuCategory, { fa: string; en: string }> = {
  pre_workout: { fa: 'پیش از تمرین', en: 'Pre-workout' },
  intra_workout: { fa: 'حین تمرین', en: 'Intra-workout' },
  post_workout: { fa: 'پس از تمرین', en: 'Post-workout' },
  main: { fa: 'غذای اصلی', en: 'Main' },
  diet: { fa: 'رژیمی', en: 'Diet' },
  protein: { fa: 'پروتئینی', en: 'Protein' },
  snack: { fa: 'میان‌وعده', en: 'Snack' },
  drink: { fa: 'نوشیدنی', en: 'Drink' },
  supplement: { fa: 'مکمل', en: 'Supplement' }
};

export default function KitchenMenu() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const saveMenuItem = useDatabase((s) => s.saveMenuItem);
  const [drafts, setDrafts] = useState<Record<string, { stockDaily: number; prepMinutes: number }>>({});

  const today = new Date().toISOString().slice(0, 10);
  const soldMap = useMemo(() => {
    const map = new Map<string, number>();
    db.foodOrders
      .filter((o) => o.createdAt.slice(0, 10) === today && !['cancelled', 'rejected'].includes(o.status))
      .flatMap((o) => o.items)
      .forEach((line) => map.set(line.itemId, (map.get(line.itemId) ?? 0) + line.qty));
    return map;
  }, [db.foodOrders, today]);

  const updateDraft = (item: MenuItem, patch: Partial<{ stockDaily: number; prepMinutes: number }>) =>
    setDrafts((prev) => ({
      ...prev,
      [item.id]: {
        stockDaily: patch.stockDaily ?? prev[item.id]?.stockDaily ?? item.stockDaily,
        prepMinutes: patch.prepMinutes ?? prev[item.id]?.prepMinutes ?? item.prepMinutes
      }
    }));

  const save = (item: MenuItem) => {
    const draft = drafts[item.id];
    if (!draft) return;
    saveMenuItem({ ...item, stockDaily: draft.stockDaily, prepMinutes: draft.prepMinutes }, me?.id ?? 'u-chef');
    toast(fa ? `موجودی ${item.nameFa} به‌روزرسانی شد.` : `${item.nameEn} stock updated.`);
  };

  const toggle = (item: MenuItem) => {
    saveMenuItem({ ...item, active: !item.active }, me?.id ?? 'u-chef');
    toast(fa ? (item.active ? 'آیتم غیرفعال شد.' : 'آیتم فعال شد.') : item.active ? 'Item disabled.' : 'Item enabled.');
  };

  const activeCount = db.menuItems.filter((m) => m.active).length;
  const lowStock = db.menuItems.filter((m) => m.active && Math.max(0, m.stockDaily - (soldMap.get(m.id) ?? 0)) <= 3).length;

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'منو و موجودی' : 'Menu & stock'}
        title={fa ? 'کنترل منوی آشپزخانه' : 'Kitchen menu control'}
        subtitle={
          fa
            ? 'موجودی روز و زمان آماده‌سازی هر آیتم را تنظیم کنید. تغییرات بلافاصله در سفارش‌گیری اعمال می‌شود.'
            : 'Adjust daily stock and prep time per item. Changes apply to ordering immediately.'
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={fa ? 'آیتم‌های فعال' : 'Active items'} value={activeCount} icon={<UtensilsCrossed className="size-5" />} />
        <StatCard label={fa ? 'کل منو' : 'Total menu'} value={db.menuItems.length} icon={<Package className="size-5" />} tone="teal" />
        <StatCard label={fa ? 'موجودی کم' : 'Low stock'} value={lowStock} tone="amber" />
        <StatCard
          label={fa ? 'فروش امروز' : "Today's sold"}
          value={[...soldMap.values()].reduce((a, b) => a + b, 0)}
          tone="lime"
        />
      </div>

      <div className="space-y-3">
        {db.menuItems.map((item) => {
          const sold = soldMap.get(item.id) ?? 0;
          const left = Math.max(0, item.stockDaily - sold);
          const draft = drafts[item.id];
          const stockValue = draft?.stockDaily ?? item.stockDaily;
          const prepValue = draft?.prepMinutes ?? item.prepMinutes;
          return (
            <Card key={item.id} className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{fa ? item.nameFa : item.nameEn}</span>
                  <Badge tone={item.active ? 'lime' : 'muted'}>{fa ? CATEGORY_LABELS[item.category].fa : CATEGORY_LABELS[item.category].en}</Badge>
                  <Badge tone={left === 0 ? 'coral' : left <= 3 ? 'amber' : 'neutral'}>
                    {fa ? `${left} باقی‌مانده` : `${left} left`}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-white/40">
                  {item.kcal} kcal · {fa ? 'پروتئین' : 'P'} {item.protein}g · {fa ? 'کربوهیدرات' : 'C'} {item.carbs}g ·{' '}
                  {fa ? 'چربی' : 'F'} {item.fat}g · {fa ? 'فروش امروز' : 'sold'} {sold}
                </p>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <label className="text-[10px] text-white/40">
                  {fa ? 'موجودی روز' : 'Daily stock'}
                  <Input
                    type="number"
                    min={0}
                    className="mt-1 h-9 w-20"
                    value={stockValue}
                    onChange={(e) => updateDraft(item, { stockDaily: Number(e.target.value) })}
                  />
                </label>
                <label className="text-[10px] text-white/40">
                  {fa ? 'زمان آماده‌سازی (دقیقه)' : 'Prep (min)'}
                  <Input
                    type="number"
                    min={0}
                    className="mt-1 h-9 w-20"
                    value={prepValue}
                    onChange={(e) => updateDraft(item, { prepMinutes: Number(e.target.value) })}
                  />
                </label>
                <Button size="sm" variant="outline" onClick={() => save(item)} disabled={!draft}>
                  <Save className="size-4" /> {fa ? 'ذخیره' : 'Save'}
                </Button>
                <Button size="sm" variant={item.active ? 'ghost' : 'teal'} className={cn(!item.active && 'text-ink-950')} onClick={() => toggle(item)}>
                  {item.active ? (fa ? 'غیرفعال' : 'Disable') : fa ? 'فعال' : 'Enable'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
