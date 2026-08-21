/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0d1a1c',
        panel: '#132427',
        panel2: '#182d31',
        line: '#24393d',
        teal: '#55d6c2',
        tealdim: '#2f6e64',
        pink: '#ef7fb0',
        amber: '#e9a94a',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
