import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, useColorScheme as useRNColorScheme, type ViewStyle } from 'react-native';

export type ColorScheme = 'light' | 'dark' | 'system';

export interface ThemeColors {
  brand: { primary: string; primaryLight: string; primaryDark: string; primaryForeground: string; secondary: string; secondaryLight: string; secondaryForeground: string; };
  surface: { background: string; backgroundSecondary: string; backgroundTertiary: string; card: string; cardBorder: string; elevated: string; elevatedBorder: string; };
  content: { primary: string; secondary: string; tertiary: string; inverted: string; disabled: string; placeholder: string; };
  semantic: { success: string; successLight: string; successForeground: string; warning: string; warningLight: string; warningForeground: string; error: string; errorLight: string; errorForeground: string; info: string; infoLight: string; infoForeground: string; };
  interactive: { primary: string; primaryHover: string; primaryActive: string; primaryForeground: string; secondary: string; secondaryHover: string; secondaryActive: string; secondaryForeground: string; outline: string; outlineHover: string; outlineForeground: string; };
  border: { light: string; medium: string; heavy: string; focus: string; };
  status: { submitted: { bg: string; text: string; dot: string }; underReview: { bg: string; text: string; dot: string }; approved: { bg: string; text: string; dot: string }; assigned: { bg: string; text: string; dot: string }; inProgress: { bg: string; text: string; dot: string }; awaitingConfirmation: { bg: string; text: string; dot: string }; completed: { bg: string; text: string; dot: string }; disputed: { bg: string; text: string; dot: string }; rejected: { bg: string; text: string; dot: string }; cancelled: { bg: string; text: string; dot: string }; };
  priority: { low: { bg: string; text: string; dot: string }; normal: { bg: string; text: string; dot: string }; urgent: { bg: string; text: string; dot: string }; };
  shadow: { sm: string; md: string; lg: string; xl: string; };
}

export interface ThemeSpacing { xs: number; sm: number; md: number; lg: number; xl: number; xxl: number; }
export interface ThemeRadius { sm: number; md: number; lg: number; xl: number; full: number; }
export interface ThemeTypography {
  fontSizes: { xs: number; sm: number; md: number; lg: number; xl: number; xxl: number; display: number; };
  fontWeights: { regular: '400'; medium: '500'; semibold: '600'; bold: '700'; extrabold: '800'; };
  lineHeights: { tight: number; normal: number; relaxed: number; };
  letterSpacing: { tight: number; normal: number; wide: number; };
}
export interface Theme {
  colors: ThemeColors;
  spacing: ThemeSpacing;
  radius: ThemeRadius;
  typography: ThemeTypography;
  shadows: { sm: ViewStyle; md: ViewStyle; lg: ViewStyle; xl: ViewStyle; };
  transitions: { fast: number; normal: number; slow: number; };
  zIndices: { base: number; dropdown: number; sticky: number; modal: number; toast: number; tooltip: number; };
}

