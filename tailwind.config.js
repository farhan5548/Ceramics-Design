/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        terracotta: {
          DEFAULT: '#9C5735',   // Primary CTA buttons & active nav links
          hover: '#824629',     // Primary CTA hover
          dark: '#824629',      // Alias for hover/deep terracotta
          light: '#E6E3D8',     // Soft oatmeal surface tint
        },
        oatmeal: {
          DEFAULT: '#E6E3D8',   // Product card backgrounds, feature boxes, subtle containers
          light: '#F4F3EF',     // Main page background for reading & product grid areas
        },
        'sage-wall': '#B8B8AE', // Hero section backdrop, header/footer surface
        oak: '#C7B193',         // Card borders, subtle section dividers, badges
        espresso: {
          DEFAULT: '#2A2421',   // All headings, body copy, and prices
          soft: '#463D38',      // Secondary body copy
          muted: '#5E534C',     // Captions and muted metadata
        },
        // Semantic aliases mapped to Kiln & Clay palette
        linen: '#F4F3EF',
        sand: '#E6E3D8',
        clay: '#C7B193',
        skybrand: '#9C5735',
        celadon: {
          DEFAULT: '#9C5735',
          light: '#E6E3D8',
        },
        ochre: '#C7B193',
      },
      fontFamily: {
        serif: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 16px 36px -14px rgba(42, 36, 33, 0.14)',
      },
    },
  },
  plugins: [],
}
