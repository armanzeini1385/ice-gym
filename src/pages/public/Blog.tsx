import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Clock, Search } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { PublicFooter, PublicHeader } from '@/components/public-header';
import { Badge, Input } from '@/components/ui';
import { publishedPosts } from '@/lib/selectors';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { BlogPost } from '@/types';

const CATEGORIES: { key: 'all' | BlogPost['category']; fa: string; en: string }[] = [
  { key: 'all', fa: 'همه', en: 'All' },
  { key: 'workout', fa: 'تمرین', en: 'Training' },
  { key: 'nutrition', fa: 'تغذیه', en: 'Nutrition' },
  { key: 'recovery', fa: 'ریکاوری', en: 'Recovery' },
  { key: 'club', fa: 'باشگاه', en: 'Club' },
  { key: 'beauty', fa: 'زیبایی', en: 'Beauty' },
  { key: 'pool', fa: 'استخر', en: 'Pool' }
];

export default function Blog() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const [category, setCategory] = useState<'all' | BlogPost['category']>('all');
  const [query, setQuery] = useState('');

  const posts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedPosts(db).filter((p) => {
      const inCategory = category === 'all' || p.category === category;
      const haystack = `${p.titleFa} ${p.titleEn} ${p.excerptFa} ${p.excerptEn} ${[...p.tagsFa, ...p.tagsEn].join(' ')}`.toLowerCase();
      return inCategory && (!q || haystack.includes(q));
    });
  }, [db, category, query]);

  return (
    <div className="min-h-screen bg-ink-900">
      <PublicHeader />
      <main className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 text-xs font-medium text-lime/80">{fa ? 'مجله K1 GYM SPORT' : 'K1 GYM SPORT Journal'}</div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{fa ? 'دانش، نه شعار' : 'Knowledge, not slogans'}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-white/50">
              {fa
                ? 'مقاله‌های کاربردی درباره تمرین، تغذیه، ریکاوری، استخر و آداب باشگاه — نوشته‌شده برای تصمیم‌های واقعی.'
                : 'Practical writing on training, nutrition, recovery, pool and club etiquette — made for real decisions.'}
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={fa ? 'جستجو در مقاله‌ها…' : 'Search articles…'}
              className="ps-9"
            />
          </div>
        </div>

        <div className="no-scrollbar mt-7 flex gap-1.5 overflow-x-auto pb-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() => setCategory(c.key)}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium transition',
                category === c.key
                  ? 'border-lime/40 bg-lime text-ink-950'
                  : 'border-white/10 bg-white/[0.03] text-white/55 hover:border-white/25'
              )}
            >
              {fa ? c.fa : c.en}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link key={post.id} to={`/blog/${post.slug}`} className="group glass card-hover overflow-hidden rounded-3xl p-0">
              <div className="relative h-44 overflow-hidden">
                <img src={post.cover} alt={fa ? post.titleFa : post.titleEn} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-scrim/80 to-transparent" />
                <Badge tone="lime" className="absolute start-3 top-3">
                  {fa ? CATEGORIES.find((c) => c.key === post.category)?.fa : CATEGORIES.find((c) => c.key === post.category)?.en}
                </Badge>
              </div>
              <div className="space-y-2 p-4">
                <h2 className="line-clamp-2 text-sm font-bold leading-6">{fa ? post.titleFa : post.titleEn}</h2>
                <p className="line-clamp-2 text-[11px] leading-6 text-white/45">{fa ? post.excerptFa : post.excerptEn}</p>
                <div className="flex items-center justify-between pt-1 text-[10px] text-white/30">
                  <span>{fa ? db.users.find((u) => u.id === post.authorId)?.nameFa : db.users.find((u) => u.id === post.authorId)?.nameEn}</span>
                  <span className="flex items-center gap-1"><Clock className="size-3" /> {formatNumber(post.readingMin, fa)} {fa ? 'دقیقه' : 'min'}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-lime">
                  {fa ? 'خواندن مقاله' : 'Read article'} <ArrowLeft className="size-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {posts.length === 0 ? (
          <p className="py-16 text-center text-sm text-white/35">{fa ? 'مقاله‌ای با این فیلتر پیدا نشد.' : 'No article matches this filter.'}</p>
        ) : null}
      </main>
      <PublicFooter />
    </div>
  );
}
