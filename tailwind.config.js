/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'azure-glaze': {
          DEFAULT: '#1C99ED',   // Primary CTA buttons & active nav links
          hover: '#147BC2',     // Primary CTA hover
          dark: '#147BC2',      // Alias for hover/deep azure glaze
          light: '#EBF2F7',     // Soft porcelain surface tint
        },
        porcelain: {
          DEFAULT: '#EBF2F7',   // Product card backgrounds, feature boxes, subtle containers
          light: '#F7FAFC',     // Main page background for reading & product grid areas
        },
        'mist-wall': '#D3E1EC', // Hero section backdrop, header/footer surface
        'slate-rim': '#A8C2D6', // Card borders, subtle section dividers, badges
        'cobalt-ink': {
          DEFAULT: '#132638',   // All headings, body copy, and prices
          soft: '#2C4359',      // Secondary body copy
          muted: '#4D657A',     // Captions and muted metadata
        },
      },
      fontFamily: {
        serif: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 16px 36px -14px rgba(19, 38, 56, 0.14)',
      },
    },
  },
  plugins: [],
}
