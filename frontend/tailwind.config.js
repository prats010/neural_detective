/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#000000',
        surface: '#05050a',
        panel: '#080812',
        border: '#161622',
        accent: '#00e5ff',
        'accent-secondary': '#7c4dff',
        danger: '#ff1744',
        success: '#1de9b6',
        'text-primary': '#eceff1',
        'text-secondary': '#90a4ae',
        'text-muted': '#546e7a',
        'node-person': '#00e5ff',    /* Bright Cyan (Hot Stars) */
        'node-skill': '#1de9b6',     /* Teal (Ionized Gas) */
        'node-company': '#7c4dff',   /* Deep Purple (Space Dust) */
        'node-concept': '#e040fb',   /* Magenta (Nebulae) */
        'node-tool': '#536dfe',      /* Indigo (Cosmic Rays) */
        'node-date': '#cfd8dc',      /* Silver (Starlight) */
        'node-location': '#ffe57f',  /* Pale Gold (Galaxies) */
        'node-other': '#78909c',     /* Steel Blue */
      },
      fontFamily: {
        heading: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'slide-in-left': 'slideInLeft 0.3s ease-out forwards',
        'slide-in-right': 'slideInRight 0.3s ease-out forwards',
        'slide-in-down': 'slideInDown 0.3s ease-out forwards',
        'slide-up': 'slideUp 0.3s ease-out forwards',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'pulse-ring': 'pulseRing 2s ease-in-out infinite',
        'scan-line': 'scanLine 4s linear infinite',
        'ticker': 'ticker 0.4s ease-out',
        'typing': 'typing 1.5s ease-in-out infinite',
      },
      keyframes: {
        slideInLeft: {
          '0%': { transform: 'translateX(-20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseRing: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(255, 68, 68, 0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(255, 68, 68, 0)' },
        },
        scanLine: {
          '0%': { transform: 'translateY(-100vh)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        ticker: {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '50%': { opacity: '1' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        typing: {
          '0%, 100%': { opacity: '0.3' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
