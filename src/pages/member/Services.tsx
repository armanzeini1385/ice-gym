import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Clock, MapPin, Sparkles } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { Badge, Card, PageHeader } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ServiceCategory } from '@/types';

const CATS: { key: 'all' | ServiceCategory; fa: string; en: string }[] = [
  { key: 'all', fa: 'همه', en: 'All' },
  { key: 'training', fa: 'تمرین', en: 'Training' },
  { key: 'pool', fa: 'استخر', en: 'Pool' },
  { key: 'snow', fa: 'اتاق برف', en: 'Snow' },
  { key: 'massage', fa: 'ماساژ', en: 'Massage' },
  { key: 'salon', fa: 'آرایشگاه', en: 'Salon' },
  { key: 'carwash', fa: 'کارواش', en: 'Carwash' },
  { key: 'spa', fa: 'آب‌درمانی', en: 'Spa' },
  { key: 'recovery', fa: 'ریکاوری', en: 'Recovery' }
];

export default function Services() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const [category, setCategory] = useState<'all' | ServiceCategory>('all');

  const services = useMemo(
    () => db.services.filter((s) => s.active && (category === 'all' || s.category === category)),
    [db.services, category]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={fa ? 'خدمات باشگاه' : 'Club services'}
        subtitle={fa ? 'جزئیات هر خدمت، شرایط، متخصص‌ها و مسیر رزرو.' : 'Details, requirements, specialists and booking for every service.'}
        actions={
          <Link to="/app/booking" className="btn-base h-10 bg-lime px-4 text-xs text-ink-950">
            <Sparkles className="size-4" /> {fa ? 'رزرو سریع' : 'Quick book'}
          </Link>
        }
      />

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {CATS.map((c) => (
          <button
            key={c.key}
            onClick={() => setCategory(c.key)}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition',
              category === c.key ? 'bg-lime text-ink-950' : 'border border-white/10 bg-white/5 text-white/55'
            )}
          >
            {fa ? c.fa : c.en}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {services.map((service) => {
          const space = db.spaces.find((s) => s.id === service.spaceId);
          return (
            <Card key={service.id} hover className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{fa ? service.nameFa : service.nameEn}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/35">
                    <MapPin className="size-3" /> {fa ? space?.nameFa : space?.nameEn}
                  </p>
                </div>
                {service.requiresConsent ? <Badge tone="amber">{fa ? 'فرم سلامت' : 'Health form'}</Badge> : null}
              </div>
              <p className="line-clamp-2 text-[11px] leading-6 text-white/45">{fa ? service.descriptionFa : service.descriptionEn}</p>
              <div className="flex flex-wrap items-center gap-2 text-[10px] text-white/35">
                <span className="flex items-center gap-1"><Clock className="size-3" /> {service.durations.map((d) => formatNumber(d, fa)).join(' / ')} {fa ? 'دقیقه' : 'min'}</span>
                <span>{formatNumber(service.price, fa)} {fa ? 'تومان' : 'Toman'}</span>
              </div>
              <Link
                to={`/app/services/${service.slug}`}
                className="mt-auto inline-flex items-center gap-1 text-[11px] font-semibold text-lime"
              >
                {fa ? 'جزئیات و رزرو' : 'Details & book'} <ArrowLeft className="size-3.5" />
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
