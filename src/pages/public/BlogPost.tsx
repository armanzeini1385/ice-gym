import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Clock, Eye, Tag } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { PublicFooter, PublicHeader } from '@/components/public-header';
import { Badge, Card, EmptyState } from '@/components/ui';
import { publishedPosts } from '@/lib/selectors';
import { formatDate, formatNumber } from '@/lib/format';

const CAT_LABELS: Record<string, { fa: string; en: string }> = {
  workout: { fa: 'تمرین', en: 'Training' },
  nutrition: { fa: 'تغذیه', en: 'Nutrition' },
  recovery: { fa: 'ریکاوری', en: 'Recovery' },
  club: { fa: 'باشگاه', en: 'Club' },
  beauty: { fa: 'زیبایی', en: 'Beauty' },
  pool: { fa: 'استخر', en: 'Pool' }
};

export default function BlogPost() {
  const { slug } = useParams();
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const posts = publishedPosts(db);
  const post = posts.find((p) => p.slug === slug);
  const author = post ? db.users.find((u) => u.id === post.authorId) : undefined;
  const related = post
    ? posts.filter((p) => p.id !== post.id && p.category === post.category).slice(0, 3)
    : [];

  if (!post) {
    return (
      <div className="min-h-screen bg-ink-900">
        <PublicHeader />
        <div className="mx-auto max-w-xl px-4 py-20">
          <EmptyState title={fa ? 'مقاله پیدا نشد' : 'Article not found'} description={fa ? 'این مقاله منتشر نشده یا حذف شده است.' : 'This article is not published or was removed.'} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink-900">
      <PublicHeader />
      <main>
        <div className="relative h-[38vh] min-h-[280px] overflow-hidden">
          <img src={post.cover} alt={fa ? post.titleFa : post.titleEn} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/40 to-transparent" />
        </div>
        <article className="mx-auto max-w-3xl px-4 pb-12 sm:px-6">
          <Link to="/blog" className="-mt-6 mb-5 inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-lime">
            <ArrowLeft className="size-3.5" /> {fa ? 'بازگشت به مجله' : 'Back to journal'}
          </Link>
          <Badge tone="lime">{fa ? CAT_LABELS[post.category]?.fa : CAT_LABELS[post.category]?.en}</Badge>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{fa ? post.titleFa : post.titleEn}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-white/35">
            <span>{fa ? author?.nameFa : author?.nameEn}</span>
            {post.publishedAt ? <span>{formatDate(post.publishedAt, fa ? 'fa' : 'en')}</span> : null}
            <span className="flex items-center gap-1"><Clock className="size-3" /> {formatNumber(post.readingMin, fa)} {fa ? 'دقیقه' : 'min'}</span>
            <span className="flex items-center gap-1"><Eye className="size-3" /> {formatNumber(post.views, fa)}</span>
          </div>

          <p className="mt-6 border-s-2 border-lime/50 ps-4 text-sm leading-8 text-white/65">
            {fa ? post.excerptFa : post.excerptEn}
          </p>

          <div className="mt-6 space-y-5">
            {(fa ? post.contentFa : post.contentEn).map((paragraph, index) => (
              <p key={index} className="text-[13px] leading-8 text-white/55">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap gap-1.5">
            {(fa ? post.tagsFa : post.tagsEn).map((tag) => (
              <span key={tag} className="chip"><Tag className="size-3" /> {tag}</span>
            ))}
          </div>
        </article>

        {related.length ? (
          <section className="mx-auto max-w-[1400px] px-4 pb-12 sm:px-6">
            <h2 className="mb-4 text-lg font-bold">{fa ? 'مقاله‌های مرتبط' : 'Related articles'}</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {related.map((p) => (
                <Link key={p.id} to={`/blog/${p.slug}`}>
                  <Card hover className="space-y-2">
                    <img src={p.cover} alt={fa ? p.titleFa : p.titleEn} loading="lazy" className="h-32 w-full rounded-xl object-cover" />
                    <p className="line-clamp-2 text-xs font-bold leading-6">{fa ? p.titleFa : p.titleEn}</p>
                    <p className="text-[10px] text-white/30">{formatNumber(p.readingMin, fa)} {fa ? 'دقیقه' : 'min'}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <PublicFooter />
    </div>
  );
}
