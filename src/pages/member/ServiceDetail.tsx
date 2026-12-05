import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CalendarCheck, CheckCircle2, Clock, Droplets, ShieldAlert, Snowflake, Sparkles, Users } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { Badge, Card, EmptyState, brandTint } from '@/components/ui';
import { HairTryOn } from '@/components/hair-try-on';
import { formatNumber } from '@/lib/format';

const STAGES = [
  { key: 'registered', fa: 'ثبت سفارش', en: 'Registered' },
  { key: 'accepted', fa: 'پذیرش', en: 'Accepted' },
  { key: 'washing', fa: 'شست‌وشو', en: 'Washing' },
  { key: 'quality', fa: 'کنترل کیفیت', en: 'Quality check' },
  { key: 'ready', fa: 'آماده تحویل', en: 'Ready' },
  { key: 'delivered', fa: 'تحویل شد', en: 'Delivered' }
];

export default function ServiceDetail() {
  const { slug } = useParams();
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const service = db.services.find((s) => s.slug === slug && s.active);

  if (!service) {
    return (
      <EmptyState
        title={fa ? 'خدمت پیدا نشد' : 'Service not found'}
        description={fa ? 'این خدمت غیرفعال یا حذف شده است.' : 'This service is inactive or removed.'}
      />
    );
  }

  const space = db.spaces.find((s) => s.id === service.spaceId);
  const specialists = db.specialists.filter((sp) => service.specialistIds.includes(sp.id));

  return (
    <div className="space-y-5">
      <Link to="/app/services" className="inline-flex items-center gap-1.5 text-xs text-white/45 hover:text-lime">
        <ArrowLeft className="size-3.5" /> {fa ? 'همه خدمات' : 'All services'}
      </Link>

      <section className="glass relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full bg-lime/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="lime">{fa ? 'خدمت فعال' : 'Active service'}</Badge>
              {service.requiresConsent ? <Badge tone="amber">{fa ? 'نیازمند فرم سلامت' : 'Health form required'}</Badge> : null}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{fa ? service.nameFa : service.nameEn}</h1>
            <p className="mt-1 text-xs text-white/40">
              {fa ? space?.nameFa : space?.nameEn} · {fa ? space?.hoursFa : space?.hoursEn}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/55">{fa ? service.descriptionFa : service.descriptionEn}</p>
          </div>
          <div className="shrink-0 space-y-2">
            <Link to={`/app/booking?service=${service.slug}`} className="btn-base h-11 w-full bg-lime px-5 text-sm text-ink-950 hover:bg-lime-soft">
              <CalendarCheck className="size-4" /> {fa ? 'رزرو این خدمت' : 'Book this service'}
            </Link>
            <Link to={space ? `/spaces/${space.slug}` : '/spaces'} className="btn-base h-10 w-full border border-white/15 text-xs text-white/70">
              {fa ? 'دیدن فضای باشگاه' : 'View club space'} <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] text-white/35"><Clock className="size-3" /> {fa ? 'مدت‌ها' : 'Durations'}</p>
          <p className="mt-1 text-xs font-bold">{service.durations.map((d) => `${formatNumber(d, fa)}`).join(' / ')} {fa ? 'دقیقه' : 'min'}</p>
        </Card>
        <Card className="p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] text-white/35"><Users className="size-3" /> {fa ? 'ظرفیت' : 'Capacity'}</p>
          <p className="mt-1 text-xs font-bold">{formatNumber(service.capacity, fa)} {fa ? 'نفر' : 'people'}</p>
        </Card>
        <Card className="p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] text-white/35"><Sparkles className="size-3" /> {fa ? 'قیمت' : 'Price'}</p>
          <p className="mt-1 text-xs font-bold">{formatNumber(service.price, fa)} {fa ? 'تومان' : 'Toman'}</p>
        </Card>
        <Card className="p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] text-white/35"><CalendarCheck className="size-3" /> {fa ? 'فاصله نوبت' : 'Slot'}</p>
          <p className="mt-1 text-xs font-bold">{formatNumber(service.slotMinutes, fa)} {fa ? 'دقیقه' : 'min'}</p>
        </Card>
      </div>

      {service.category === 'pool' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold"><Droplets className="size-4 text-teal" /> {fa ? 'اطلاعات استخر' : 'Pool information'}</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/[0.03] p-2.5">
                <p className="text-[10px] text-white/35">{fa ? 'خط شنا' : 'Lanes'}</p>
                <p className="mt-1 text-sm font-bold">{formatNumber(service.meta?.lanes ?? 6, fa)}</p>
              </div>
              <div className="rounded-xl bg-white/[0.03] p-2.5">
                <p className="text-[10px] text-white/35">{fa ? 'دمای آب' : 'Water temp'}</p>
                <p className="mt-1 text-sm font-bold">{service.meta?.waterTempC ?? 28.5}°</p>
                <span className="text-[8px] text-warn/70">{fa ? 'داده دمو' : 'demo'}</span>
              </div>
              <div className="rounded-xl bg-white/[0.03] p-2.5">
                <p className="text-[10px] text-white/35">{fa ? 'کیفیت آب' : 'Water quality'}</p>
                <p className="mt-1 text-[10px] font-bold leading-4">{fa ? service.meta?.waterQuality : 'Demo record'}</p>
              </div>
            </div>
            <p className="rounded-xl border border-warn/20 bg-warn/5 p-2.5 text-[10px] leading-5 text-warn/70">
              {fa
                ? 'دما و کیفیت آب در این نسخه داده نمونه است و سنسور زنده محسوب نمی‌شود. سانس‌ها، خطوط شنا و ظرفیت واقعی‌اند.'
                : 'Water temperature and quality are demo values here, not live sensors. Sessions, lanes and capacity are real.'}
            </p>
            <ul className="space-y-1.5 text-[11px] leading-6 text-white/45">
              <li>• {fa ? 'سانس عمومی و خصوصی با کنترل ظرفیت.' : 'Public and private sessions with capacity control.'}</li>
              <li>• {fa ? 'آب‌درمانی فقط با فرم سلامت و تأیید مربی شنا.' : 'Aqua therapy only with health form and swim coach approval.'}</li>
              <li>• {fa ? 'دوش و کفش ضدلغزش پیش از ورود الزامی است.' : 'Shower and anti-slip shoes are required before entry.'}</li>
            </ul>
          </Card>
          <Card className="space-y-3">
            <p className="text-sm font-bold">{fa ? 'قوانین بهداشتی' : 'Hygiene rules'}</p>
            <ul className="space-y-1.5 text-[11px] leading-6 text-white/50">
              <li>• {fa ? 'دوش کامل پیش از ورود به آب.' : 'Full shower before entering the water.'}</li>
              <li>• {fa ? 'استفاده از مایو و کلاه شنا.' : 'Swimwear and swim cap required.'}</li>
              <li>• {fa ? 'ورود با زخم باز یا عفونت پوستی ممنوع.' : 'No entry with open wounds or skin infection.'}</li>
              <li>• {fa ? 'کودکان زیر ۸ سال فقط با همراه.' : 'Children under 8 only with a guardian.'}</li>
            </ul>
          </Card>
        </div>
      ) : null}

      {service.category === 'snow' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3">
            <p className="flex items-center gap-1.5 text-sm font-bold"><Snowflake className="size-4 text-teal" /> {fa ? 'پکیج‌های اتاق برف' : 'Snow room packages'}</p>
            <div className="grid grid-cols-3 gap-2">
              {service.durations.map((d) => (
                <div key={d} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                  <p className="text-lg font-extrabold text-teal">{formatNumber(d, fa)}</p>
                  <p className="text-[10px] text-white/35">{fa ? 'دقیقه' : 'minutes'}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] leading-6 text-white/45">
              {fa
                ? 'هر پکیج شامل ورود کنترل‌شده، حوله، دمپایی و راهنمای پس از جلسه است. زمان‌بندی توسط متخصص ایمنی تأیید می‌شود.'
                : 'Each package includes controlled entry, towel, slippers and aftercare guidance. Timing is approved by the safety specialist.'}
            </p>
          </Card>
          <Card className="space-y-2">
            <p className="flex items-center gap-1.5 text-sm font-bold"><ShieldAlert className="size-4 text-warn" /> {fa ? 'موارد منع مصرف' : 'Contraindications'}</p>
            <ul className="list-inside list-disc space-y-1 text-[11px] leading-6 text-white/50">
              {(fa ? service.contraindicationsFa : service.contraindicationsEn)?.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <p className="rounded-xl bg-white/[0.03] p-2.5 text-[10px] leading-5 text-white/40">
              {fa
                ? 'پس از جلسه: ۱۰ دقیقه استراحت در فضای معتدل، نوشیدن آب و پرهیز از حمام گرم فوری.'
                : 'Aftercare: 10 minutes rest in a temperate area, hydration, and avoid an immediate hot shower.'}
            </p>
          </Card>
        </div>
      ) : null}

      {service.category === 'massage' || service.category === 'salon' || service.category === 'recovery' ? (
        <Card className="space-y-3">
          <p className="text-sm font-bold">{fa ? 'متخصصان این خدمت' : 'Specialists for this service'}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {specialists.map((sp) => (
              <div key={sp.id} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold text-brand-ink" style={{ background: brandTint(sp.id) }}>
                  {(fa ? sp.nameFa : sp.nameEn).slice(0, 2)}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{fa ? sp.nameFa : sp.nameEn}</p>
                  <p className="mt-0.5 text-[10px] text-white/35">{fa ? sp.titleFa : sp.titleEn} · ★ {sp.rating}</p>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-5 text-white/40">{fa ? sp.bioFa : sp.bioEn}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {(fa ? sp.specialtiesFa : sp.specialtiesEn).slice(0, 3).map((s) => (
                      <span key={s} className="rounded-full bg-white/5 px-2 py-0.5 text-[9px] text-white/50">{s}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            {specialists.length === 0 ? <p className="text-[11px] text-white/35">{fa ? 'متخصص فعالی ثبت نشده.' : 'No active specialist.'}</p> : null}
          </div>
        </Card>
      ) : null}

      {service.category === 'carwash' ? (
        <Card className="space-y-4">
          <p className="text-sm font-bold">{fa ? 'مسیر سفارش کارواش' : 'Carwash order journey'}</p>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {STAGES.map((stage, index) => (
              <div key={stage.key} className="flex min-w-[110px] items-center gap-2">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="grid size-8 place-items-center rounded-full border border-lime/25 bg-lime/10 text-[10px] font-bold text-lime">
                    {formatNumber(index + 1, fa)}
                  </span>
                  <span className="text-[9px] text-white/45">{fa ? stage.fa : stage.en}</span>
                </div>
                {index < STAGES.length - 1 ? <span className="mb-4 h-px w-6 bg-white/10" /> : null}
              </div>
            ))}
          </div>
          <p className="text-[11px] leading-6 text-white/45">
            {fa
              ? 'سفارش با کد یکتا ثبت می‌شود؛ پذیرش، شست‌وشو، کنترل کیفیت، آماده تحویل و تحویل خودرو گام‌به‌گام در داشبورد کارواش دنبال می‌شود. تخفیف اعضا روی همین سفارش اعمال می‌شود.'
              : 'Each order gets a unique code; acceptance, washing, quality check, ready and delivery are tracked step by step. Member discounts apply to the same order.'}
          </p>
        </Card>
      ) : null}

      {service.category === 'salon' ? (
        <Card className="space-y-3">
          <div>
            <p className="text-sm font-bold">{fa ? 'پروت زنده مدل مو' : 'Live hair try-on'}</p>
            <p className="mt-1 text-[11px] leading-6 text-white/45">
              {fa ? 'رنگ و مدل را روی عکس خودتان ببینید؛ پردازش کاملاً محلی است.' : 'Preview colour and style on your own photo; processing is fully local.'}
            </p>
          </div>
          <HairTryOn fa={fa} />
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 text-[11px] leading-6 text-white/45">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal" />
          {fa
            ? 'رزرو از موتور مرکزی استفاده می‌کند: کنترل ظرفیت، تداخل متخصص، لیست انتظار و کسر جلسه پس از تأیید حضور.'
            : 'Booking uses the central engine: capacity, specialist conflicts, waiting list, and session deduction after verified attendance.'}
        </div>
        <Link to={`/app/booking?service=${service.slug}`} className="btn-base h-10 shrink-0 bg-lime px-4 text-xs text-ink-950">
          {fa ? 'انتخاب زمان' : 'Choose a time'} <ArrowRight className="size-4" />
        </Link>
      </Card>
    </div>
  );
}
