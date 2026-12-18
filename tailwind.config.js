/** @type {import('tailwindcss').Config} */

// Màu theo ngữ cảnh, đổi theo giao diện (data-theme trên <html>): xem src/index.css.
const token = name => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Noto Sans JP', 'sans-serif'],
      },
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        raised: token('raised'),
        line: token('line'),
        ink: token('ink'),
        muted: token('muted'),
        faint: token('faint'),
        primary: {
          DEFAULT: token('primary'),
          strong: token('primary-strong'),
        },
        'on-primary': token('on-primary'),
        good: token('good'),
        bad: token('bad'),
        warn: token('warn'),
        info: token('info'),
        hl: token('hl'),
      },
    },
  },
  plugins: [],
}
