import React, { createContext, useContext, useMemo } from 'react';
import type { ThemeId } from '../types';

export interface ThemeTokens {
  id: ThemeId;
  name: string;
  bgBase: string;
  bgDeep: string;
  bgElevated: string;
  accentPrimary: string;
  accentSecondary: string;
  accentDanger: string;
  textPrimary: string;
  textMuted: string;
  paper: string;
  paperInk: string;
  gridColor: string;
  glowPrimary: string;
  glowSecondary: string;
  vignetteColor: string;
  fontDisplay: string;
  fontSerif: string;
  fontMono: string;
  fontSans: string;
  lutFilter: string;
}

export const THEMES: Record<ThemeId, ThemeTokens> = {
  crimson_empire: {
    id: 'crimson_empire',
    name: 'Crimson Empire',
    bgBase: '#090a0e',
    bgDeep: '#040507',
    bgElevated: '#13151d',
    accentPrimary: '#e11d48',
    accentSecondary: '#f59e0b',
    accentDanger: '#ff2e4c',
    textPrimary: '#f8f5ef',
    textMuted: '#a3a8b8',
    paper: '#f3ede0',
    paperInk: '#141210',
    gridColor: 'rgba(248, 245, 239, 0.06)',
    glowPrimary: 'rgba(225, 29, 72, 0.34)',
    glowSecondary: 'rgba(245, 158, 11, 0.24)',
    vignetteColor: 'rgba(3, 4, 7, 0.86)',
    fontDisplay: '"Impact", "Oswald", "Arial Narrow", "Helvetica Neue", sans-serif',
    fontSerif: '"Georgia", "Playfair Display", "Times New Roman", serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", "Consolas", monospace',
    fontSans: '"Inter", "Helvetica Neue", "Arial", sans-serif',
    lutFilter: 'contrast(1.06) saturate(1.04)',
  },
  wework_gold: {
    id: 'wework_gold',
    name: 'WeWork Gold & Ashes',
    bgBase: '#0c0907',
    bgDeep: '#050403',
    bgElevated: '#1a1410',
    accentPrimary: '#eab308',
    accentSecondary: '#e11d48',
    accentDanger: '#ef4444',
    textPrimary: '#faf6ee',
    textMuted: '#b8aa99',
    paper: '#f5eee1',
    paperInk: '#17120e',
    gridColor: 'rgba(234, 179, 8, 0.07)',
    glowPrimary: 'rgba(234, 179, 8, 0.32)',
    glowSecondary: 'rgba(225, 29, 72, 0.22)',
    vignetteColor: 'rgba(5, 3, 2, 0.88)',
    fontDisplay: '"Impact", "Oswald", "Arial Narrow", sans-serif',
    fontSerif: '"Georgia", "Merriweather", serif',
    fontMono: '"JetBrains Mono", "Consolas", monospace',
    fontSans: '"Inter", "Helvetica Neue", sans-serif',
    lutFilter: 'contrast(1.08) sepia(0.08) saturate(1.08)',
  },
  openai_obsidian: {
    id: 'openai_obsidian',
    name: 'Silicon Obsidian',
    bgBase: '#060a12',
    bgDeep: '#020408',
    bgElevated: '#0f1726',
    accentPrimary: '#22d3ee',
    accentSecondary: '#10b981',
    accentDanger: '#f43f5e',
    textPrimary: '#f1f5f9',
    textMuted: '#94a3b8',
    paper: '#e9eef4',
    paperInk: '#0c1220',
    gridColor: 'rgba(34, 211, 238, 0.08)',
    glowPrimary: 'rgba(34, 211, 238, 0.32)',
    glowSecondary: 'rgba(16, 185, 129, 0.24)',
    vignetteColor: 'rgba(2, 4, 8, 0.86)',
    fontDisplay: '"Impact", "Oswald", "Helvetica Neue", sans-serif',
    fontSerif: '"Georgia", "Times New Roman", serif',
    fontMono: '"JetBrains Mono", "Consolas", monospace',
    fontSans: '"Inter", "Helvetica Neue", sans-serif',
    lutFilter: 'contrast(1.07) saturate(1.06)',
  },
  youtube_broadcast: {
    id: 'youtube_broadcast',
    name: 'Broadcast Red',
    bgBase: '#0a0a0d',
    bgDeep: '#030305',
    bgElevated: '#16161c',
    accentPrimary: '#ff2a2a',
    accentSecondary: '#fbbf24',
    accentDanger: '#ff1f1f',
    textPrimary: '#ffffff',
    textMuted: '#a1a1aa',
    paper: '#f4f4f5',
    paperInk: '#111114',
    gridColor: 'rgba(255, 255, 255, 0.06)',
    glowPrimary: 'rgba(255, 42, 42, 0.36)',
    glowSecondary: 'rgba(251, 191, 36, 0.22)',
    vignetteColor: 'rgba(3, 3, 5, 0.86)',
    fontDisplay: '"Impact", "Oswald", "Arial Narrow", sans-serif',
    fontSerif: '"Georgia", serif',
    fontMono: '"JetBrains Mono", "Consolas", monospace',
    fontSans: '"Inter", "Helvetica Neue", sans-serif',
    lutFilter: 'contrast(1.08) saturate(1.05)',
  },
  dossier_sepia: {
    id: 'dossier_sepia',
    name: 'Archival Dossier',
    bgBase: '#100c08',
    bgDeep: '#070503',
    bgElevated: '#1e1711',
    accentPrimary: '#d4a373',
    accentSecondary: '#c1121f',
    accentDanger: '#d62828',
    textPrimary: '#f2e8d8',
    textMuted: '#b5a38e',
    paper: '#ebe0cb',
    paperInk: '#1c150f',
    gridColor: 'rgba(212, 163, 115, 0.08)',
    glowPrimary: 'rgba(212, 163, 115, 0.3)',
    glowSecondary: 'rgba(193, 18, 31, 0.25)',
    vignetteColor: 'rgba(6, 4, 2, 0.9)',
    fontDisplay: '"Impact", "Oswald", sans-serif',
    fontSerif: '"Georgia", "Times New Roman", serif',
    fontMono: '"JetBrains Mono", "Courier New", monospace',
    fontSans: '"Inter", "Helvetica Neue", sans-serif',
    lutFilter: 'contrast(1.08) sepia(0.16) saturate(0.95)',
  },
};

const ThemeContext = createContext<ThemeTokens>(THEMES.crimson_empire);

export const useTheme = (): ThemeTokens => useContext(ThemeContext);

export interface ThemeProviderProps {
  themeId: ThemeId;
  accentOverride?: string;
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  themeId,
  accentOverride,
  children,
}) => {
  const tokens = useMemo<ThemeTokens>(() => {
    const base = THEMES[themeId] ?? THEMES.crimson_empire;
    if (!accentOverride) {
      return base;
    }
    return {
      ...base,
      accentPrimary: accentOverride,
      glowPrimary: `${accentOverride}55`,
    };
  }, [themeId, accentOverride]);

  const cssVars: React.CSSProperties = {
    backgroundColor: tokens.bgDeep,
    color: tokens.textPrimary,
    fontFamily: tokens.fontSans,
    filter: tokens.lutFilter,
    width: '100%',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
  };

  return (
    <ThemeContext.Provider value={tokens}>
      <div style={cssVars}>{children}</div>
    </ThemeContext.Provider>
  );
};
