import type { Config } from 'tailwindcss';
import { fontFamily } from 'tailwindcss/defaultTheme';

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', ...fontFamily.sans]
      },
      colors: {
        bahama: {
          aqua: '#00b4d8',
          gold: '#f59e0b',
          navy: '#0a2239',
          sand: '#fef9ef'
        }
      },
      boxShadow: {
        glass: '0 20px 45px rgba(10,34,57,0.25)'
      }
    }
  },
  plugins: []
};

export default config;
