/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        docker: {
          50: '#e0f9ff',
          100: '#b8f0ff',
          200: '#80e5ff',
          300: '#47d9ff',
          400: '#0db7ed',
          500: '#0a9cd4',
          600: '#0880b3',
          700: '#066591',
          800: '#044a70',
          900: '#022f4e',
        },
        whale: {
          950: '#0f1923',
          900: '#1a2634',
          800: '#243347',
          700: '#2e4057',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
