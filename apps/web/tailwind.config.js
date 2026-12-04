import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        harbor: {
          950: '#040914',
          900: '#081226',
          800: '#0F2040',
          700: '#183261',
          600: '#244A8A'
        },
        stone: {
          50: '#F7F5F0',
          100: '#EFECE4',
          200: '#E2DDD1'
        }
      },
      boxShadow: {
        'harbor-card': '0 16px 40px -12px rgba(4, 9, 20, 0.14)',
        'harbor-glow': '0 0 48px -8px rgba(56, 189, 248, 0.35)'
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        }
      },
      animation: {
        marquee: 'marquee 32s linear infinite',
        shimmer: 'shimmer 1.8s infinite linear'
      }
    }
  },
  plugins: [typography]
};
