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
        theme: {
          bg: 'var(--bg-primary)',
          surface: 'var(--surface-dark)',
          'surface-secondary': 'var(--surface-secondary)',
          border: 'var(--border-subtle)',
          'border-focus': 'var(--border-focus)',
          text: 'var(--text-primary)',
          'text-secondary': 'var(--text-secondary)',
          'text-muted': 'var(--text-muted)',
          accent: 'var(--accent-cta)',
          'accent-text': 'var(--accent-cta-text)',
          'badge-bg': 'var(--badge-bg)',
          'badge-border': 'var(--badge-border)',
          'badge-text': 'var(--badge-text)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        'card': '12px',
        'section': '16px',
        'btn': '10px',
        'input': '8px',
      },
      boxShadow: {
        'theme-cta': '0 4px 20px -2px var(--accent-cta-shadow)',
        'theme-glow': '0 0 35px -5px var(--glow-color)',
      }
    },
  },
  plugins: [],
}
