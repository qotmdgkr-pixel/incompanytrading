/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#EF4444', light: '#FEF2F2', dark: '#DC2626' },
      },
    },
  },
  plugins: [],
};
