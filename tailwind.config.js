/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#040A16',
          900: '#050D1C',
          800: '#0B1A30',
          700: '#10233F',
          600: '#193152',
        },
        gold: {
          300: '#E5CA95',
          400: '#D3AF70',
          500: '#C49A52',
          600: '#A57E3B',
        },
        ivory: '#F7F2E9',
        mist: '#94A3B8',
      },
      fontFamily: {
        serif: ['"Playfair Display"', '"Noto Serif Sinhala"', 'Georgia', 'serif'],
        sans: ['Inter', '"Noto Sans Sinhala"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 10px 40px -10px rgba(211, 175, 112, 0.25)',
        card: '0 20px 50px -20px rgba(0, 0, 0, 0.6)',
      },
    },
  },
  plugins: [],
};
