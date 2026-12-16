import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Apple,
  Bot,
  CalendarDays,
  Check,
  Clock3,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  PlayCircle,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Video
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PublicFooter, PublicHeader } from '@/components/public-header';
import { Badge, Button, brandTint } from '@/components/ui';
import { seedMembershipPlans } from '@/data/catalog';
import { useDatabase } from '@/stores/database';
import { formatNumber, formatPriceToman } from '@/lib/format';
import { ILLUSTRATIVE_EN, ILLUSTRATIVE_FA, isIllustrativeSpace } from '@/lib/illustrative';

gsap.registerPlugin(ScrollTrigger);

const features = [
  { icon: Bot, title: 'featureAI', desc: 'featureAIDesc', tone: 'text-lime' },
  { icon: PlayCircle, title: 'featurePlayer', desc: 'featurePlayerDesc', tone: 'text-teal' },
  { icon: Apple, title: 'featureNutrition', desc: 'featureNutritionDesc', tone: 'text-lime' },
  { icon: ScanLine, title: 'featureScanner', desc: 'featureScannerDesc', tone: 'text-teal' },
  { icon: TrendingUp, title: 'featureProgress', desc: 'featureProgressDesc', tone: 'text-lime' },
  { icon: CalendarDays, title: 'featureBooking', desc: 'featureBookingDesc', tone: 'text-teal' }
] as const;

