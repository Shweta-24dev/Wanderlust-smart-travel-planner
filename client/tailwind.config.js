/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'] },
      colors: {
        ink: '#22324A',
        muted: '#5B6B82',
        mist: '#F2F7FB',
        lagoon: { 50: '#EEF7FC', 100: '#D9EDF8', 200: '#B8DCF0', 300: '#8CC6E6', 400: '#5FAAD6', 500: '#3A86B8', 600: '#2D6F9C', 700: '#265A7F' },
        mint: { 100: '#DDF5EC', 200: '#BDEBDB', 400: '#6CCBA8', 600: '#2F9E7C', 700: '#1F6F57' },
        peach: { 100: '#FFEBE0', 200: '#FFD6C2', 400: '#FFA982', 600: '#E07A4A', 700: '#9C4A1E' },
        lilac: { 100: '#EEE9FD', 200: '#D9D0FA', 400: '#A895EE' },
        sun: { 100: '#FFF6D6', 200: '#FBE8A0', 400: '#F2CB4F', 700: '#7A5B05' },
        rose: { 100: '#FDE4E7', 200: '#F8C5CC', 400: '#F08A97', 600: '#C94455', 700: '#9B2C3B' },
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(45, 111, 156, 0.25), 0 2px 6px -2px rgba(45, 111, 156, 0.12)',
        glow: '0 8px 20px -8px rgba(45, 111, 156, 0.55), inset 0 1px 0 rgba(255,255,255,0.45)',
      },
    },
  },
  plugins: [],
};
