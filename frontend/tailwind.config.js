/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'Geist', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        // Brand accent: periwinkle. Replaces Tailwind's cyan everywhere it is already referenced.
        cyan: {
          50: '#F3F5FF', 100: '#E6EAFF', 200: '#CDD5FF', 300: '#B0BCFF', 400: '#8EA2FF',
          500: '#6F85F5', 600: '#5468DC', 700: '#4352B3', 800: '#364189', 900: '#2B3369', 950: '#1B2045',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(142,162,255,0.25), 0 8px 24px -12px rgba(142,162,255,0.35)',
        danger: '0 0 0 1px rgba(244,63,94,0.3), 0 8px 24px -12px rgba(244,63,94,0.35)',
      },
    },
  },
  plugins: [],
}
