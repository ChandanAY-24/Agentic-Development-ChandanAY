import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppearanceSettings, PaletteId } from '../types';

export const PALETTES: Record<
  PaletteId,
  { name: string; accent: string; accentStrong: string; accentSoft: string; accentInk: string; warm: string }
> = {
  lime: {
    name: 'Lime & Frost',
    accent: '#a3e635',
    accentStrong: '#84cc16',
    accentSoft: 'rgba(163, 230, 53, 0.24)',
    accentInk: '#14180c',
    warm: '#e9f2d4',
  },
  apricot: {
    name: 'Studio Classic',
    accent: '#f6c49f',
    accentStrong: '#ea9b6b',
    accentSoft: 'rgba(246, 196, 159, 0.32)',
    accentInk: '#1b1917',
    warm: '#f6c49f',
  },
  emerald: {
    name: 'Mint & Sage',
    accent: '#34d399',
    accentStrong: '#10b981',
    accentSoft: 'rgba(52, 211, 153, 0.24)',
    accentInk: '#062016',
    warm: '#d1fae5',
  },
  ocean: {
    name: 'Cobalt & Sky',
    accent: '#38bdf8',
    accentStrong: '#0ea5e9',
    accentSoft: 'rgba(56, 189, 248, 0.24)',
    accentInk: '#082032',
    warm: '#dbeafe',
  },
  violet: {
    name: 'Iris & Plum',
    accent: '#c084fc',
    accentStrong: '#a855f7',
    accentSoft: 'rgba(192, 132, 252, 0.24)',
    accentInk: '#1e0b36',
    warm: '#ede9fe',
  },
};

const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'light',
  palette: 'apricot',
  surface: 'glass',
  roundness: 'rounded',
  density: 'comfortable',
  textSize: 'md',
  headingFont: 'jakarta',
  calmerMotion: false,
};

const STORAGE_KEY = 'tandeo.appearance.v2';

interface AppearanceContextValue {
  appearance: AppearanceSettings;
  updateAppearance: (patch: Partial<AppearanceSettings>) => void;
  toggleTheme: () => void;
  resetAppearance: () => void;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export const AppearanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_APPEARANCE, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_APPEARANCE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      // ignore
    }

    const root = document.documentElement;
    root.setAttribute('data-theme', appearance.theme);
    root.setAttribute('data-surface', appearance.surface);
    root.setAttribute('data-roundness', appearance.roundness);
    root.setAttribute('data-motion', appearance.calmerMotion ? 'calm' : 'normal');

    if (appearance.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const pal = PALETTES[appearance.palette] ?? PALETTES.lime;
    const accent = appearance.customAccent || pal.accent;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-strong', appearance.customAccent || pal.accentStrong);
    root.style.setProperty('--accent-soft', pal.accentSoft);
    root.style.setProperty('--accent-ink', pal.accentInk);
    if (appearance.theme === 'light') {
      root.style.setProperty('--warm-card-bg', pal.warm);
    }

    const fontMap = {
      jakarta: "'Plus Jakarta Sans', 'Inter', sans-serif",
      space: "'Space Grotesk', 'Inter', sans-serif",
      inter: "'Inter', system-ui, sans-serif",
    };
    root.style.setProperty('--heading-font', fontMap[appearance.headingFont]);

    const sizeMap = { sm: '14px', md: '15px', lg: '16.5px' };
    root.style.fontSize = sizeMap[appearance.textSize];
  }, [appearance]);

  const updateAppearance = (patch: Partial<AppearanceSettings>) => {
    setAppearance((prev) => ({ ...prev, ...patch }));
  };

  const toggleTheme = () => {
    setAppearance((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const resetAppearance = () => {
    setAppearance(DEFAULT_APPEARANCE);
  };

  return (
    <AppearanceContext.Provider value={{ appearance, updateAppearance, toggleTheme, resetAppearance }}>
      {children}
    </AppearanceContext.Provider>
  );
};

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error('useAppearance must be used inside AppearanceProvider');
  return ctx;
}