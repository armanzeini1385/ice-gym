import { useId } from 'react';
import { cn } from '@/lib/utils';

export const BRAND_NAME = 'K1 GYM SPORT';
export const BRAND_NAME_FA = 'باشگاه ورزشی کیوان صدرا';
export const MARK_RATIO = 905 / 1140;

const MARK_SOURCES = [96, 192, 384, 768] as const;

function srcSet(ext: 'webp' | 'png') {
  return MARK_SOURCES.map((h) => `${import.meta.env.BASE_URL}brand/k1-mark-${h}.${ext} ${Math.round(h * MARK_RATIO)}w`).join(', ');
}

/** The official K mark, rendered from the supplied logo file at its native aspect ratio. */
export function BrandMark({
  height = 40,
  className,
  alt = BRAND_NAME,
  glow = false
}: {
  height?: number;
  className?: string;
  alt?: string;
  glow?: boolean;
}) {
  const width = Math.round(height * MARK_RATIO);
  const sizes = `${width}px`;
  return (
    <picture className="contents">
      <source type="image/webp" srcSet={srcSet('webp')} sizes={sizes} />
      <img
        src={`${import.meta.env.BASE_URL}brand/${height > 120 ? 'k1-mark-384' : 'k1-mark-192'}.png`}
        srcSet={srcSet('png')}
        sizes={sizes}
        width={width}
        height={height}
        alt={alt}
        draggable={false}
        decoding="async"
        className={cn('shrink-0 select-none object-contain', glow && 'drop-shadow-[0_0_14px_rgba(116,244,1,0.35)]', className)}
        style={{ width, height }}
      />
    </picture>
  );
}

export function BrandWordmark({ className, subtitle = true, tone = 'theme' }: { className?: string; subtitle?: boolean; tone?: 'theme' | 'paper' }) {
  return (
    <span className={cn('flex flex-col leading-none', className)}>
      <span className={cn('k1-wordmark whitespace-nowrap text-[13px]', tone === 'paper' ? 'text-brand-charcoal' : 'text-white')}>
        K1{' '}<span className={tone === 'paper' ? 'text-brand-secondary' : 'text-lime'}>GYM</span>{' '}SPORT
      </span>
      {subtitle ? (
        <span className={cn('mt-1 whitespace-nowrap text-[9.5px] font-semibold', tone === 'paper' ? 'text-brand-deep/70' : 'text-white/45')}>
          {BRAND_NAME_FA}
        </span>
      ) : null}
    </span>
  );
}

export function BrandLockup({
  height = 40,
  compact = false,
  subtitle = true,
  tone = 'theme',
  className
}: {
  height?: number;
  compact?: boolean;
  subtitle?: boolean;
  tone?: 'theme' | 'paper';
  className?: string;
}) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <BrandMark height={height} />
      {!compact ? <BrandWordmark subtitle={subtitle} tone={tone} /> : null}
    </span>
  );
}

/** Curved green waves from the business card; purely decorative. */
export function BrandWaves({ className, height = 72 }: { className?: string; height?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 140"
      preserveAspectRatio="none"
      className={cn('pointer-events-none block w-full', className)}
      style={{ height }}
    >
      <defs>
        <linearGradient id={`${id}-a`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2CBE17" />
          <stop offset="1" stopColor="#74F401" />
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#024714" />
          <stop offset="0.55" stopColor="#0D951E" />
          <stop offset="1" stopColor="#2CBE17" />
        </linearGradient>
      </defs>
      <path d="M0 52 C 260 -8 470 120 770 58 C 960 18 1090 8 1200 26 L1200 140 L0 140 Z" fill={`url(#${id}-a)`} opacity="0.5" />
      <path d="M0 88 C 300 30 520 150 830 92 C 1000 60 1110 50 1200 62 L1200 140 L0 140 Z" fill={`url(#${id}-b)`} />
    </svg>
  );
}

export function BrandSplash({ label }: { label?: string }) {
  return (
    <div role="status" aria-label={label ?? BRAND_NAME} className="mesh flex min-h-screen flex-col items-center justify-center gap-4 bg-ink-900">
      <BrandMark height={96} glow className="animate-pulse" />
      <span className="k1-wordmark text-sm text-white">
        K1{' '}<span className="text-lime">GYM</span>{' '}SPORT
      </span>
      <span className="text-[11px] text-white/45">{label ?? BRAND_NAME_FA}</span>
    </div>
  );
}
