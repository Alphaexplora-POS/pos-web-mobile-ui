/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Steward POS palette (src/assets/README.md): Navy main, Gold accent only, Parchment backgrounds.
      colors: {
        brand: { DEFAULT: '#1F2B44', dark: '#141C2E', light: '#E8EBF1' },
        accent: { DEFAULT: '#B8913A', dark: '#97762C', light: '#F3EAD6' },
        navy: { DEFAULT: '#1F2B44', 950: '#141C2E', 700: '#33456B', 300: '#8F9AB0' },
        parchment: { DEFAULT: '#F6F1E7', 50: '#FBF8F2', 200: '#ECE3D1', 300: '#DCCFB6' },
        // Energy colours (website + charts). DEFAULT is for shapes; `ink` carries text (4.5:1+).
        gold: { DEFAULT: '#B8913A', ink: '#7D5F1E', light: '#F3EAD6' },
        ember: { DEFAULT: '#E2553A', ink: '#B53A20', light: '#FBE3DC' },
        mango: { DEFAULT: '#F5B83D', light: '#FDF0D3' },
        pandan: { DEFAULT: '#2F9E6A', ink: '#1E7A4E', light: '#DDF1E6' },
        lagoon: { DEFAULT: '#2D7DD2', ink: '#1E5FA8', light: '#DCE9F8' },
        canvas: '#F6F1E7',
        'surface-hover': '#EFE8DA',
        ink: { primary: '#1F2B44', secondary: '#4A5366', muted: '#6B7280' },
        line: '#E3DBCB',
        'line-strong': '#CFC5B1',
        success: { DEFAULT: '#15803D', light: '#DCFCE7' },
        warning: '#B45309',
        error: '#DC2626',
        info: '#2563EB',
      },
      fontFamily: {
        display: ['"Fraunces Variable"', 'Fraunces', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      // Rows/cards that changed after a save glow Mango briefly.
      keyframes: {
        flash: {
          '0%, 35%': { backgroundColor: '#FDF0D3', boxShadow: '0 0 0 3px #F5B83D' },
          '100%': { backgroundColor: 'transparent', boxShadow: '0 0 0 0 rgba(245,184,61,0)' },
        },
      },
      animation: {
        flash: 'flash 1.6s ease-out',
      },
      minHeight: {
        table: '18rem',
        'table-lg': '21rem',
      },
    },
  },
  plugins: [],
};
