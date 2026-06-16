
module.exports = {
  content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}'
],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef0fb',
          100: '#dce1f7',
          200: '#b9c3ef',
          300: '#96a5e7',
          400: '#5f73d4',
          500: '#2f45b5',
          600: '#0c1886',
          700: '#0a1470',
          800: '#08105a',
          900: '#050c44',
          950: '#03082e',
        }
      }
    },
  },
  plugins: [],
}
