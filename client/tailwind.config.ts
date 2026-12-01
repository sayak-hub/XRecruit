import type { Config } from 'tailwindcss';
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        crimson: { DEFAULT: '#D3151F', deep: '#9F0F18', tint: '#FEEEEF' }, xime: '#ED1B24',
        ink: '#231B1C', slate: '#6B6164', rule: '#EBE1E2', blush: '#FBF5F5',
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
