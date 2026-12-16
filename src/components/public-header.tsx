import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CalendarDays, Menu, X } from 'lucide-react';
import gsap from 'gsap';
import { LanguageToggle, Logo } from '@/components/layout';
import { cn } from '@/lib/utils';

export function PublicHeader() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const [open, setOpen] = useState(false);
  const [shrunk, setShrunk] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  const links = [
    { to: '/', label: fa ? 'خانه' : 'Home', end: true },
    { to: '/spaces', label: fa ? 'فضای باشگاه' : 'Club spaces' },
    { to: '/blog', label: fa ? 'مجله ICE GYM' : 'ICE GYM journal' }
  ];
  const menuLinks = [
    ...links,
    { to: '/#features', label: fa ? 'قابلیت‌ها' : 'Features' },
    { to: '/#plans', label: fa ? 'عضویت' : 'Membership' },
    { to: '/#contact', label: fa ? 'تماس و آدرس' : 'Contact' }
  ];

  useEffect(() => {
    const onScroll = () => setShrunk(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !overlayRef.current) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      if (reduce) return;
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power2.out' });
      gsap.fromTo(
        '[data-menu-item]',
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.055, ease: 'power3.out', delay: 0.05 }
      );
      gsap.fromTo('[data-menu-aside]', { x: 24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.55, delay: 0.2, ease: 'power3.out' });
    }, overlayRef);
    return () => ctx.revert();
  }, [open]);

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 border-b backdrop-blur-xl transition-[height,background-color,border-color] duration-300',
          shrunk ? 'border-white/10 bg-ink-950/90 shadow-lift' : 'border-white/5 bg-ink-900/60'
        )}
      >
        <div
          className={cn(
            'mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 transition-[height] duration-300 sm:px-6',
            shrunk ? 'h-14' : 'h-16'
          )}
        >
          <Logo compact={shrunk} />
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-3.5 py-2 text-xs font-medium transition',
                    isActive ? 'bg-white/10 text-lime' : 'text-white/55 hover:bg-white/5 hover:text-white'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <Link to="/login" className="btn-base hidden h-9 bg-lime px-3.5 text-xs text-ink-950 hover:bg-lime-soft sm:inline-flex">
              {fa ? 'ورود اعضا' : 'Member login'}
              <ArrowLeft size={14} />
            </Link>
            <button
              onClick={() => setOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/60 transition hover:border-white/25 hover:text-white"
              aria-label={fa ? 'منوی اصلی' : 'Main menu'}
              aria-expanded={open}
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <div ref={overlayRef} className="fixed inset-0 z-[70] overflow-y-auto bg-ink-950/95 backdrop-blur-2xl" role="dialog" aria-modal="true">
          <div className="mesh pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative mx-auto flex min-h-full max-w-6xl flex-col px-5 py-5 sm:px-8">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                onClick={() => setOpen(false)}
                className="inline-flex size-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/70 transition hover:text-white"
                aria-label={fa ? 'بستن منو' : 'Close menu'}
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-10 grid flex-1 gap-10 lg:grid-cols-[1.4fr_0.6fr]">
              <nav className="flex flex-col">
                {menuLinks.map((link, index) =>
                  link.to.startsWith('/#') ? (
                    <a
                      key={link.to}
                      data-menu-item
                      href={link.to}
                      onClick={() => setOpen(false)}
                      className="group flex items-center gap-4 border-b border-white/5 py-4 text-3xl font-extrabold tracking-tight text-white/75 transition hover:text-lime sm:py-5 sm:text-4xl"
                    >
                      <span className="text-xs font-mono text-white/25">{String(index + 1).padStart(2, '0')}</span>
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      key={link.to}
                      data-menu-item
                      to={link.to}
                      onClick={() => setOpen(false)}
                      className="group flex items-center gap-4 border-b border-white/5 py-4 text-3xl font-extrabold tracking-tight text-white/75 transition hover:text-lime sm:py-5 sm:text-4xl"
                    >
                      <span className="text-xs font-mono text-white/25">{String(index + 1).padStart(2, '0')}</span>
                      {link.label}
                    </Link>
                  )
                )}
              </nav>

              <aside data-menu-aside className="flex flex-col gap-4 self-start rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <p className="text-xs font-semibold text-white/40">
                  {fa ? 'رزرو سرویس، استخر، سونا و بیشتر' : 'Book services, pool, sauna and more'}
                </p>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="btn-base h-12 justify-center bg-lime text-sm text-ink-950 hover:bg-lime-soft"
                >
                  <CalendarDays size={17} /> {fa ? 'ورود و رزرو' : 'Sign in & book'}
                </Link>
                <div className="space-y-1.5 text-[11px] leading-6 text-white/40">
                  <p>{fa ? 'نشانی باشگاه — به‌زودی اعلام می‌شود' : 'Club address — to be announced'}</p>
                  <p>{fa ? 'تلفن — به‌زودی اعلام می‌شود' : 'Phone — to be announced'}</p>
                  <p>{fa ? 'ساعات کاری — به‌زودی اعلام می‌شود' : 'Opening hours — to be announced'}</p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function PublicFooter() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-ink-950/70">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo />
        <p className="text-[11px] leading-6 text-white/35">
          {fa
            ? 'ICE GYM — بدنسازی، کراس‌فیت، استخر، سونا، پیلاتس، ریکاوری و کافه در یک اکوسیستم.'
            : 'ICE GYM — strength, CrossFit, pool, sauna, pilates, recovery and café in one ecosystem.'}
        </p>
        <p className="text-[10px] text-white/25">
          {fa ? 'باشگاه بدنسازی و کراس‌فیت آیس جیم' : 'ICE GYM Fitness & CrossFit Club'}
        </p>
      </div>
    </footer>
  );
}
