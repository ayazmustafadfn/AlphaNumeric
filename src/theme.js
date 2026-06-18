import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';

// radius temadan bağımsız sabittir
export const radius = {
  sm: 12,
  md: 18,
  lg: 26,
  pill: 999,
};

// Pastel buton/taş gibi açık zeminlerin üstündeki metin her iki temada da koyu kalır
const INK = '#33304A';

const light = {
  bg: '#F4F1FB',
  bgAlt: '#FBF7FF',
  surface: '#FFFFFF',
  surfaceSoft: '#F1ECFA',

  textDark: '#3A3A4D',
  textMuted: '#8E8AA3',
  textSoft: '#B7B3C9',
  ink: INK,

  lavender: '#C3B6F2',
  lavenderDeep: '#A78EE6',
  blue: '#A7C7F2',
  mint: '#9FE6C9',
  peach: '#FFC9A8',
  pink: '#FFB3C6',
  yellow: '#FFE08A',

  success: '#5FCF9C',
  successSoft: '#D7F5E6',
  successText: '#2E8B6B',
  danger: '#FF8FA0',
  dangerSoft: '#FFE0E5',

  tile: '#EEE7FB',
  tileText: '#5A4E86',
  shadowColor: '#7A6BB0',
  shadowOpacity: 0.18,
  shadowOpacitySoft: 0.12,
};

const dark = {
  bg: '#1E1B2B',
  bgAlt: '#272336',
  surface: '#2C2840',
  surfaceSoft: '#37324D',

  textDark: '#ECE9F5',
  textMuted: '#A39FB8',
  textSoft: '#6F6A85',
  ink: INK,

  // pastel vurgular her iki temada da aynı kalır (koyu zeminde de hoş durur)
  lavender: '#C3B6F2',
  lavenderDeep: '#9B82E8',
  blue: '#A7C7F2',
  mint: '#9FE6C9',
  peach: '#FFC9A8',
  pink: '#FFB3C6',
  yellow: '#FFE08A',

  success: '#5FCF9C',
  successSoft: '#26473A',
  successText: '#8FE6C0',
  danger: '#FF8FA0',
  dangerSoft: '#46262E',

  tile: '#3A3552',
  tileText: '#D8D0F5',
  shadowColor: '#000000',
  shadowOpacity: 0.4,
  shadowOpacitySoft: 0.3,
};

function buildShadows(c) {
  return {
    shadow: {
      shadowColor: c.shadowColor,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: c.shadowOpacity,
      shadowRadius: 12,
      elevation: 4,
    },
    shadowSoft: {
      shadowColor: c.shadowColor,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: c.shadowOpacitySoft,
      shadowRadius: 6,
      elevation: 2,
    },
  };
}

export const THEMES = {
  light: { colors: light, ...buildShadows(light) },
  dark: { colors: dark, ...buildShadows(dark) },
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const toggle = useCallback(() => setMode((m) => (m === 'light' ? 'dark' : 'light')), []);
  const value = useMemo(() => ({ mode, setMode, toggle, ...THEMES[mode] }), [mode, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