const lightColors: ThemeColors = {
  brand: { primary: '#172554', primaryLight: '#1e3a8a', primaryDark: '#0f172a', primaryForeground: '#ffffff', secondary: '#2563eb', secondaryLight: '#3b82f6', secondaryForeground: '#ffffff' },
  surface: { background: '#f8fafc', backgroundSecondary: '#f1f5f9', backgroundTertiary: '#e2e8f0', card: '#ffffff', cardBorder: '#e2e8f0', elevated: '#ffffff', elevatedBorder: '#cbd5e1' },
  content: { primary: '#0f172a', secondary: '#334155', tertiary: '#64748b', inverted: '#ffffff', disabled: '#94a3b8', placeholder: '#94a3b8' },
  semantic: { success: '#16a34a', successLight: '#dcfce7', successForeground: '#166534', warning: '#d97706', warningLight: '#fef3c7', warningForeground: '#92400e', error: '#dc2626', errorLight: '#fee2e2', errorForeground: '#991b1b', info: '#2563eb', infoLight: '#dbeafe', infoForeground: '#1e40af' },
  interactive: { primary: '#172554', primaryHover: '#1e3a8a', primaryActive: '#0f172a', primaryForeground: '#ffffff', secondary: '#ffffff', secondaryHover: '#f8fafc', secondaryActive: '#f1f5f9', secondaryForeground: '#172554', outline: '#e2e8f0', outlineHover: '#cbd5e1', outlineForeground: '#334155' },
  border: { light: '#e2e8f0', medium: '#cbd5e1', heavy: '#94a3b8', focus: '#2563eb' },
  status: { submitted: { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8' }, underReview: { bg: '#fef3c7', text: '#b45309', dot: '#f59e0b' }, approved: { bg: '#dbeafe', text: '#1d4ed8', dot: '#3b82f6' }, assigned: { bg: '#e0e7ff', text: '#3730a3', dot: '#6366f1' }, inProgress: { bg: '#fff3e0', text: '#c2410c', dot: '#f97316' }, awaitingConfirmation: { bg: '#fce7f3', text: '#be185d', dot: '#ec4899' }, completed: { bg: '#dcfce7', text: '#166534', dot: '#22c55e' }, disputed: { bg: '#fef2f2', text: '#b91c1c', dot: '#ef4444' }, rejected: { bg: '#fef2f2', text: '#991b1b', dot: '#dc2626' }, cancelled: { bg: '#f1f5f9', text: '#475569', dot: '#64748b' } },
  priority: { low: { bg: '#dcfce7', text: '#166534', dot: '#22c55e' }, normal: { bg: '#fef3c7', text: '#b45309', dot: '#f59e0b' }, urgent: { bg: '#fee2e2', text: '#991b1b', dot: '#ef4444' } },
  shadow: { sm: '#0000000a', md: '#00000014', lg: '#0000001f', xl: '#0000002e' },
};
const darkColors: ThemeColors = {
  brand: { primary: '#e2e8f0', primaryLight: '#f1f5f9', primaryDark: '#f8fafc', primaryForeground: '#0f172a', secondary: '#60a5fa', secondaryLight: '#93c5fd', secondaryForeground: '#0f172a' },
  surface: { background: '#0f172a', backgroundSecondary: '#1e293b', backgroundTertiary: '#334155', card: '#1e293b', cardBorder: '#334155', elevated: '#1e293b', elevatedBorder: '#475569' },
  content: { primary: '#f8fafc', secondary: '#e2e8f0', tertiary: '#94a3b8', inverted: '#0f172a', disabled: '#64748b', placeholder: '#64748b' },
  semantic: { success: '#4ade80', successLight: '#14532d', successForeground: '#dcfce7', warning: '#fbbf24', warningLight: '#78350f', warningForeground: '#fef3c7', error: '#f87171', errorLight: '#7f1d1d', errorForeground: '#fee2e2', info: '#60a5fa', infoLight: '#1e3a5f', infoForeground: '#dbeafe' },
  interactive: { primary: '#e2e8f0', primaryHover: '#f1f5f9', primaryActive: '#f8fafc', primaryForeground: '#0f172a', secondary: '#1e293b', secondaryHover: '#334155', secondaryActive: '#475569', secondaryForeground: '#e2e8f0', outline: '#334155', outlineHover: '#475569', outlineForeground: '#e2e8f0' },
  border: { light: '#334155', medium: '#475569', heavy: '#64748b', focus: '#60a5fa' },
  status: { submitted: { bg: '#334155', text: '#94a3b8', dot: '#64748b' }, underReview: { bg: '#78350f', text: '#fbbf24', dot: '#f59e0b' }, approved: { bg: '#1e3a5f', text: '#93c5fd', dot: '#60a5fa' }, assigned: { bg: '#312e81', text: '#c7d2fe', dot: '#818cf8' }, inProgress: { bg: '#7c2d12', text: '#fdba74', dot: '#fb923c' }, awaitingConfirmation: { bg: '#831843', text: '#f9a8d4', dot: '#f472b6' }, completed: { bg: '#14532d', text: '#86efac', dot: '#4ade80' }, disputed: { bg: '#7f1d1d', text: '#fca5a5', dot: '#f87171' }, rejected: { bg: '#7f1d1d', text: '#fca5a5', dot: '#f87171' }, cancelled: { bg: '#334155', text: '#94a3b8', dot: '#64748b' } },
  priority: { low: { bg: '#14532d', text: '#86efac', dot: '#4ade80' }, normal: { bg: '#78350f', text: '#fbbf24', dot: '#f59e0b' }, urgent: { bg: '#7f1d1d', text: '#fca5a5', dot: '#f87171' } },
  shadow: { sm: '#0000001a', md: '#00000033', lg: '#0000004d', xl: '#00000066' },
};

const spacing: ThemeSpacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };
const radius: ThemeRadius = { sm: 6, md: 10, lg: 14, xl: 20, full: 9999 };
const typography: ThemeTypography = {
  fontSizes: { xs: 11, sm: 13, md: 15, lg: 17, xl: 20, xxl: 24, display: 32 },
  fontWeights: { regular: '400', medium: '500', semibold: '600', bold: '700', extrabold: '800' },
  lineHeights: { tight: 1.2, normal: 1.5, relaxed: 1.75 },
  letterSpacing: { tight: -0.5, normal: 0, wide: 0.5 },
};
const lightShadows = { sm: { shadowColor: lightColors.shadow.sm, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 2, elevation: 1 }, md: { shadowColor: lightColors.shadow.md, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 8, elevation: 4 }, lg: { shadowColor: lightColors.shadow.lg, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 1, shadowRadius: 16, elevation: 8 }, xl: { shadowColor: lightColors.shadow.xl, shadowOffset: { width: 0, height: 16 }, shadowOpacity: 1, shadowRadius: 24, elevation: 12 } };
const darkShadows = { sm: { shadowColor: darkColors.shadow.sm, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 1, shadowRadius: 2, elevation: 1 }, md: { shadowColor: darkColors.shadow.md, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 8, elevation: 4 }, lg: { shadowColor: darkColors.shadow.lg, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 1, shadowRadius: 16, elevation: 8 }, xl: { shadowColor: darkColors.shadow.xl, shadowOffset: { width: 0, height: 16 }, shadowOpacity: 1, shadowRadius: 24, elevation: 12 } };

const lightTheme: Theme = { colors: lightColors, spacing, radius, typography, shadows: lightShadows, transitions: { fast: 150, normal: 250, slow: 350 }, zIndices: { base: 0, dropdown: 1000, sticky: 1100, modal: 1300, toast: 1400, tooltip: 1500 } };
const darkTheme: Theme = { colors: darkColors, spacing, radius, typography, shadows: darkShadows, transitions: { fast: 150, normal: 250, slow: 350 }, zIndices: { base: 0, dropdown: 1000, sticky: 1100, modal: 1300, toast: 1400, tooltip: 1500 } };

interface ThemeContextType { theme: Theme; colorScheme: ColorScheme; resolvedColorScheme: 'light' | 'dark'; setColorScheme: (scheme: ColorScheme) => void; toggleTheme: () => void; }
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const COLOR_SCHEME_STORAGE_KEY = 'color-scheme';

function isColorScheme(value: string | null): value is ColorScheme {
  return value === 'light' || value === 'dark' || value === 'system';
}

async function readStoredColorScheme(): Promise<ColorScheme | null> {
  try {
    const stored =
      Platform.OS === 'web'
        ? typeof window === 'undefined'
          ? null
          : window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)
        : await AsyncStorage.getItem(COLOR_SCHEME_STORAGE_KEY);

    return isColorScheme(stored) ? stored : null;
  } catch {
    return null;
  }
}

