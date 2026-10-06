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
          cream: '#E1DCC9',
          'cream-dark': '#C9BF9E',
          'cream-light': '#FFFFFF',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        'card': '16px',
        'btn': '12px',
      },
      boxShadow: {
        'cream-sm': '0 0 15px rgba(225, 220, 201, 0.12)',
        'cream-md': '0 0 25px rgba(225, 220, 201, 0.20)',
        'warm-glow': '0 0 40px -10px rgba(65, 45, 21, 0.6)',
      }
    },
  },
  plugins: [],
}
