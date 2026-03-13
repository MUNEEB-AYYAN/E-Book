/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ink: {
          50:  '#f0f0ff',
          100: '#e4e4f7',
          200: '#c9c9ef',
          300: '#a9a9e3',
          400: '#8585d4',
          500: '#6464c5',
          600: '#4e4eb0',
          700: '#3d3d92',
          800: '#2d2d6e',
          900: '#1a1a4a',
          950: '#0d0d28',
        },
        gold: {
          300: '#fde68a',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
        parchment: '#faf8f5',
      },
      animation: {
        'fade-up': 'fadeUp 0.5s ease forwards',
        'fade-in': 'fadeIn 0.3s ease forwards',
        'shimmer': 'shimmer 1.5s infinite',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: 0, transform: 'translateY(20px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      boxShadow: {
        'book': '4px 4px 0 0 rgba(26,26,74,0.15)',
        'book-hover': '8px 8px 0 0 rgba(26,26,74,0.2)',
        'card': '0 2px 16px rgba(26,26,74,0.08)',
        'card-hover': '0 8px 32px rgba(26,26,74,0.15)',
      },
    },
  },
  plugins: [],
}
