// src/theme.ts
import { createContext, useState, useMemo } from "react";
import { createTheme } from "@mui/material/styles";
import { useTranslation } from 'react-i18next';
import type { Theme, ThemeOptions } from "@mui/material/styles";

// Define the color mode type
type Mode = 'light' | 'dark';

// Color tokens for LIGHT MODE (UNCHANGED)
export const lightTokens = {
  primary: {
    dark: "#0F3D3E",
    main: "#467373",
    light: "#D2E8E3",
  },
  hover: {
    medium: "#5E8C8C",
  },
  text: {
    light: "#FFFFFF",
    dark: "#333333",
  },
  background: {
    default: "#F4F7F6",
    paper: "#FFFFFF",
  },
};

// --- UPDATED: Branded color tokens for DARK MODE ---
export const darkTokens = {
  primary: {
    dark: "#D2E8E3", // Light color for primary accents
    main: "#467373", // Medium color for secondary accents
    light: "#0F3D3E", // Dark color used for paper background
  },
  hover: {
    medium: "#5E8C8C",
  },
  text: {
    light: "#FFFFFF", // Primary text will be light
    dark: "#E0E0E0",  // Secondary text will be a lighter grey
  },
  background: {
    default: "#0A2D2E", // A slightly darker version of your primary-dark for the main background
    paper: "#0F3D3E",   // Your primary-dark color for cards and surfaces
  },
};


// Function that returns theme settings based on the mode
export const themeSettings = (mode: Mode, dir: 'rtl' | 'ltr'): ThemeOptions => {
  return {
    direction: dir, // <-- DYNAMIC DIRECTION
    palette: {
      mode: mode,
      ...(mode === 'dark'
        ? { // Dark Mode Palette
            primary: {
              main: darkTokens.primary.dark,
              dark: darkTokens.primary.main,
              light: darkTokens.primary.light,
            },
            secondary: {
              main: darkTokens.primary.main,
            },
            background: {
              default: darkTokens.background.default,
              paper: darkTokens.background.paper,
            },
            text: {
              primary: darkTokens.text.light,
              secondary: darkTokens.text.dark,
            },
            action: {
              hover: darkTokens.hover.medium,
            }
          }
        : { // Light Mode Palette
            primary: {
              main: lightTokens.primary.main,
              dark: lightTokens.primary.dark,
              light: lightTokens.primary.light,
            },
            secondary: {
              main: lightTokens.primary.light,
            },
            action: {
              hover: lightTokens.hover.medium,
            },
            background: {
              default: lightTokens.background.default,
              paper: lightTokens.background.paper,
            },
            text: {
              primary: lightTokens.text.dark,
              secondary: lightTokens.primary.main,
            },
          }),
    },
    typography: {
      fontFamily: ["Tajawal", "Noto Sans Arabic", "sans-serif"].join(","),
    },
  };
};

// Context and Hook for managing theme state
interface IColorModeContext {
  toggleColorMode: () => void;
}

export const ColorModeContext = createContext<IColorModeContext>({
  toggleColorMode: () => {},
});

export const useMode = (): [Theme, IColorModeContext] => {
  const { i18n } = useTranslation();
  const [mode, setMode] = useState<Mode>('light');

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () =>
        setMode((prev) => (prev === 'light' ? 'dark' : 'light')),
    }),
    []
  );

  const theme = useMemo(() => {
    const dir = i18n.dir();
    return createTheme(themeSettings(mode, dir));
  }, [mode, i18n.language]); // Re-create theme when mode OR language changes

  return [theme, colorMode];
};