function getInitialColorScheme(): ColorScheme {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return 'system';
  }

  try {
    const stored = window.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    return isColorScheme(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

async function storeColorScheme(scheme: ColorScheme): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, scheme);
      }
      return;
    }

    await AsyncStorage.setItem(COLOR_SCHEME_STORAGE_KEY, scheme);
  } catch {
    // Theme selection remains available when browser or device storage is unavailable.
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useRNColorScheme();
  const [colorScheme, setColorSchemeState] = useState<ColorScheme>(
    getInitialColorScheme,
  );
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let active = true;

    const hydrateColorScheme = async () => {
      const stored = await readStoredColorScheme();

      if (!active) return;
      if (stored) setColorSchemeState(stored);
    };

    void hydrateColorScheme();

    return () => {
      active = false;
    };
  }, []);
  const resolvedColorScheme = useMemo((): 'light' | 'dark' => { if (colorScheme === 'system') return systemColorScheme || 'light'; return colorScheme; }, [colorScheme, systemColorScheme]);
  const theme = useMemo(() => (resolvedColorScheme === 'dark' ? darkTheme : lightTheme), [resolvedColorScheme]);
  const setColorScheme = useCallback((scheme: ColorScheme) => {
    setColorSchemeState(scheme);
    void storeColorScheme(scheme);
  }, []);
  const toggleTheme = useCallback(() => {
    const nextScheme =
      colorScheme === 'light'
        ? 'dark'
        : colorScheme === 'dark'
          ? 'system'
          : 'light';

    setColorScheme(nextScheme);
  }, [colorScheme, setColorScheme]);
  return <ThemeContext.Provider value={{ theme, colorScheme, resolvedColorScheme, setColorScheme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() { const context = useContext(ThemeContext); if (!context) throw new Error('useTheme must be used within a ThemeProvider'); return context; }
export function useThemeColors() { return useTheme().theme.colors; }
export function useThemeSpacing() { return useTheme().theme.spacing; }
export function useThemeRadius() { return useTheme().theme.radius; }
export function useThemeTypography() { return useTheme().theme.typography; }
export function useThemeShadows() { return useTheme().theme.shadows; }
