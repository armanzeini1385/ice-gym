import { useTranslation } from 'react-i18next';
import { Lock, Moon, Palette, ShieldCheck, Sun } from 'lucide-react';
import { useDatabase } from '@/stores/database';
import { currentUser } from '@/lib/selectors';
import { useUi } from '@/stores/ui';
import { Badge, Button, Card, PageHeader } from '@/components/ui';
import { BRAND_NAME_FA, BrandLockup, BrandMark, BrandWaves } from '@/components/brand';
import { cn } from '@/lib/utils';

const PALETTE = [
  { key: 'neon', fa: 'یخ روشن', en: 'Ice Glow', hex: '#DAF3FD' },
  { key: 'primary', fa: 'آبی یخی', en: 'Ice Blue', hex: '#B8E5F8' },
  { key: 'secondary', fa: 'آبی یخی عمیق', en: 'Deep Ice Blue', hex: '#6FBEE2' },
  { key: 'deep', fa: 'سرمه‌ای اصلی', en: 'Primary Navy', hex: '#061F30' },
  { key: 'white', fa: 'سفید', en: 'White', hex: '#FFFFFF' },
  { key: 'charcoal', fa: 'زغالی', en: 'Charcoal', hex: '#171B20' },
  { key: 'gray', fa: 'خاکستری خنثی', en: 'Cool Neutral Gray', hex: '#8A98A6' }
] as const;

const ICONS = [
  { src: `${import.meta.env.BASE_URL}icons/icon-512.png`, fa: 'آیکون اپلیکیشن', en: 'App icon', size: 72 },
  { src: `${import.meta.env.BASE_URL}icons/icon-maskable-512.png`, fa: 'آیکون ماسک‌پذیر', en: 'Maskable icon', size: 72 },
  { src: `${import.meta.env.BASE_URL}icons/apple-touch-icon.png`, fa: 'آیکون آیفون', en: 'Apple touch', size: 72 },
  { src: `${import.meta.env.BASE_URL}favicon-32.png`, fa: 'فاوآیکون', en: 'Favicon', size: 32 }
] as const;

