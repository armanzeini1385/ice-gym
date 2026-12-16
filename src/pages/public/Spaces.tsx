import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Clock, MapPin, Users } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { PublicFooter, PublicHeader } from '@/components/public-header';
import { Badge } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { ILLUSTRATIVE_EN, ILLUSTRATIVE_FA, isIllustrativeSpace } from '@/lib/illustrative';
import { cn } from '@/lib/utils';
import type { SpaceCategory } from '@/types';

const FILTERS: { key: 'all' | SpaceCategory; fa: string; en: string }[] = [
  { key: 'all', fa: 'همه فضاها', en: 'All spaces' },
  { key: 'gym_men', fa: 'بدنسازی آقایان', en: "Men's gym" },
  { key: 'gym_women', fa: 'بانوان', en: "Women's" },
  { key: 'functional', fa: 'فانکشنال', en: 'Functional' },
  { key: 'pilates', fa: 'پیلاتس و یوگا', en: 'Pilates & yoga' },
  { key: 'pool', fa: 'استخر', en: 'Pool' },
  { key: 'sauna', fa: 'سونا و بخار', en: 'Sauna & steam' },
  { key: 'recovery', fa: 'ریکاوری', en: 'Recovery' },
  { key: 'cafe', fa: 'کافه و رستوران', en: 'Café & restaurant' }
];

export default function Spaces() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const [filter, setFilter] = useState<'all' | SpaceCategory>('all');

  const spaces = db.spaces
    .filter((s) => s.active && (filter === 'all' || s.category === filter))
    .sort((a, b) => a.order - b.order);

  return (
    <div className="min-h-screen bg-ink-900">
      <PublicHeader />
      <main className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
        <div className="max-w-3xl">
          <div className="mb-2 text-xs font-medium text-lime/80">{fa ? 'فضای باشگاه' : 'Club spaces'}</div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            {fa ? 'هر فضا، یک تجربه کامل' : 'Every space, a complete experience'}
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/50 sm:text-base">
            {fa
              ? 'هشت فضای تخصصی آیس جیم؛ از سالن بدنسازی و استخر تا سونا، پیلاتس، ریکاوری و کافه — با رزرو یکپارچه و کنترل ظرفیت واقعی.'
              : 'Eight specialised ICE GYM spaces, from gym and pool to sauna, pilates, recovery and café — unified booking with real capacity control.'}
          </p>
        </div>

        <div className="no-scrollbar mt-7 flex gap-1.5 overflow-x-auto pb-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium transition',
                filter === f.key
                  ? 'border-lime/40 bg-lime text-ink-950'
                  : 'border-white/10 bg-white/[0.03] text-white/55 hover:border-white/25'
              )}
            >
              {fa ? f.fa : f.en}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {spaces.map((space) => (
            <Link
              key={space.id}
              to={`/spaces/${space.slug}`}
              className="group glass card-hover overflow-hidden p-0"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={space.images[0]}
                  alt={fa ? space.nameFa : space.nameEn}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-scrim via-scrim/20 to-transparent" />
                {isIllustrativeSpace(space.slug) ? (
                  <span className="absolute end-3 top-3 rounded-full border border-on-scrim/20 bg-scrim/60 px-2.5 py-1 text-[9px] text-on-scrim/70 backdrop-blur">
                    {fa ? ILLUSTRATIVE_FA : ILLUSTRATIVE_EN}
                  </span>
                ) : null}
                <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-on-scrim">
                  <div>
                    <p className="text-sm font-bold text-on-scrim drop-shadow">{fa ? space.nameFa : space.nameEn}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-on-scrim/60">
                      <MapPin className="size-3" /> {fa ? space.accessFa : space.accessEn}
                    </p>
                  </div>
                  <Badge tone={space.occupancy === 'high' ? 'coral' : space.occupancy === 'medium' ? 'amber' : 'lime'}>
                    {fa
                      ? space.occupancy === 'high'
                        ? 'شلوغ'
                        : space.occupancy === 'medium'
                          ? 'متوسط'
                          : 'خلوت'
                      : space.occupancy}
                  </Badge>
                </div>
              </div>
              <div className="space-y-3 p-4">
                <p className="line-clamp-2 text-[11px] leading-6 text-white/45">{fa ? space.summaryFa : space.summaryEn}</p>
                <div className="flex flex-wrap gap-3 text-[10px] text-white/35">
                  <span className="flex items-center gap-1"><Clock className="size-3" /> {fa ? space.hoursFa : space.hoursEn}</span>
                  <span className="flex items-center gap-1"><Users className="size-3" /> {formatNumber(space.capacity, fa)} {fa ? 'نفر' : 'people'}</span>
                  <span>{formatNumber(space.basePrice, fa)} {fa ? 'تومان' : 'Toman'}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-lime">
                  {fa ? 'مشاهده و رزرو' : 'View & book'} <ArrowLeft className="size-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
