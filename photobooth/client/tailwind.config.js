/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: '#FBF3EA',
          soft: '#FFFCF9',
          deep: '#F2E4D4',
        },
        blush: {
          DEFAULT: '#F6DCE0',
          light: '#FCEDEF',
          dark: '#EFC4CB',
        },
        rose: {
          DEFAULT: '#E2899A',
          deep: '#C65D74',
          light: '#F0AEBA',
        },
        gold: {
          DEFAULT: '#CFA46B',
          light: '#E2C495',
        },
        ink: {
          DEFAULT: '#3A2C2E',
          soft: '#6B5557',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        script: ['"Caveat"', 'cursive'],
        body: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(198, 93, 116, 0.15)',
        soft: '0 4px 24px rgba(58, 44, 46, 0.08)',
        glow: '0 0 40px rgba(226, 137, 154, 0.35)',
      },
      backgroundImage: {
        'grain': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.4'/%3E%3C/svg%3E\")",
      },
      animation: {
        'float-slow': 'float 9s ease-in-out infinite',
        'float-med': 'float 6.5s ease-in-out infinite',
        'float-fast': 'float 4.5s ease-in-out infinite',
        'sway': 'sway 7s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 3.5s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0) translateX(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-22px) translateX(8px) rotate(6deg)' },
        },
        sway: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: 0.6, transform: 'scale(1)' },
          '50%': { opacity: 1, transform: 'scale(1.05)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
