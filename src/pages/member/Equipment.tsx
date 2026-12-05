import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { QrCode, Search, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useDatabase } from '@/stores/database';
import type { Equipment } from '@/types';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function EquipmentGuide() {
  const { t, i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [qrItem, setQrItem] = useState<Equipment | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(db.equipment.map((e) => (fa ? e.categoryFa : e.categoryEn)))),
    [db.equipment, fa]
  );

  const filtered = db.equipment.filter((equipment) => {
    const q = query.trim().toLowerCase();
    const name = fa ? equipment.nameFa : equipment.nameEn;
    const cat = fa ? equipment.categoryFa : equipment.categoryEn;
    if (category !== 'all' && cat !== category) return false;
    if (!q) return true;
    return (
      name.toLowerCase().includes(q) ||
      equipment.nameEn.toLowerCase().includes(q) ||
      cat.toLowerCase().includes(q) ||
      (fa ? equipment.musclesFa : equipment.musclesEn).some((m) => m.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      <PageHeader title={t('equipment.title')} subtitle={t('equipment.subtitle')} />

      <Card className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
          <input
            className="input pr-10"
            placeholder={t('equipment.findEquipment')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategory('all')}
            className={cn('rounded-lg px-2.5 py-1 text-[11px]', category === 'all' ? 'bg-lime text-ink-950' : 'bg-white/5 text-white/55')}
          >
            {t('equipment.allCategories')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={cn('rounded-lg px-2.5 py-1 text-[11px]', category === cat ? 'bg-teal/20 text-teal' : 'bg-white/5 text-white/55')}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((equipment) => (
          <Card key={equipment.id} className="card-hover flex flex-col overflow-hidden !p-0">
            <div className="relative h-32 overflow-hidden bg-white/5">
              {equipment.image ? (
                <img src={equipment.image} alt={fa ? equipment.nameFa : equipment.nameEn} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-white/15">
                  <ShieldCheck className="size-10" />
                </div>
              )}
              <span className="absolute right-2 top-2 rounded-lg bg-scrim/80 px-2 py-1 text-[10px] text-on-scrim/60">
                {fa ? equipment.categoryFa : equipment.categoryEn}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div>
                <p className="text-sm font-bold">{fa ? equipment.nameFa : equipment.nameEn}</p>
                <p className="mt-0.5 text-[10px] text-white/35">{fa ? equipment.nameEn : equipment.nameFa}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                {(fa ? equipment.musclesFa : equipment.musclesEn).slice(0, 3).map((muscle) => (
                  <span key={muscle} className="chip">{muscle}</span>
                ))}
              </div>
              <div className="mt-auto flex gap-2">
                <Link to={`/q/${equipment.slug}`} target="_blank" className="flex-1">
                  <Button size="sm" variant="outline" className="w-full">
                    {t('equipment.openGuide')}
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={() => setQrItem(equipment)} title={t('equipment.qrTitle')}>
                  <QrCode className="size-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card className="py-10 text-center text-sm text-white/40">{t('equipment.notFound')}</Card>
      )}

      <Card className="flex items-start gap-3 border-teal/20 bg-teal/5">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal" />
        <div>
          <p className="text-xs font-bold text-teal">{t('equipment.safety')}</p>
          <p className="mt-1 text-[11px] leading-5 text-white/50">{t('equipment.safetyText')}</p>
        </div>
      </Card>

      <Modal open={Boolean(qrItem)} onClose={() => setQrItem(null)} title={t('equipment.qrTitle')}>
        {qrItem && (
          <div className="space-y-4 text-center">
            <p className="text-sm font-bold">{fa ? qrItem.nameFa : qrItem.nameEn}</p>
            <div className="mx-auto w-fit rounded-2xl bg-white p-4">
              <QRCodeSVG value={`${window.location.origin}/q/${qrItem.slug}`} size={160} />
            </div>
            <p className="text-[11px] leading-5 text-white/40">{t('equipment.qrDesc')}</p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => window.print()}>
                {t('equipment.printQr')}
              </Button>
              <Link to={`/q/${qrItem.slug}`} target="_blank" className="flex-1">
                <Button className="w-full">{t('equipment.openGuide')}</Button>
              </Link>
            </div>
            <p className="text-[10px] text-white/30" dir="ltr">
              {window.location.origin}/q/{qrItem.slug}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
