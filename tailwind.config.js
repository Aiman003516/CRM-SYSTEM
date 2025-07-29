// tailwind.config.js

// We import the lightTokens to dynamically create the color mapping.
// This ensures that if you add a new color to your theme, you only have to add it here once.
import { lightTokens } from './src/theme/theme';

/**
 * Creates a mapping from your custom color names to MUI's CSS variables.
 * e.g., { 'primary-dark': 'var(--mui-palette-primary-dark)' }
 */
function generateMuiThemeColors() {
  const muiColors = {};

  // Map palette colors
  for (const paletteKey in lightTokens) {
    if (typeof lightTokens[paletteKey] === 'object') {
      for (const colorKey in lightTokens[paletteKey]) {
        // Creates names like 'primary-dark', 'text-light', etc.
        const colorName = `${paletteKey}-${colorKey}`;
        // Maps to CSS vars like 'var(--mui-palette-primary-dark)'
        muiColors[colorName] = `var(--mui-palette-${paletteKey}-${colorKey})`;
      }
    }
  }
  return muiColors;
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Here we inject our dynamic MUI theme colors into Tailwind.
      colors: {
        ...generateMuiThemeColors(),
      },
      fontFamily: {
        // We can also sync the font family for consistency.
        tajawal: ["Tajawal", "Noto Sans Arabic", "sans-serif"],
      },
    },
  },
  // It's good practice to add the forms plugin for better default form styles.
  plugins: [
    require('@tailwindcss/forms'),
  ],
};