import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Clock, DoorOpen, Dumbbell, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { PublicFooter, PublicHeader } from '@/components/public-header';
import { Badge, Button, Card, EmptyState, brandTint } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { ILLUSTRATIVE_EN, ILLUSTRATIVE_FA, isIllustrativeSpace } from '@/lib/illustrative';
import { spaceBySlug, servicesForSpace } from '@/lib/selectors';

export default function SpaceDetail() {
  const { slug } = useParams();
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const space = slug ? spaceBySlug(db, slug) : undefined;

  if (!space) {
    return (
      <div className="min-h-screen bg-ink-900">
        <PublicHeader />
        <div className="mx-auto max-w-xl px-4 py-20">
          <EmptyState title={fa ? 'فضا پیدا نشد' : 'Space not found'} description={fa ? 'این فضا حذف یا غیرفعال شده است.' : 'This space was removed or deactivated.'} />
        </div>
      </div>
    );
  }

  const services = servicesForSpace(db, space.id);
  const specialists = db.specialists.filter((s) => s.spaceIds.includes(space.id));
  const title = fa ? space.nameFa : space.nameEn;

  return (
    <div className="min-h-screen bg-ink-900">
      <PublicHeader />
      <main>
        <section className="relative h-[46vh] min-h-[320px] overflow-hidden">
          <img src={space.images[0]} alt={title} className="h-full w-full object-cover" />
          {isIllustrativeSpace(space.slug) ? (
            <span className="absolute end-4 top-4 z-10 rounded-full border border-on-scrim/20 bg-scrim/60 px-3 py-1.5 text-[10px] text-on-scrim/75 backdrop-blur">
              {fa ? ILLUSTRATIVE_FA + ' — غیرمستند' : ILLUSTRATIVE_EN + ' — not documentary'}
            </span>
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-scrim via-scrim/55 to-scrim/10" />
          <div className="absolute inset-x-0 bottom-0">
            <div className="mx-auto max-w-[1400px] px-4 pb-8 text-on-scrim sm:px-6">
              <Link to="/spaces" className="mb-4 inline-flex items-center gap-1.5 text-xs text-on-scrim/60 hover:text-lime-vivid">
                <ArrowLeft className="size-3.5" /> {fa ? 'همه فضاها' : 'All spaces'}
              </Link>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <Badge tone="lime">{fa ? 'فضای باشگاه' : 'Club space'}</Badge>
                  <h1 className="mt-2 text-3xl font-extrabold text-on-scrim sm:text-5xl">{title}</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-on-scrim/55">{fa ? space.summaryFa : space.summaryEn}</p>
                </div>
                <Link to={`/login?next=/app/booking?service=${services[0]?.slug ?? ''}`} className="btn-base h-11 bg-lime px-5 text-sm text-ink-950 hover:bg-lime-soft">
                  <Sparkles className="size-4" /> {fa ? 'رزرو در این فضا' : 'Book this space'}
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-[1400px] gap-5 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            <Card className="space-y-3">
              <h2 className="text-lg font-bold">{fa ? 'درباره این فضا' : 'About this space'}</h2>
              <p className="text-sm leading-8 text-white/55">{fa ? space.descriptionFa : space.descriptionEn}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="mb-1.5 text-[11px] font-semibold text-lime">{fa ? 'امکانات' : 'Amenities'}</p>
                  <ul className="space-y-1 text-[11px] text-white/50">
                    {(fa ? space.amenitiesFa : space.amenitiesEn).map((a) => (
                      <li key={a}>• {a}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="mb-1.5 text-[11px] font-semibold text-lime">{fa ? 'قوانین' : 'Rules'}</p>
                  <ul className="space-y-1 text-[11px] text-white/50">
                    {(fa ? space.rulesFa : space.rulesEn).map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Card className="p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] text-white/35"><Clock className="size-3" /> {fa ? 'ساعت' : 'Hours'}</p>
                <p className="mt-1 text-xs font-bold">{space.hoursFa}</p>
              </Card>
              <Card className="p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] text-white/35"><Users className="size-3" /> {fa ? 'ظرفیت' : 'Capacity'}</p>
                <p className="mt-1 text-xs font-bold">{formatNumber(space.capacity, fa)} {fa ? 'نفر' : 'people'}</p>
              </Card>
              <Card className="p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] text-white/35"><DoorOpen className="size-3" /> {fa ? 'دسترسی' : 'Access'}</p>
                <p className="mt-1 text-xs font-bold">{fa ? space.accessFa : space.accessEn}</p>
              </Card>
              <Card className="p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] text-white/35"><Dumbbell className="size-3" /> {fa ? 'قیمت پایه' : 'Base price'}</p>
                <p className="mt-1 text-xs font-bold">{formatNumber(space.basePrice, fa)} {fa ? 'تومان' : 'Toman'}</p>
              </Card>
            </div>

            {space.images.length > 1 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {space.images.slice(1).map((img) => (
                  <img key={img} src={img} alt={title} loading="lazy" className="h-36 w-full rounded-2xl object-cover" />
                ))}
              </div>
            ) : null}
          </div>

          <div className="space-y-4">
            <Card className="space-y-3">
              <h2 className="text-sm font-bold">{fa ? 'خدمات این فضا' : 'Services in this space'}</h2>
              {services.length === 0 ? (
                <p className="text-[11px] text-white/35">{fa ? 'خدمت فعالی ثبت نشده.' : 'No active service.'}</p>
              ) : (
                services.map((service) => (
                  <div key={service.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold">{fa ? service.nameFa : service.nameEn}</p>
                        <p className="mt-0.5 line-clamp-2 text-[10px] leading-5 text-white/40">{fa ? service.descriptionFa : service.descriptionEn}</p>
                      </div>
                      {service.requiresConsent ? <Badge tone="amber">{fa ? 'فرم سلامت' : 'Health form'}</Badge> : null}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-white/40">
                      <span>{formatNumber(service.durations[0] ?? 0, fa)} {fa ? 'دقیقه' : 'min'} · {formatNumber(service.price, fa)} {fa ? 'تومان' : 'Toman'}</span>
                      <Link to={`/login?next=/app/booking?service=${service.slug}`} className="font-semibold text-lime">
                        {fa ? 'رزرو' : 'Book'}
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </Card>

            {specialists.length ? (
              <Card className="space-y-3">
                <h2 className="text-sm font-bold">{fa ? 'متخصصان' : 'Specialists'}</h2>
                {specialists.map((sp) => (
                  <div key={sp.id} className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-full text-xs font-bold text-brand-ink" style={{ background: brandTint(sp.id) }}>
                      {(fa ? sp.nameFa : sp.nameEn).slice(0, 2)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{fa ? sp.nameFa : sp.nameEn}</p>
                      <p className="truncate text-[10px] text-white/35">{fa ? sp.titleFa : sp.titleEn} · ★ {sp.rating}</p>
                    </div>
                  </div>
                ))}
              </Card>
            ) : null}

            <Card className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold"><ShieldCheck className="size-4 text-teal" /> {fa ? 'شفافیت داده' : 'Data transparency'}</p>
              <p className="text-[10px] leading-5 text-white/35">
                {fa
                  ? 'شاخص اشغال این صفحه از داده دموی همین مرورگر می‌آید و سنسور زنده نیست. رزرو و ظرفیت واقعی است.'
                  : 'Occupancy on this page comes from demo data in this browser, not live sensors. Booking and capacity are real.'}
              </p>
            </Card>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
