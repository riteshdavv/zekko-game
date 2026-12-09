import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        plum: {
          shadow: '#0B080D',
          midnight: '#151019',
          aubergine: '#302333',
          raised: '#413044',
        },
        coral: {
          DEFAULT: '#FF6B67',
          muted: '#FF8A86',
        },
        champagne: '#E7CBA8',
        ivory: '#F2EDE8',
        mauve: '#B8AAB8',
        // Semantic aliases mapped to the Midnight Plum × Electric Coral system
        space: {
          950: '#0B080D',
          900: '#151019',
          800: '#302333',
          700: '#413044',
        },
      },
      fontFamily: {
        display: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
