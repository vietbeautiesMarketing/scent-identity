/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Quicksand"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        studio: {
          cream: '#FAF6F0',
          oat: '#F3ECE1',
          ink: '#1E1B2E',
          muted: '#6E6782',
          blush: '#F9A8D4',
          matcha: '#86EFAC',
          lavender: '#DDD6FE',
          amber: '#FDBA74',
          sky: '#BAE6FD',
        },
      },
      boxShadow: {
        soft: '0 10px 35px -8px rgba(30, 27, 46, 0.12)',
        pill: '0 6px 20px -4px rgba(30, 27, 46, 0.14)',
      },
    },
  },
  plugins: [],
};
