/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          50: '#fffaf2',
          100: '#fdeed7',
          200: '#f9ddb4',
          300: '#f4c482',
          400: '#eca45b',
          500: '#e4873f',
          600: '#c86727',
          700: '#9f4d20',
          800: '#7e3f21',
          900: '#66361f',
        },
        aurora: {
          50: '#eefcf8',
          100: '#d4f7ec',
          200: '#aeeddc',
          300: '#79ddc5',
          400: '#43c6ab',
          500: '#25aa91',
          600: '#188877',
          700: '#166d61',
          800: '#15574f',
          900: '#154943',
        },
      },
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-body)'],
      },
      boxShadow: {
        glow: '0 24px 60px rgba(18, 32, 44, 0.18)',
      },
    },
  },
  plugins: [],
}
