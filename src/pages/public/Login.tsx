import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Bot, ShieldCheck, Sparkles, UserRound, Users } from 'lucide-react';
import { Logo, LanguageToggle, roleHome } from '@/components/layout';
import { Avatar, Badge, Button } from '@/components/ui';
import { useDatabase } from '@/stores/database';
import { isSupabaseConfigured } from '@/lib/supabase';
import { formatDate, formatNumber } from '@/lib/format';
import type { User } from '@/types';

const roleMeta: Record<string, { fa: string; en: string; tone: 'lime' | 'teal' | 'deep' | 'neutral' }> = {
  member: { fa: 'ورزشکار', en: 'Member', tone: 'lime' },
  coach: { fa: 'مربی', en: 'Coach', tone: 'teal' },
  admin: { fa: 'مدیر باشگاه', en: 'Admin', tone: 'deep' },
  manager: { fa: 'مدیر عملیات', en: 'Manager', tone: 'deep' },
  nutritionist: { fa: 'کارشناس تغذیه', en: 'Nutritionist', tone: 'teal' },
  receptionist: { fa: 'پذیرش', en: 'Reception', tone: 'neutral' }
};

function AccountCard({ user, onPick }: { user: User; onPick: (u: User) => void }) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const meta = roleMeta[user.role] ?? roleMeta.member;
  const db = useDatabase();
  const profile = db.athleteProfiles.find((p) => p.userId === user.id);
  const membership = db.memberships.find((m) => m.userId === user.id);
  return (
    <button
      onClick={() => onPick(user)}
      className="group glass card-hover w-full p-4 text-start"
    >
      <div className="flex items-start gap-3">
        <Avatar name={user.nameFa} size={46} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-bold">{lang === 'fa' ? user.nameFa : user.nameEn}</p>
            <Badge tone={meta.tone}>{lang === 'fa' ? meta.fa : meta.en}</Badge>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-white/40">{user.email}</p>
          <p className="mt-2 line-clamp-2 text-[10px] leading-5 text-white/35">
            {user.role === 'member' && profile
              ? `${profile.goal === 'fat_loss' ? 'هدف: چربی‌سوزی' : profile.goal === 'muscle_gain' ? 'هدف: حجم‌دهی' : profile.goal === 'strength' ? 'هدف: قدرت' : 'هدف: تناسب اندام'} · ${formatNumber(profile.trainingDays, lang)} روز در هفته${membership ? ` · ${formatDate(membership.endAt, lang)}` : ''}`
              : lang === 'fa'
                ? user.employeeTitleFa ?? 'دسترسی به پنل مدیریتی'
                : user.employeeTitleEn ?? 'Management access'}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3 text-[11px]">
        <span className="text-white/30">{lang === 'fa' ? 'ورود نمایشی' : 'Demo login'}</span>
        <span className="flex items-center gap-1 text-lime transition group-hover:gap-2">
          {lang === 'fa' ? 'ورود به‌عنوان' : 'Enter as'} <ArrowLeft size={13} />
        </span>
      </div>
    </button>
  );
}

export default function Login() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const db = useDatabase();
  const login = useDatabase((s) => s.login);
  const primary = ['u-member-1', 'u-coach-1', 'u-admin']
    .map((id) => db.users.find((u) => u.id === id))
    .filter((u): u is User => Boolean(u));
  const others = db.users.filter(
    (u) => ['manager', 'nutritionist', 'receptionist', 'coach'].includes(u.role) && !primary.some((p) => p.id === u.id)
  );

  const pick = (user: User) => {
    login(user.id);
    const raw = params.get('next');
    const next = raw && raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('://') ? raw : roleHome(user.role);
    navigate(next, { replace: true });
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 mesh" />
      <div className="pointer-events-none absolute inset-0 -z-10 grid-bg opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Link to="/">
            <Button variant="ghost" size="sm">{t('nav.backToSite')}</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative hidden overflow-hidden rounded-[2rem] border border-white/10 lg:block">
          <img src={`${import.meta.env.BASE_URL}images/functional-zone.png`} alt="Keivan functional zone" className="h-[560px] w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-scrim via-scrim/40 to-transparent" />
          <div className="absolute inset-x-6 bottom-6 text-on-scrim">
            <Badge tone="lime"><Sparkles size={12} /> K1 GYM SPORT</Badge>
            <h2 className="mt-3 text-2xl font-extrabold leading-snug text-on-scrim">
              {lang === 'fa' ? 'تمام اکوسیستم تمرین شما، در یک پلتفرم.' : 'Your entire training ecosystem, in one platform.'}
            </h2>
            <p className="mt-2 text-xs leading-6 text-on-scrim/55">
              {lang === 'fa'
                ? 'برنامه هوشمند، مربی صوتی، تغذیه، پیشرفت و مدیریت باشگاه — همه با داده واقعی و قابل ویرایش.'
                : 'Smart plans, voice coach, nutrition, progress and club management — all on real, editable data.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { icon: Bot, text: lang === 'fa' ? '۱۳ ایجنت تخصصی' : '13 AI agents' },
                { icon: ShieldCheck, text: lang === 'fa' ? 'داده محلی و خصوصی' : 'Local, private data' },
                { icon: Users, text: lang === 'fa' ? '۳ فضا: ورزشکار، مربی، مدیر' : '3 spaces: member, coach, admin' }
              ].map((item) => (
                <span key={item.text} className="inline-flex items-center gap-1.5 rounded-full border border-on-scrim/15 bg-on-scrim/10 px-2.5 py-1 text-[10px] text-on-scrim/80">
                  <item.icon size={12} className="text-lime-vivid" /> {item.text}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="animate-rise">
          <div className="mb-6">
            <span className="chip border-lime/20 bg-lime/[0.06] text-lime">
              <UserRound size={12} /> {t('common.demoMode')}
            </span>
            <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">{t('auth.title')}</h1>
            <p className="mt-2 text-sm text-white/45">{t('auth.subtitle')}</p>
          </div>

          {!isSupabaseConfigured ? (
            <div className="mb-5 rounded-2xl border border-warn/20 bg-warn/[0.05] px-4 py-3 text-[11px] leading-6 text-warn/80">
              {t('auth.supabaseNotConfigured')}
            </div>
          ) : null}

          <div className="grid gap-3">
            {primary.map((user) => (
              <AccountCard key={user.id} user={user} onPick={pick} />
            ))}
          </div>

          {others.length > 0 ? (
            <div className="mt-5">
              <p className="mb-2 text-[11px] font-medium text-white/35">{lang === 'fa' ? 'سایر نقش‌های نمایشی' : 'Other demo roles'}</p>
              <div className="flex flex-wrap gap-2">
                {others.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => pick(user)}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/60 transition hover:border-white/25 hover:text-white"
                  >
                    <Avatar name={user.nameFa} size={22} />
                    {lang === 'fa' ? user.nameFa : user.nameEn}
                    <span className="text-white/25">· {lang === 'fa' ? roleMeta[user.role]?.fa : roleMeta[user.role]?.en}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <p className="mt-6 text-center text-[10px] text-white/30 sm:text-start">{t('auth.demoHint')}</p>
        </div>
      </main>
    </div>
  );
}
