/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: '#1B2430',
        canvas: '#F7F5F0',
        brand: {
          50: '#EEF3FF',
          100: '#DCE7FF',
          400: '#5B7FE8',
          500: '#3A5FD9',
          600: '#2B49B8',
          700: '#213A93',
        },
        clay: '#C9713D',
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
