const c = (v) => `rgb(var(--${v}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: c('bg'),
        card: c('card'),
        ink: c('ink'),
        mute: c('mute'),
        fill: c('fill'),
        accent: c('accent'),
        ok: c('ok'),
        danger: c('danger'),
        warn: c('warn'),
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Inter', 'SF Pro Text', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.04), 0 2px 12px rgb(0 0 0 / 0.04)',
        float: '0 8px 30px rgb(0 0 0 / 0.14), 0 1px 0 rgb(255 255 255 / 0.25) inset',
      },
    },
  },
  plugins: [],
};
