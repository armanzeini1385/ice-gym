import plugin from 'tailwindcss/plugin';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: {
          950: 'rgb(var(--ink-950) / <alpha-value>)',
          900: 'rgb(var(--ink-900) / <alpha-value>)',
          850: 'rgb(var(--ink-850) / <alpha-value>)',
          800: 'rgb(var(--ink-800) / <alpha-value>)',
          700: 'rgb(var(--ink-700) / <alpha-value>)'
        },
        surface: {
          1: 'rgb(var(--surface-1) / <alpha-value>)',
          2: 'rgb(var(--surface-2) / <alpha-value>)',
          3: 'rgb(var(--surface-3) / <alpha-value>)'
        },
        line: 'rgb(var(--line) / <alpha-value>)',
        scrim: 'rgb(var(--scrim) / <alpha-value>)',
        'on-scrim': 'rgb(var(--on-scrim) / <alpha-value>)',
        'lime-vivid': 'rgb(var(--lime-vivid) / <alpha-value>)',
        white: 'rgb(var(--white) / <alpha-value>)',
        lime: { DEFAULT: 'rgb(var(--lime) / <alpha-value>)', soft: 'rgb(var(--lime-soft) / <alpha-value>)' },
        teal: { DEFAULT: 'rgb(var(--teal) / <alpha-value>)', deep: 'rgb(var(--teal-deep) / <alpha-value>)' },
        coral: { DEFAULT: 'rgb(var(--coral) / <alpha-value>)' },
        warn: { DEFAULT: 'rgb(var(--warn) / <alpha-value>)' },
        // Fixed K1 brand colors — identical in both themes (logo, business-card surfaces)
        brand: {
          DEFAULT: 'rgb(var(--k1-primary) / <alpha-value>)',
          neon: 'rgb(var(--k1-neon) / <alpha-value>)',
          secondary: 'rgb(var(--k1-secondary) / <alpha-value>)',
          deep: 'rgb(var(--k1-deep) / <alpha-value>)',
          ink: 'rgb(var(--k1-ink) / <alpha-value>)',
          charcoal: 'rgb(var(--k1-charcoal) / <alpha-value>)',
          gray: 'rgb(var(--k1-gray) / <alpha-value>)',
          paper: 'rgb(var(--k1-paper) / <alpha-value>)'
        },
        'on-brand': 'rgb(var(--on-brand) / <alpha-value>)'
      },
      fontFamily: {
        fa: ['Peyda', 'Vazirmatn', 'system-ui', 'sans-serif'],
        en: ['Space Grotesk', 'Peyda', 'system-ui', 'sans-serif'],
        sans: ['Peyda', 'Vazirmatn', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem'
      },
      boxShadow: {
        glow: 'var(--glow)',
        card: 'var(--card-shadow)',
        lift: 'var(--float-shadow)',
        brand: 'var(--brand-shadow)'
      },
      backgroundImage: {
        'grid-fade':
          'linear-gradient(rgb(var(--k1-primary) / 0.05) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--k1-primary) / 0.05) 1px, transparent 1px)',
        'lime-grad': 'var(--brand-gradient)'
      },
      animation: {
        float: 'float 7s ease-in-out infinite',
        'float-slow': 'float 11s ease-in-out infinite',
        marquee: 'marquee 30s linear infinite',
        'pulse-ring': 'pulseRing 2.4s ease-out infinite',
        shimmer: 'shimmer 1.6s linear infinite'
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' }
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' }
        },
        pulseRing: {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '80%,100%': { transform: 'scale(1.5)', opacity: '0' }
        },
        shimmer: {
          from: { backgroundPosition: '200% 0' },
          to: { backgroundPosition: '-200% 0' }
        }
      }
    }
  },
  plugins: [plugin(({ addVariant }) => addVariant('light', 'html.light &'))]
};
