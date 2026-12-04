/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        // Navy is the main brand colour. Teal (Tailwind's default) is the accent.
        navy: {
          50: '#f3f6fb',
          100: '#e3eaf4',
          200: '#c4d2e6',
          300: '#9db3d1',
          400: '#6d8bb5',
          500: '#4a6a96',
          600: '#37527a',
          700: '#2a3f61',
          800: '#1c2d4a',
          900: '#12203a',
        },
      },
    },
  },
  plugins: [],
}
