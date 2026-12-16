/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 50: '#eef2ff', 100: '#e0e7ff', 600: '#1e3a8a', 700: '#1a2f6e', 800: '#14204d', 900: '#0b1433', 950: '#070d22' },
        brand: { 50: '#eef4ff', 100: '#dbe6ff', 200: '#bdd0ff', 300: '#90b0ff', 400: '#5d86fb', 500: '#3b63f2', 600: '#2847dc', 700: '#2237b5', 800: '#213290', 900: '#202f72' },
        violet: { 500: '#7c5cf6', 600: '#6b46e5', 700: '#5a37c4' },
      },
      fontFamily: { sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'Roboto', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)', lift: '0 10px 30px -12px rgba(30,58,138,.25)' },
    },
  },
  plugins: [],
};
