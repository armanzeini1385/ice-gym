import { useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Apple,
  BarChart3,
  Bell,
  Bot,
  CalendarCheck,
  CalendarDays,
  Camera,
  ChefHat,
  ChevronDown,
  Contact,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LibraryBig,
  ListChecks,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Newspaper,
  Palette,
  PlayCircle,
  QrCode,
  ScanLine,
  Scissors,
  Server,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TicketPercent,
  TrendingUp,
  Trophy,
  UserRound,
  Users,
  UtensilsCrossed,
  Video,
  Wallet,
  X
} from 'lucide-react';
import type { Role } from '@/types';
import { useDatabase } from '@/stores/database';
import { currentUser, notificationsFor, unreadCount } from '@/lib/selectors';
import { cn } from '@/lib/utils';
import { switchLanguage, currentLanguage } from '@/i18n';
import { Avatar, Badge, Button, StatusDot } from '@/components/ui';
import { useUi } from '@/stores/ui';
import { relativeTime } from '@/lib/utils';
import { toPersianDigits } from '@/lib/format';
import { ThemeToggle } from '@/components/theme-provider';
import { BrandMark, BrandWordmark } from '@/components/brand';

export function roleHome(role: Role | undefined): string {
  if (role === 'coach') return '/coach';
  if (role === 'chef') return '/kitchen';
  if (role === 'specialist') return '/specialist';
  if (role === 'receptionist') return '/reception';
  if (role === 'admin' || role === 'super_admin' || role === 'manager' || role === 'nutritionist') {
    return '/admin';
  }
  return '/app';
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5 transition hover:opacity-90" aria-label="K1 GYM SPORT">
      <BrandMark height={compact ? 34 : 40} className="transition group-hover:scale-[1.03]" />
      {!compact ? <BrandWordmark /> : null}
    </Link>
  );
}

export function LanguageToggle({ className }: { className?: string }) {
  const lang = currentLanguage();
  return (
    <button
      onClick={() => switchLanguage(lang === 'fa' ? 'en' : 'fa')}
      className={cn(
        'inline-flex h-9 items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 text-[11px] font-semibold text-white/60 transition hover:border-white/25 hover:text-white active:scale-95',
        className
      )}
      aria-label="language"
    >
      <span className={lang === 'fa' ? 'text-lime' : undefined}>فا</span>
      <span className="text-white/20">/</span>
      <span className={lang === 'en' ? 'text-lime' : undefined}>EN</span>
    </button>
  );
}

