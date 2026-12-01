/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        accent: {
          primary: 'var(--accent-primary)',
          text: 'var(--accent-text)',
        },
        cat: {
          arrangement: 'var(--cat-arrangement)',
          reminder: 'var(--cat-reminder)',
          task: 'var(--cat-task)',
        },
      },
    },
  },
  plugins: [],
};
