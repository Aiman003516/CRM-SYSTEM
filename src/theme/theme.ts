import { createContext, useState, useMemo } from "react";
import { createTheme } from "@mui/material/styles";
import type { Theme, ThemeOptions } from "@mui/material/styles";

// Define the color mode type
type Mode = 'light' | 'dark';

// Color tokens for LIGHT MODE (from your index.css)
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

// Color tokens for DARK MODE (from the example dashboard)
export const darkTokens = {
    grey: {
        100: "#e0e0e0",
        200: "#c2c2c2",
        300: "#a3a3a3",
        400: "#858585",
        500: "#666666",
        600: "#525252",
        700: "#3d3d3d",
        800: "#292929",
        900: "#141414",
    },
    primary: {
        100: "#d0d1d5",
        200: "#a1a4ab",
        300: "#727681",
        400: "#1F2A40", // Main paper/card color
        500: "#141b2d", // Main background color
    },
    greenAccent: {
        500: "#4cceac",
    },
};

// Function that returns theme settings based on the mode
export const themeSettings = (mode: Mode): ThemeOptions => {
  return {
    palette: {
      mode: mode,
      ...(mode === 'dark'
        ? { // Dark Mode Palette
            primary: {
              main: darkTokens.primary[400],
            },
            secondary: {
              main: darkTokens.greenAccent[500],
            },
            background: {
              default: darkTokens.primary[500],
              paper: darkTokens.primary[400],
            },
            text: {
              primary: darkTokens.grey[100],
              secondary: darkTokens.grey[300],
            },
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
  const [mode, setMode] = useState<Mode>('light');

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () =>
        setMode((prev) => (prev === 'light' ? 'dark' : 'light')),
    }),
    []
  );

  const theme = useMemo(() => createTheme(themeSettings(mode)), [mode]);
  return [theme, colorMode];
};