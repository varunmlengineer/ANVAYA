/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#10151C',
        graphite: '#1A222D',
        line: '#293646',
        signal: '#56C8D8',
        glow: '#3E9CA8',
        research: '#66C69A',
        warning: '#E6B566',
        critical: '#E47777',
        paper: '#E9EEF2',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px #3E9CA8, 0 0 24px -6px #3E9CA8',
      },
    },
  },
  plugins: [],
};