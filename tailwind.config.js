/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#F8F7FF',
        primary: '#7566C8',
        secondary: '#A99BEF',
        accent: '#FFCA80',
        success: '#8CC9A5',
        ink: '#29263D',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], display: ['Poppins', 'Inter', 'sans-serif'] },
      boxShadow: { soft: '0 6px 24px -8px rgba(117,102,200,.25)' },
      keyframes: {
        fadeUp: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'none' } },
        pop: { '0%': { transform: 'scale(.9)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } },
      },
      animation: { fadeUp: 'fadeUp .35s ease-out both', pop: 'pop .25s ease-out both' },
    },
  },
  plugins: [],
}