export default function Landing() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const fa = lang === 'fa';
  const db = useDatabase();
  const coaches = db.users.filter((u) => u.role === 'coach');
  const nutritionist = db.users.find((u) => u.role === 'nutritionist');
  const rootRef = useRef<HTMLDivElement>(null);

  const memberCount = db.users.filter((u) => u.role === 'member').length;
  const staffCount = db.users.filter((u) => ['coach', 'specialist', 'nutritionist'].includes(u.role)).length;
  const gallery = db.spaces
    .filter((s) => s.active)
    .sort((a, b) => a.order - b.order)
    .slice(0, 6)
    .map((s) => ({ src: s.images[0] ?? `${import.meta.env.BASE_URL}images/hero-elliptical.png`, fa: s.nameFa, en: s.nameEn, slug: s.slug, illustrative: isIllustrativeSpace(s.slug) }));

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lenis: Lenis | null = null;
    let tick: ((time: number) => void) | null = null;
    const cleanups: (() => void)[] = [];

    const ctx = gsap.context(() => {
      if (reduce) return;

      gsap.from('[data-hero-copy] > *', { y: 26, opacity: 0, duration: 0.85, stagger: 0.075, ease: 'power3.out' });
      gsap.from('[data-hero-media]', { y: 34, opacity: 0, duration: 1, delay: 0.15, ease: 'power3.out' });

      root.querySelectorAll<HTMLElement>('[data-count]').forEach((node) => {
        const target = Number(node.dataset.count ?? 0);
        const counter = { value: 0 };
        gsap.to(counter, {
          value: target,
          duration: 1.5,
          ease: 'power2.out',
          scrollTrigger: { trigger: node, start: 'top 92%', once: true },
          onUpdate: () => {
            node.textContent = formatNumber(Math.round(counter.value), lang);
          }
        });
      });

      gsap.utils.toArray<HTMLElement>('.reveal').forEach((node) => {
        gsap.from(node, {
          y: 26,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          scrollTrigger: { trigger: node, start: 'top 90%', once: true }
        });
      });

      gsap.to('.parallax-layer', {
        yPercent: -9,
        ease: 'none',
        scrollTrigger: { trigger: '.hero-section', start: 'top top', end: 'bottom top', scrub: true }
      });

      const track = root.querySelector<HTMLElement>('[data-mask-track]');
      if (track) {
        const tween = gsap.to(track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
        const pause = () => tween.pause();
        const play = () => tween.play();
        track.addEventListener('mouseenter', pause);
        track.addEventListener('mouseleave', play);
        track.addEventListener('focusin', pause);
        track.addEventListener('focusout', play);
        cleanups.push(() => {
          track.removeEventListener('mouseenter', pause);
          track.removeEventListener('mouseleave', play);
          track.removeEventListener('focusin', pause);
          track.removeEventListener('focusout', play);
        });
      }

      lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, touchMultiplier: 1.4 });
      lenis.on('scroll', ScrollTrigger.update);
      tick = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }, root);

    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, [lang]);

  const slider = [...gallery, ...gallery];

  return (
    <div ref={rootRef} className="relative overflow-x-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] mesh" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] grid-bg opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />

      <PublicHeader />

      <section className="hero-section relative mx-auto grid max-w-[1400px] items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:pt-16">
        <div data-hero-copy>
          <span className="chip border-lime/20 bg-lime/[0.06] text-lime">
            <Sparkles size={13} /> {t('landing.heroBadge')}
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl">
            {t('landing.heroTitle1')}
            <br />
            <span className="text-white/85">{t('landing.heroTitle2')}</span>
            <br />
            <span className="text-gradient">{t('landing.heroTitle3')}</span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-white/55 sm:text-base">{t('landing.heroDesc')}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/login">
              <Button size="lg">
                {t('landing.ctaStart')} <ArrowLeft size={16} />
              </Button>
            </Link>
            <Link to="/spaces">
              <Button size="lg" variant="outline">
                <MapPin size={17} /> {fa ? 'دیدن فضای باشگاه' : 'Explore the club'}
              </Button>
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-white/45">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-teal" /> {fa ? 'داده خصوصی، پردازش محلی' : 'Private data, local processing'}
            </span>
            <span className="flex items-center gap-1.5">
              <Check size={14} className="text-lime" /> {fa ? 'رزرو سرویس بدون تماس تلفنی' : 'Service booking without phone calls'}
            </span>
            <span className="flex items-center gap-1.5">
              <Star size={14} className="text-lime" /> {t('landing.trusted')}
            </span>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { n: memberCount, label: fa ? 'عضو فعال' : 'Active members' },
              { n: staffCount, label: fa ? 'مربی و متخصص' : 'Coaches & specialists' },
              { n: db.equipment.length, label: fa ? 'دستگاه و ایستگاه' : 'Machines & stations' },
              { n: db.spaces.length, label: fa ? 'فضای تخصصی' : 'Specialised spaces' }
            ].map((stat) => (
              <div key={stat.label} className="glass-soft px-3 py-3">
                <p className="text-xl font-extrabold tabular-nums text-lime" data-count={stat.n}>
                  {formatNumber(stat.n, lang)}
                </p>
                <p className="mt-0.5 text-[10px] text-white/40">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div data-hero-media className="relative">
          <div className="parallax-layer absolute -inset-8 -z-10 rounded-[3rem] bg-gradient-to-tr from-teal/15 via-lime/10 to-transparent blur-2xl" />
          <div className="grid grid-cols-2 gap-3">
            <div className="media-card col-span-2 aspect-[16/11] sm:aspect-[16/9] lg:aspect-[16/10.5]">
              <img
                src={`${import.meta.env.BASE_URL}images/floor-wide.png`}
                alt={fa ? 'سالن اصلی باشگاه آیس جیم' : 'Main training floor at ICE GYM'}
                className="absolute inset-0 size-full object-cover"
                fetchPriority="high"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-scrim via-scrim/25 to-scrim/5" />
              <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-on-scrim/20 bg-scrim/55 px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-lime-vivid backdrop-blur">
                  <Sparkles size={12} /> ICE GYM
                </span>
                <span className="rounded-full border border-on-scrim/15 bg-scrim/55 px-2.5 py-1 text-[10px] text-on-scrim/70 backdrop-blur">
                  {fa ? db.settings.hoursFa : db.settings.hoursEn}
                </span>
              </div>
              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-on-scrim">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.22em] text-lime-vivid/90">{fa ? 'آیس جیم · بدنسازی و کراس‌فیت' : 'ICE GYM · FITNESS & CROSSFIT'}</p>
                  <p className="mt-1.5 text-lg font-extrabold leading-tight sm:text-xl">
                    {fa ? 'باشگاه بدنسازی و کراس‌فیت آیس جیم' : 'ICE GYM Fitness & CrossFit Club'}
                  </p>
                  <p className="mt-1 text-[11px] text-on-scrim/55">{fa ? db.settings.addressFa : db.settings.addressEn}</p>
                </div>
                <div className="rounded-2xl border border-on-scrim/15 bg-scrim/60 px-3.5 py-2 text-center backdrop-blur">
                  <p className="display-num text-2xl font-extrabold text-lime-vivid">{formatNumber(db.spaces.filter((s) => s.active).length, lang)}</p>
                  <p className="text-[9px] text-on-scrim/50">{fa ? 'فضا' : 'spaces'}</p>
                </div>
              </div>
            </div>
            <div className="media-card aspect-square">
              <img src={`${import.meta.env.BASE_URL}images/functional-zone.png`} alt={fa ? 'زون تمرین عملکردی' : 'Functional training zone'} className="absolute inset-0 size-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-scrim/90 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 text-on-scrim">
                <p className="text-xs font-bold">{fa ? 'زون عملکردی' : 'Functional zone'}</p>
                <p className="mt-0.5 text-[9px] text-on-scrim/50">{fa ? 'کشش، TRX و تمرین آزاد' : 'Mobility, TRX and free training'}</p>
              </div>
            </div>
            <div className="media-card aspect-square">
              <img src={`${import.meta.env.BASE_URL}images/machines-row.png`} alt={fa ? 'ردیف دستگاه‌های بدنسازی' : 'Machine row'} className="absolute inset-0 size-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-scrim/90 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 text-on-scrim">
                <p className="text-xs font-bold">{fa ? 'دستگاه‌های بدنسازی' : 'Strength machines'}</p>
                <p className="mt-0.5 text-[9px] text-on-scrim/50">{fa ? 'راهنمای QR روی هر دستگاه' : 'QR guide on every machine'}</p>
              </div>
            </div>
            <div className="lime-card col-span-2 flex items-center justify-between gap-3 rounded-3xl p-4">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-scrim/10">
                  <Bot size={20} />
                </span>
                <div>
                  <p className="text-sm font-extrabold">
                    {formatNumber(db.agents.length, lang)} {fa ? 'ایجنت هوش مصنوعی' : 'AI agents'}
                  </p>
                  <p className="text-[10px] opacity-70">{fa ? 'روی داده واقعی باشگاه، بدون ارسال به سرویس بیرونی' : 'On real club data, processed locally'}</p>
                </div>
              </div>
              <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-scrim/10 sm:flex">
                <ArrowLeft size={16} />
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="teal">{fa ? 'اکوسیستم یکپارچه' : 'One ecosystem'}</Badge>
          <h2 className="mt-4 text-2xl font-extrabold sm:text-4xl">{t('landing.featuresTitle')}</h2>
          <p className="mt-3 text-sm leading-7 text-white/45">{t('landing.featuresDesc')}</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="glass card-hover reveal p-5">
              <div className={`inline-flex rounded-2xl border border-white/10 bg-white/5 p-3 ${feature.tone}`}>
                <feature.icon size={20} />
              </div>
              <h3 className="mt-4 text-base font-bold">{t(`landing.${feature.title}`)}</h3>
              <p className="mt-2 text-xs leading-6 text-white/45">{t(`landing.${feature.desc}`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="ai" className="relative mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <div className="glass mesh reveal overflow-hidden p-6 sm:p-10">
          <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div>
              <Badge tone="lime"><Sparkles size={12} /> AI CORE</Badge>
              <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">{t('landing.aiSectionTitle')}</h2>
              <p className="mt-3 text-sm leading-7 text-white/50">{t('landing.aiSectionDesc')}</p>
              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {['aiBullet1', 'aiBullet2', 'aiBullet3', 'aiBullet4'].map((key) => (
                  <div key={key} className="flex items-center gap-2 text-xs text-white/60">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-lime/15 text-lime"><Check size={12} /></span>
                    {t(`landing.${key}`)}
                  </div>
                ))}
              </div>
              <Link to="/login" className="mt-7 inline-block">
                <Button>{fa ? 'امتحان مربی هوشمند' : 'Try the AI coach'} <ArrowLeft size={15} /></Button>
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {db.agents.slice(0, 8).map((agent) => (
                <div key={agent.id} className="glass-soft flex items-center gap-3 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime/10 text-lime">
                    <Bot size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{fa ? agent.nameFa : agent.nameEn}</p>
                    <p className="text-[10px] text-white/35">
                      {agent.stats.runs} {fa ? 'اجرا' : 'runs'} · WF-{agent.workflowId.replace('WF-', '')}
                    </p>
                  </div>
                  <span className={`ms-auto h-2 w-2 rounded-full ${agent.enabled ? 'bg-lime' : 'bg-white/20'}`} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="gallery" className="py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">{fa ? 'هشت فضا، یک باشگاه' : 'Eight spaces, one club'}</h2>
              <p className="mt-2 max-w-xl text-sm text-white/45">
                {fa
                  ? 'از سالن بدنسازی و فضای تمرین عملکردی تا استخر، سونا، پیلاتس، ریکاوری و کافه — همه با رزرو یکپارچه و کنترل ظرفیت واقعی.'
                  : 'From the gym and functional zone to pool, sauna, pilates, recovery and café — all with unified booking and real capacity control.'}
              </p>
            </div>
            <Link to="/spaces">
              <Button variant="outline" size="sm">
                {fa ? 'همه فضاها' : 'All spaces'} <ArrowLeft size={14} />
              </Button>
            </Link>
          </div>
        </div>
        <div className="mt-7 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div data-mask-track className="flex w-max gap-4 will-change-transform">
            {slider.map((item, index) => (
              <Link
                key={`${item.slug}-${index}`}
                to={`/spaces/${item.slug}`}
                className="group relative w-[280px] shrink-0 overflow-hidden rounded-2xl border border-white/10 sm:w-[400px]"
              >
                <img
                  src={item.src}
                  alt={fa ? item.fa : item.en}
                  className="h-56 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-64"
                  loading="lazy"
                />
                {item.illustrative ? (
                  <span className="absolute end-3 top-3 rounded-full border border-on-scrim/20 bg-scrim/60 px-2.5 py-1 text-[9px] text-on-scrim/70 backdrop-blur">
                    {fa ? ILLUSTRATIVE_FA : ILLUSTRATIVE_EN}
                  </span>
                ) : null}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-scrim to-transparent px-4 pb-3 pt-12 text-xs font-semibold text-on-scrim/85">
                  {fa ? item.fa : item.en}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="plans" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="lime">{fa ? 'عضویت' : 'Membership'}</Badge>
          <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">{t('landing.programsTitle')}</h2>
          <p className="mt-3 text-sm text-white/45">{t('landing.programsDesc')}</p>
        </div>
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {seedMembershipPlans.filter((plan) => plan.active && plan.price !== null).slice(0, 3).map((plan) => (
            <div key={plan.id} className={`glass reveal relative flex flex-col p-6 ${plan.popular ? 'border-lime/35 shadow-glow' : ''}`}>
              {plan.popular ? (
                <span className="absolute -top-3 start-6 rounded-full bg-lime px-3 py-1 text-[10px] font-bold text-ink-950">
                  {t('landing.popular')}
                </span>
              ) : null}
              <h3 className="text-lg font-extrabold">{fa ? plan.nameFa : plan.nameEn}</h3>
              <p className="mt-3 text-2xl font-extrabold text-lime">
                {plan.price !== null ? formatPriceToman(plan.price, lang) : fa ? 'تعرفه به‌زودی' : 'Price coming soon'}
              </p>
              <p className="mt-1 text-[11px] text-white/35">
                {plan.sessions === null ? (fa ? 'نامحدود' : 'Unlimited') : `${formatNumber(plan.sessions, lang)} ${fa ? 'جلسه' : 'sessions'}`} •{' '}
                {formatNumber(plan.durationDays, lang)} {fa ? 'روز دسترسی' : 'days access'}
              </p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {(fa ? plan.featuresFa : plan.featuresEn).map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs text-white/60">
                    <Check size={14} className="mt-0.5 shrink-0 text-lime" /> {feature}
                  </li>
                ))}
              </ul>
              <Link to="/login" className="mt-6">
                <Button variant={plan.popular ? 'primary' : 'outline'} className="w-full">
                  {t('landing.choosePlan')}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">{t('landing.coachesTitle')}</h2>
            <p className="mt-2 text-sm text-white/45">{t('landing.coachesDesc')}</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[...coaches, nutritionist].filter(Boolean).map((person) => (
                <div key={person!.id} className="glass-soft reveal p-4">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-extrabold text-brand-ink"
                    style={{ background: brandTint(person!.id) }}
                  >
                    {person!.nameFa.slice(0, 1)}
                  </div>
                  <p className="mt-3 text-sm font-bold">{fa ? person!.nameFa : person!.nameEn}</p>
                  <p className="mt-0.5 text-[11px] text-teal">{fa ? person!.employeeTitleFa : person!.employeeTitleEn}</p>
                  <p className="mt-2 text-[10px] leading-5 text-white/35">
                    {fa ? 'برنامه اختصاصی، اصلاح حرکت و پیگیری پیشرفت.' : 'Custom plans, form correction and progress tracking.'}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                { icon: Video, fa: 'کتابخانه ویدیویی و بررسی ویدیو توسط مربی', en: 'Video library and coach video review' },
                { icon: QrCode, fa: 'راهنمای QR تجهیزات کنار هر دستگاه', en: 'QR equipment guide on every machine' },
                { icon: MessageCircle, fa: 'انجمن و چالش‌های گروهی', en: 'Community and group challenges' },
                { icon: Users, fa: 'دو سالن مجزای آقایان و بانوان', en: 'Separate men’s and women’s halls' }
              ].map((item) => (
                <div key={item.fa} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-white/60">
                  <span className="rounded-lg bg-teal/10 p-2 text-teal"><item.icon size={16} /></span>
                  {fa ? item.fa : item.en}
                </div>
              ))}
            </div>
          </div>

          <div id="contact" className="glass overflow-hidden">
            <div className="border-b border-white/10 bg-gradient-to-l from-lime/10 to-transparent p-5">
              <h3 className="text-lg font-extrabold">{t('landing.contactTitle')}</h3>
              <p className="mt-1 text-xs text-white/45">{t('landing.contactDesc')}</p>
            </div>
            <div className="space-y-4 p-5">
              {[
                { icon: MapPin, label: fa ? db.settings.addressFa : db.settings.addressEn, href: db.settings.mapUrl || undefined },
                ...(db.settings.phone ? [{ icon: Phone, label: db.settings.phone, href: `tel:${db.settings.phone}` }] : []),
                ...(db.settings.instagram ? [{ icon: Instagram, label: `@${db.settings.instagram}`, href: `https://instagram.com/${db.settings.instagram}` }] : [])
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href?.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  className="flex items-center gap-3 text-xs text-white/65 transition hover:text-white"
                >
                  <span className="rounded-xl bg-white/5 p-2.5 text-lime"><item.icon size={16} /></span>
                  {item.label}
                </a>
              ))}
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-[11px] leading-6 text-white/45">
                <Clock3 className="size-4 shrink-0 text-teal" />
                {fa ? db.settings.hoursFa : db.settings.hoursEn}
              </div>
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-lime/20 bg-lime/[0.04] p-4 sm:flex-row">
                <div className="rounded-xl bg-white p-2">
                  <QRCodeSVG value={`${window.location.origin}/q/treadmill`} size={78} bgColor="#ffffff" fgColor="#061F30" />
                </div>
                <div className="text-center sm:text-start">
                  <p className="text-xs font-bold">{fa ? 'راهنمای QR تجهیزات' : 'QR equipment guide'}</p>
                  <p className="mt-1 text-[10px] leading-5 text-white/40">
                    {fa ? 'این کد را با دوربین گوشی بخوانید تا راهنمای تردمیل باز شود.' : 'Scan with your phone camera to open the treadmill guide.'}
                  </p>
                  <Link to="/q/treadmill" className="mt-1 inline-block text-[10px] text-lime hover:underline">
                    {fa ? 'باز کردن راهنما' : 'Open guide'}
                  </Link>
                </div>
              </div>
              {db.settings.mapUrl ? (
                <a href={db.settings.mapUrl} target="_blank" rel="noreferrer">
                  <Button className="w-full" variant="outline">
                    <MapPin size={15} /> {t('landing.mapCta')}
                  </Button>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 pb-20 sm:px-6">
        <div className="glass reveal relative overflow-hidden p-7 text-center sm:p-12">
          <div className="absolute inset-0 -z-10 bg-gradient-to-tr from-teal/10 via-transparent to-lime/10" />
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t('landing.ctaTitle')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/45">{t('landing.ctaDesc')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/login">
              <Button size="lg">{t('landing.ctaStart')} <ArrowLeft size={16} /></Button>
            </Link>
            <Link to="/blog">
              <Button size="lg" variant="outline">{fa ? 'خواندن مجله ICE GYM' : 'Read the ICE GYM journal'}</Button>
            </Link>
          </div>
          <p className="mt-6 text-[10px] text-white/30">{t('landing.demoNotice')}</p>
        </div>
      </section>

      <PublicFooter />

      <a
        href="#features"
        className="sr-only focus:not-sr-only focus:fixed focus:bottom-4 focus:start-4 focus:z-50 focus:rounded-xl focus:bg-lime focus:px-4 focus:py-2 focus:text-sm focus:text-ink-950"
      >
        {fa ? 'پرش به محتوا' : 'Skip to content'}
      </a>
    </div>
  );
}
