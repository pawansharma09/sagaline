/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Outfit"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        obsidian: '#08090C',
        surface: {
          DEFAULT: '#101218',
          raised: '#151821',
          hover: '#1A1E29',
        },
        ink: {
          DEFAULT: '#F4F6FA',
          secondary: '#A1A9BC',
          muted: '#747D94',
        },
      },
      boxShadow: {
        cinematic: '0 20px 50px -20px rgba(0, 0, 0, 0.8)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        checkPop: {
          '0%': { transform: 'scale(0.85)' },
          '50%': { transform: 'scale(1.16)' },
          '100%': { transform: 'scale(1)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.42s cubic-bezier(0.22, 1, 0.36, 1) both',
        'check-pop': 'checkPop 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'pulse-glow': 'pulseGlow 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