export default function ThemeStudio() {
  const { i18n } = useTranslation();
  const fa = i18n.language === 'fa';
  const db = useDatabase();
  const me = currentUser(db);
  const toast = useUi((s) => s.toast);
  const setTheme = useDatabase((s) => s.setTheme);
  const mode = db.theme.mode;

  const switchMode = (next: 'dark' | 'light') => {
    if (next === mode) return;
    setTheme({ mode: next }, me?.id ?? 'u-admin');
    toast(fa ? 'حالت نمایش پیش‌فرض باشگاه به‌روز شد.' : 'Default display mode updated.');
  };

  return (
    <>
      <PageHeader
        eyebrow={fa ? 'هویت بصری' : 'Brand identity'}
        title={fa ? 'راهنمای رسمی برند' : 'Official brand guide'}
        subtitle={
          fa
            ? 'لوگو و پالت رنگی ICE GYM قفل شده‌اند تا در همه پنل‌ها، صفحات عمومی، کارت‌ها و چاپی‌ها یکسان بمانند.'
            : 'The ICE GYM logo and palette are locked so every panel, public page, card and print stays consistent.'
        }
        actions={
          <Badge tone="lime">
            <Lock className="size-3" /> {fa ? 'برند قفل‌شده' : 'Locked brand'}
          </Badge>
        }
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-lime" />
            <h3 className="text-sm font-bold">{fa ? 'لوگوی رسمی' : 'Official logo'}</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-brand-charcoal p-6">
              <BrandMark height={120} glow />
              <span className="text-[10px] text-brand-paper/60">{fa ? 'نشان روی زمینه تیره' : 'Mark on dark'}</span>
            </div>
            <div className="k1-card-paper flex flex-col items-center justify-center gap-3 p-6">
              <BrandMark height={120} />
              <span className="text-[10px] text-brand-deep/60">{fa ? 'نشان روی زمینه روشن' : 'Mark on light'}</span>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-center rounded-2xl border border-white/10 bg-ink-950 p-4">
              <BrandLockup height={44} />
            </div>
            <div className="k1-card-paper flex items-center justify-center p-4">
              <BrandLockup height={44} tone="paper" />
            </div>
          </div>
          <ul className="space-y-1.5 text-[11px] leading-5 text-white/50">
            <li>{fa ? '• نسبت طول به عرض نشان ثابت است؛ کشیدگی، برش و تغییر رنگ مجاز نیست.' : '• The mark keeps its native ratio; no stretching, cropping or recoloring.'}</li>
            <li>{fa ? '• در فضاهای کوچک فقط نشان K و در فضاهای برندینگ نشان همراه نام باشگاه نمایش داده می‌شود.' : '• Tight spaces show only the K mark; branding areas show the mark with the name.'}</li>
            <li>{fa ? `• نام فارسی رسمی: ${BRAND_NAME_FA}` : `• Official Persian name: ${BRAND_NAME_FA}`}</li>
          </ul>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="size-4 text-teal" />
            <h3 className="text-sm font-bold">{fa ? 'پالت رسمی' : 'Official palette'}</h3>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PALETTE.map((swatch) => (
              <div key={swatch.key} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
                <div className="h-14 border-b border-white/10" style={{ backgroundColor: swatch.hex }} />
                <div className="space-y-0.5 p-2.5">
                  <p className="text-[11px] font-bold text-white">{fa ? swatch.fa : swatch.en}</p>
                  <p dir="ltr" className="text-right font-mono text-[10px] text-white/45">{swatch.hex}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="lime-card rounded-2xl p-4">
            <p className="text-xs font-bold">{fa ? 'گرادیان برند' : 'Brand gradient'}</p>
            <p dir="ltr" className="mt-1 text-right font-mono text-[10px] opacity-70">#EAF7FC → #B8E5F8 → #6FBEE2</p>
          </div>
        </Card>

        <Card className="space-y-4">
          <span className="label">{fa ? 'حالت نمایش پیش‌فرض' : 'Default display mode'}</span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['dark', <Moon key="d" className="size-4" />, fa ? 'تیره سرمه‌ای' : 'Navy dark'],
                ['light', <Sun key="l" className="size-4" />, fa ? 'روشن مستقل' : 'Independent light']
              ] as const
            ).map(([value, icon, label]) => (
              <button
                key={value}
                onClick={() => switchMode(value)}
                aria-pressed={mode === value}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition',
                  mode === value ? 'border-lime/40 bg-lime/10 text-lime' : 'border-white/10 bg-white/[0.03] text-white/50 hover:text-white'
                )}
              >
                {icon} {label}
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-white/10 bg-ink-950 p-4">
            <div className="flex items-center justify-between">
              <BrandLockup height={30} subtitle={false} />
              <Button size="sm">{fa ? 'رزرو' : 'Book'}</Button>
            </div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-base font-bold text-white">{fa ? 'استخر المپیک' : 'Olympic pool'}</p>
              <p className="mt-1 text-[11px] text-white/45">{fa ? '۶ خط شنا، مربی حاضر، رزرو جلسه‌ای' : '6 lanes, coach on deck, session booking'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="lime">{fa ? 'فعال' : 'Active'}</Badge>
                <Badge tone="teal">{fa ? 'مربی' : 'Coach'}</Badge>
                <Badge tone="deep">VIP</Badge>
                <Badge tone="amber">{fa ? 'هشدار' : 'Warning'}</Badge>
                <Badge tone="coral">{fa ? 'خطا' : 'Error'}</Badge>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-white/35">
            {fa
              ? 'رنگ‌های زرد و قرمز فقط برای هشدار و خطا استفاده می‌شوند و جزو رنگ برند نیستند.'
              : 'Amber and red are reserved for warnings and errors and are not brand colors.'}
          </p>
        </Card>

        <Card className="space-y-4">
          <span className="label">{fa ? 'آیکون اپلیکیشن، فاوآیکون و تصویر اشتراک‌گذاری' : 'App icons, favicon and share image'}</span>
          <div className="flex flex-wrap items-end gap-4">
            {ICONS.map((icon) => (
              <div key={icon.src} className="flex flex-col items-center gap-1.5">
                <img src={icon.src} alt={fa ? icon.fa : icon.en} width={icon.size} height={icon.size} className="rounded-2xl border border-white/10" />
                <span className="text-[10px] text-white/40">{fa ? icon.fa : icon.en}</span>
              </div>
            ))}
          </div>
          <img src={`${import.meta.env.BASE_URL}brand/ice-share.png`} alt={fa ? 'تصویر اشتراک‌گذاری' : 'Share image'} className="w-full rounded-2xl border border-white/10" loading="lazy" />
          <div className="k1-card-paper overflow-hidden p-0">
            <div className="px-5 pb-2 pt-5">
              <BrandLockup height={40} tone="paper" />
              <p className="mt-3 text-[11px] text-brand-deep/70">{fa ? 'زبان کارت ویزیت: زمینه یخی، منحنی‌های نرم و موج سرمه‌ای' : 'Business-card language: ice field, soft curves, navy wave'}</p>
            </div>
            <BrandWaves height={56} />
          </div>
        </Card>
      </div>
    </>
  );
}
