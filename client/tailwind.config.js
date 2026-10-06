/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#000000',
          surface: '#1F150C',
          'surface-secondary': '#412D15',
          text: '#E1DCC9',
          'red-primary': '#830000',
          'red-secondary': '#BC0202',
          'red-accent': '#FF0000',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        'card': '14px',
        'btn': '10px',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.4)',
        'soft-lg': '0 10px 30px -4px rgba(0, 0, 0, 0.6)',
        'red-sm': '0 0 15px rgba(255, 0, 0, 0.15)',
        'red-md': '0 0 25px rgba(255, 0, 0, 0.25)',
      }
    },
  },
  plugins: [],
}