export function NotificationButton() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const [open, setOpen] = useState(false);
  const items = me ? notificationsFor(db, me.id) : [];
  const unread = me ? unreadCount(db, me.id) : 0;
  const markRead = useDatabase((s) => s.markNotificationRead);
  const markAll = useDatabase((s) => s.markAllNotificationsRead);

  return (
    <div className="static sm:relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/65 transition hover:border-white/25 hover:text-white active:scale-95"
        aria-label={t('common.notifications')}
        aria-expanded={open}
      >
        <Bell size={17} />
        {unread > 0 ? (
          <span className="absolute end-2 top-2 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-coral ring-2 ring-ink-900">
            <span className="sr-only">{toPersianDigits(unread, lang)}</span>
          </span>
        ) : null}
      </button>
      {open ? (
        <>
          <div className="pop-backdrop fixed inset-0 z-[70]" onClick={() => setOpen(false)} />
          <div className="pop-panel fixed inset-x-3 top-[4.5rem] z-[75] overflow-hidden sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-2.5 sm:w-[21rem]">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{t('common.notifications')}</span>
                {unread > 0 ? (
                  <span className="rounded-full bg-coral/15 px-2 py-0.5 text-[10px] font-bold text-coral">
                    {toPersianDigits(unread, lang)}
                  </span>
                ) : null}
              </div>
              {me ? (
                <button onClick={() => markAll(me.id)} className="text-[11px] font-medium text-lime hover:underline">
                  {t('common.markAllRead')}
                </button>
              ) : null}
            </div>
            <div className="max-h-[min(24rem,60vh)] overflow-y-auto">
              {items.length === 0 ? (
                <p className="px-4 py-10 text-center text-xs text-white/40">{t('common.noNotifications')}</p>
              ) : (
                items.slice(0, 12).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      markRead(n.id);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full gap-3 border-b border-white/5 px-4 py-3 text-start transition last:border-0 hover:bg-white/[0.04]',
                      !n.read && 'bg-lime/[0.05]'
                    )}
                  >
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-white/15' : 'bg-lime')} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-white/85">{lang === 'fa' ? n.titleFa : n.titleEn}</span>
                      <span className="mt-0.5 line-clamp-2 block text-[11px] leading-5 text-white/45">
                        {lang === 'fa' ? n.bodyFa : n.bodyEn}
                      </span>
                      <span className="mt-1 block text-[10px] text-white/25">{relativeTime(n.createdAt, lang)}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
            {me?.role === 'member' ? (
              <Link
                to="/app/notifications"
                onClick={() => setOpen(false)}
                className="block border-t border-white/10 px-4 py-3 text-center text-[11px] font-semibold text-lime hover:bg-white/[0.03]"
              >
                {t('common.viewAll')}
              </Link>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-ink-900">
      <Outlet />
    </div>
  );
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

function useNav(): NavItem[] {
  const { t } = useTranslation();
  return useMemo(
    () => [
      { to: '/app', label: t('nav.dashboard'), icon: <LayoutDashboard size={18} />, end: true },
      { to: '/app/profile', label: t('nav.profile'), icon: <UserRound size={18} /> },
      { to: '/app/plan', label: t('nav.plan'), icon: <Dumbbell size={18} /> },
      { to: '/app/player', label: t('nav.player'), icon: <PlayCircle size={18} /> },
      { to: '/app/exercises', label: t('nav.exercises'), icon: <LibraryBig size={18} /> },
      { to: '/app/nutrition', label: t('nav.nutrition'), icon: <Apple size={18} /> },
      { to: '/app/scanner', label: t('nav.scanner'), icon: <ScanLine size={18} /> },
      { to: '/app/food-assistant', label: t('nav.foodAssistant'), icon: <MessageCircle size={18} /> },
      { to: '/app/video', label: t('nav.video'), icon: <Video size={18} /> },
      { to: '/app/progress', label: t('nav.progress'), icon: <TrendingUp size={18} /> },
      { to: '/app/recovery', label: t('nav.recovery'), icon: <Moon size={18} /> },
      { to: '/app/community', label: t('nav.community'), icon: <Users size={18} /> },
      { to: '/app/rewards', label: t('nav.rewards'), icon: <Trophy size={18} /> },
      { to: '/app/booking', label: t('nav.booking'), icon: <CalendarDays size={18} /> },
      { to: '/app/services', label: t('nav.services'), icon: <Store size={18} /> },
      { to: '/app/food', label: t('nav.food'), icon: <UtensilsCrossed size={18} /> },
      { to: '/app/wallet', label: t('nav.wallet'), icon: <Wallet size={18} /> },
      { to: '/app/photo', label: t('nav.photo'), icon: <Camera size={18} /> },
      { to: '/app/equipment', label: t('nav.equipment'), icon: <QrCode size={18} /> },
      { to: '/app/notifications', label: t('nav.notifications'), icon: <Bell size={18} /> },
      { to: '/app/ai', label: t('nav.aiCoach'), icon: <Sparkles size={18} /> },
      { to: '/app/membership', label: t('nav.membership'), icon: <CreditCard size={18} /> },
      { to: '/app/settings', label: t('nav.settings'), icon: <Settings size={18} /> }
    ],
    [t]
  );
}

function useCoachNav(): NavItem[] {
  const { t } = useTranslation();
  return [
    { to: '/coach', label: t('nav.dashboard'), icon: <LayoutDashboard size={18} />, end: true },
    { to: '/coach/clients', label: t('nav.clients'), icon: <Users size={18} /> },
    { to: '/coach/plans', label: t('nav.planReview'), icon: <ListChecks size={18} /> },
    { to: '/coach/ai', label: t('nav.aiCoach'), icon: <Sparkles size={18} /> },
    { to: '/coach/settings', label: t('nav.settings'), icon: <Settings size={18} /> }
  ];
}

function useAdminNav(role: Role | undefined): NavItem[] {
  const { t } = useTranslation();
  const all: (NavItem & { roles?: Role[] })[] = [
    { to: '/admin', label: t('nav.dashboard'), icon: <LayoutDashboard size={18} />, end: true },
    { to: '/admin/members', label: t('nav.members'), icon: <Users size={18} />, roles: ['admin', 'super_admin', 'manager', 'receptionist', 'nutritionist'] },
    { to: '/admin/memberships', label: t('nav.membershipAdmin'), icon: <CreditCard size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/coaches', label: t('nav.coaches'), icon: <Contact size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/reservations', label: t('nav.reservations'), icon: <CalendarCheck size={18} />, roles: ['admin', 'super_admin', 'manager', 'receptionist'] },
    { to: '/admin/spaces', label: t('nav.spacesAdmin'), icon: <Store size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/menu', label: t('nav.menuAdmin'), icon: <UtensilsCrossed size={18} />, roles: ['admin', 'super_admin', 'manager', 'chef'] },
    { to: '/admin/orders', label: t('nav.ordersAdmin'), icon: <ShoppingBag size={18} />, roles: ['admin', 'super_admin', 'manager', 'chef'] },
    { to: '/admin/coupons', label: t('nav.coupons'), icon: <TicketPercent size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/wallet', label: t('nav.walletAdmin'), icon: <Wallet size={18} />, roles: ['admin', 'super_admin', 'manager', 'receptionist'] },
    { to: '/admin/blog', label: t('nav.blogAdmin'), icon: <Newspaper size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/theme', label: t('nav.themeStudio'), icon: <Palette size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/finance', label: t('nav.finance'), icon: <CreditCard size={18} />, roles: ['admin', 'super_admin', 'manager', 'receptionist'] },
    { to: '/admin/crm', label: t('nav.crm'), icon: <MessageCircle size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/analytics', label: t('nav.analytics'), icon: <BarChart3 size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/equipment', label: t('nav.equipmentAdmin'), icon: <QrCode size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/ai', label: t('nav.aiCenter'), icon: <Bot size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/workflows', label: t('nav.workflows'), icon: <Server size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/audit', label: t('nav.audit'), icon: <ShieldCheck size={18} />, roles: ['admin', 'super_admin', 'manager'] },
    { to: '/admin/settings', label: t('nav.settings'), icon: <Settings size={18} />, roles: ['admin', 'super_admin', 'manager'] }
  ];
  return all
    .filter((item) => !item.roles || item.roles.includes(role ?? 'member'))
    .map(({ roles: _roles, ...item }) => item);
}

function useKitchenNav(): NavItem[] {
  const { t } = useTranslation();
  return [
    { to: '/kitchen', label: t('nav.kitchen'), icon: <ChefHat size={18} />, end: true },
    { to: '/kitchen/menu', label: t('nav.menuAdmin'), icon: <UtensilsCrossed size={18} /> }
  ];
}

function useReceptionNav(): NavItem[] {
  const { t } = useTranslation();
  return [
    { to: '/reception', label: t('nav.reception'), icon: <QrCode size={18} />, end: true },
    { to: '/admin/reservations', label: t('nav.reservations'), icon: <CalendarCheck size={18} /> },
    { to: '/admin/wallet', label: t('nav.walletAdmin'), icon: <Wallet size={18} /> },
    { to: '/admin/members', label: t('nav.members'), icon: <Users size={18} /> }
  ];
}

function useSpecialistNav(): NavItem[] {
  const { t } = useTranslation();
  return [
    { to: '/specialist', label: t('nav.specialistPanel'), icon: <Scissors size={18} />, end: true }
  ];
}

function SidebarNav({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition duration-200',
              isActive
                ? 'bg-lime/10 text-lime shadow-[inset_0_0_0_1px_rgb(var(--lime)/0.2)]'
                : 'text-white/50 hover:bg-white/[0.05] hover:text-white'
            )
          }
        >
          <span className="opacity-80 transition group-hover:opacity-100">{item.icon}</span>
          <span className="truncate">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function UserMenu() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const db = useDatabase();
  const me = currentUser(db);
  const logout = useDatabase((s) => s.logout);
  const resetDemo = useDatabase((s) => s.resetDemo);
  const toast = useUi((s) => s.toast);
  const [open, setOpen] = useState(false);
  if (!me) return null;

  const roleLabel =
    me.role === 'member'
      ? t('auth.member')
      : me.role === 'coach'
        ? t('auth.coach')
        : me.employeeTitleFa ?? t('auth.admin');

  return (
    <div className="static sm:relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pe-1.5 ps-1 transition hover:border-white/25 active:scale-[0.98]"
        aria-expanded={open}
        aria-label={me.nameFa}
      >
        <Avatar name={me.nameFa} size={32} />
        <span className="hidden text-start sm:block">
          <span className="block max-w-[9rem] truncate text-[11px] font-semibold leading-4">
            {i18n.language === 'en' ? me.nameEn : me.nameFa}
          </span>
          <span className="block text-[9px] leading-3 text-white/35">{roleLabel}</span>
        </span>
        <ChevronDown size={14} className="hidden text-white/30 sm:block" />
      </button>
      {open ? (
        <>
          <div className="pop-backdrop fixed inset-0 z-[70]" onClick={() => setOpen(false)} />
          <div className="pop-panel fixed inset-x-3 top-[4.5rem] z-[75] overflow-hidden p-1.5 sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-2.5 sm:w-60">
            <div className="flex items-center gap-3 rounded-xl px-2.5 py-2.5">
              <Avatar name={me.nameFa} size={38} />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{i18n.language === 'en' ? me.nameEn : me.nameFa}</p>
                <p className="truncate text-[10px] text-white/35">{me.email}</p>
              </div>
            </div>
            <div className="divider my-1" />
            <Link
              to={me.role === 'member' ? '/app/settings' : me.role === 'coach' ? '/coach/settings' : '/admin/settings'}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs text-white/65 transition hover:bg-white/5 hover:text-white"
            >
              <Settings size={15} /> {t('nav.settings')}
            </Link>
            <button
              onClick={() => {
                resetDemo();
                setOpen(false);
                toast(t('common.saved'), 'info');
                navigate('/login');
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-xs text-white/65 transition hover:bg-white/5 hover:text-white"
            >
              <Sparkles size={15} /> {t('settings.resetDemo')}
            </button>
            <div className="divider my-1" />
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-xs text-coral transition hover:bg-coral/10"
            >
              <LogOut size={15} /> {t('common.logout')}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function DashboardLayout() {
  const { t } = useTranslation();
  const db = useDatabase();
  const me = currentUser(db);
  const location = useLocation();
  const sidebarOpen = useUi((s) => s.sidebarOpen);
  const setSidebar = useUi((s) => s.setSidebar);
  const memberNav = useNav();
  const coachNav = useCoachNav();
  const adminNav = useAdminNav(me?.role);
  const kitchenNav = useKitchenNav();
  const receptionNav = useReceptionNav();
  const specialistNav = useSpecialistNav();

  const nav =
    me?.role === 'coach'
      ? coachNav
      : me?.role === 'member'
        ? memberNav
        : me?.role === 'chef'
          ? kitchenNav
          : me?.role === 'receptionist'
            ? receptionNav
            : me?.role === 'specialist'
              ? specialistNav
              : adminNav;
  const section =
    me?.role === 'member'
      ? t('nav.memberSpace')
      : me?.role === 'coach'
        ? t('nav.coachSpace')
        : me?.role === 'chef'
          ? t('nav.kitchenSpace')
          : me?.role === 'receptionist'
            ? t('nav.receptionSpace')
            : me?.role === 'specialist'
              ? t('nav.specialistSpace')
              : t('nav.adminSpace');
  const isDemo = db.settings.aiProvider === 'local';
  const isAdminArea = me?.role && !['member', 'coach', 'chef', 'receptionist', 'specialist'].includes(me.role);

  const activeLabel =
    [...memberNav, ...coachNav, ...adminNav, ...kitchenNav, ...receptionNav, ...specialistNav]
      .filter((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))
      .sort((a, b) => b.to.length - a.to.length)[0]?.label ?? t('nav.dashboard');

  const centerAction =
    me?.role === 'member'
      ? { to: '/app/booking', label: t('nav.booking'), icon: <CalendarDays size={22} /> }
      : me?.role === 'chef'
        ? { to: '/kitchen', label: t('nav.kitchen'), icon: <ChefHat size={22} /> }
        : me?.role === 'receptionist'
          ? { to: '/reception', label: t('nav.reception'), icon: <QrCode size={22} /> }
          : me?.role === 'specialist'
            ? { to: '/specialist', label: t('nav.specialistPanel'), icon: <Scissors size={22} /> }
            : { to: isAdminArea ? '/admin/reservations' : '/coach', label: isAdminArea ? t('nav.reservations') : t('nav.dashboard'), icon: <CalendarCheck size={22} /> };

  const bottomItems = nav.filter((item) => item.to !== centerAction.to);
  const leftItems = bottomItems.slice(0, 2);
  const rightItems = bottomItems.slice(2, 4);

  return (
    <div className="min-h-screen bg-ink-900">
      <div className="pointer-events-none fixed inset-0 -z-10 mesh opacity-90" />
      <div className="pointer-events-none fixed inset-0 -z-10 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />

      <aside className="no-print fixed inset-y-0 start-0 z-50 hidden w-[16.75rem] flex-col border-e border-white/10 bg-ink-950/85 backdrop-blur-2xl lg:flex">
        <div className="flex h-[4.5rem] items-center border-b border-white/10 px-5">
          <Logo />
        </div>
        <div className="px-5 pb-1 pt-4">
          <span className="eyebrow text-white/30">{section}</span>
        </div>
        <SidebarNav items={nav} />
        <div className="border-t border-white/10 p-3">
          <div className="surface-soft flex items-center justify-between px-3 py-2.5">
            <div className="flex items-center gap-2">
              <StatusDot tone={isDemo ? 'amber' : 'lime'} />
              <span className="text-[10px] text-white/40">{isDemo ? t('common.localMode') : t('common.live')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <LanguageToggle />
            </div>
          </div>
        </div>
      </aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="pop-backdrop absolute inset-0" onClick={() => setSidebar(false)} />
          <div className="absolute inset-y-0 start-0 flex w-[18rem] flex-col border-e border-white/10 bg-ink-950 shadow-card">
            <div className="flex h-[4.5rem] items-center justify-between border-b border-white/10 px-4">
              <Logo />
              <button onClick={() => setSidebar(false)} className="icon-btn size-9" aria-label="close">
                <X size={17} />
              </button>
            </div>
            <div className="px-5 pb-1 pt-4">
              <span className="eyebrow text-white/30">{section}</span>
            </div>
            <SidebarNav items={nav} onNavigate={() => setSidebar(false)} />
            <div className="border-t border-white/10 p-3">
              <div className="surface-soft flex items-center justify-between px-3 py-2.5">
                <LanguageToggle />
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="lg:ps-[16.75rem]">
        <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-ink-900/75 backdrop-blur-2xl">
          <div className="flex h-[4.25rem] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setSidebar(true)}
                className="icon-btn size-10 lg:hidden"
                aria-label="menu"
              >
                <Menu size={18} />
              </button>
              <Link to={roleHome(me?.role)} className="shrink-0 lg:hidden" aria-label="K1 GYM SPORT">
                <BrandMark height={30} />
              </Link>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-white/30">
                  {section}
                </p>
                <p className="truncate text-base font-extrabold tracking-tight">{activeLabel}</p>
              </div>
              {isDemo ? (
                <Badge tone="amber" className="hidden md:inline-flex">
                  {t('common.localMode')}
                </Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <LanguageToggle className="hidden sm:inline-flex" />
              <ThemeToggle className="hidden sm:inline-flex" />
              <NotificationButton />
              <UserMenu />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-5 pb-28 sm:px-6 sm:py-6 lg:pb-10">
          <div className="print-only mb-6 border-b-2 border-brand pb-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-3">
                <BrandMark height={44} />
                <BrandWordmark tone="paper" />
              </span>
              <span className="text-[10px] text-brand-gray">{activeLabel}</span>
            </div>
          </div>
          <div key={location.pathname} className="animate-page">
            <Outlet />
          </div>
        </main>
      </div>

      <nav className="no-print fixed inset-x-3 bottom-3 z-40 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="primary">
        <div className="nav-float relative rounded-[30px] px-2 py-2">
          <div className="grid grid-cols-[repeat(5,minmax(0,1fr))] items-end">
            {leftItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex min-w-0 flex-col items-center gap-1 rounded-2xl py-1 text-[10px] transition',
                    isActive ? 'text-lime' : 'text-white/40'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cn('flex size-9 items-center justify-center rounded-xl transition', isActive && 'bg-lime/10')}>
                      {item.icon}
                    </span>
                    <span className="w-full truncate px-1 text-center">{item.label}</span>
                    <span className={cn('size-1 rounded-full', isActive ? 'bg-lime' : 'bg-transparent')} />
                  </>
                )}
              </NavLink>
            ))}
            {leftItems.length < 2 ? <span aria-hidden /> : null}
            <NavLink to={centerAction.to} aria-label={centerAction.label} className="-mt-9 flex min-w-0 flex-col items-center gap-1">
              <span className="flex size-16 items-center justify-center rounded-full bg-lime text-ink-950 shadow-brand ring-[6px] ring-ink-900 transition active:scale-95">
                {centerAction.icon}
              </span>
              <span className="w-full truncate text-center text-[10px] font-semibold text-lime">{centerAction.label}</span>
            </NavLink>
            {rightItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex min-w-0 flex-col items-center gap-1 rounded-2xl py-1 text-[10px] transition',
                    isActive ? 'text-lime' : 'text-white/40'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cn('flex size-9 items-center justify-center rounded-xl transition', isActive && 'bg-lime/10')}>
                      {item.icon}
                    </span>
                    <span className="w-full truncate px-1 text-center">{item.label}</span>
                    <span className={cn('size-1 rounded-full', isActive ? 'bg-lime' : 'bg-transparent')} />
                  </>
                )}
              </NavLink>
            ))}
            {rightItems.length < 2 ? <span aria-hidden /> : null}
          </div>
        </div>
      </nav>
    </div>
  );
}

export function RequireAuth({ roles, children }: { roles?: Role[]; children?: React.ReactNode }) {
  const db = useDatabase();
  const location = useLocation();
  const me = currentUser(db);
  if (!me) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  if (roles && !roles.includes(me.role)) {
    return <Navigate to={roleHome(me.role)} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
}
