import type { Config } from 'tailwindcss';
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        crimson: { DEFAULT: '#B01E2F', deep: '#7E1220', tint: '#FBEDEE' },
        ink: '#241A1C', slate: '#6E6366', rule: '#EADFE0', blush: '#FBF6F6',
        ok: '#1F7A4D', warn: '#A86400',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'Segoe UI', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans"', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
