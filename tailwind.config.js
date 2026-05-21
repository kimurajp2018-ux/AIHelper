/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          primary: '#080D1F',
          secondary: '#0B1221',
          tertiary: '#0F172A',
          card: 'rgba(15, 23, 42, 0.6)',
        },
        accent: {
          blue: '#3B82F6',
          'blue-light': '#60A5FA',
          'blue-dark': '#1D4ED8',
          cyan: '#22D3EE',
          indigo: '#6366F1',
          violet: '#8B5CF6',
          magenta: '#EC4899',
        },
        text: {
          primary: '#F1F5F9',
          secondary: '#CBD5E1',
          muted: '#94A3B8',
        },
        surface: {
          DEFAULT: 'rgba(15, 23, 42, 0.5)',
          hover: 'rgba(30, 41, 59, 0.6)',
          border: 'rgba(255, 255, 255, 0.06)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'orb-pulse': 'orbPulse 3s ease-in-out infinite',
        'orb-glow': 'orbGlow 2s ease-in-out infinite',
        'wave': 'wave 1.5s ease-in-out infinite',
        'fade-in-up': 'fadeInUp 0.4s ease-out',
        'breathe': 'breathe 4s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'bar-dance': 'barDance 1.2s ease-in-out infinite',
      },
      keyframes: {
        orbPulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.8' },
          '50%': { transform: 'scale(1.05)', opacity: '1' },
        },
        orbGlow: {
          '0%, 100%': { boxShadow: '0 0 30px rgba(59, 130, 246, 0.3), 0 0 60px rgba(99, 102, 241, 0.2)' },
          '50%': { boxShadow: '0 0 50px rgba(59, 130, 246, 0.5), 0 0 100px rgba(99, 102, 241, 0.3)' },
        },
        wave: {
          '0%, 100%': { transform: 'scaleY(0.5)' },
          '50%': { transform: 'scaleY(1)' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        breathe: {
          '0%, 100%': { opacity: '0.6', transform: 'scale(0.98)' },
          '50%': { opacity: '1', transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        barDance: {
          '0%, 100%': { transform: 'scaleY(0.4)' },
          '50%': { transform: 'scaleY(1)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
