import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { CssBaseline, GlobalStyles, ThemeProvider } from '@mui/material';
import {
  DEFAULT_SEED,
  createAppTheme,
  tokensToCss,
  type ThemeMode,
} from '@docollab/ui-theme';

export type ThemePreference = 'system' | 'light' | 'dark';

interface ColorModeContextValue {
  preference: ThemePreference;
  mode: ThemeMode;
  seed: string;
  setPreference: (preference: ThemePreference) => void;
  setSeed: (seed: string) => void;
  toggle: () => void;
}

const STORAGE_KEY = 'docollab.theme';
const SEED_KEY = 'docollab.seed';
const SEED = (import.meta.env.VITE_SEED_COLOR as string | undefined)?.trim() || DEFAULT_SEED;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

const ColorModeContext = createContext<ColorModeContextValue | null>(null);

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    /* storage can be unavailable in hardened browsers */
  }
  return 'system';
}

function systemMode(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveMode(preference: ThemePreference): ThemeMode {
  if (preference === 'system') return systemMode();
  return preference;
}

function readSeed(): string {
  try {
    const stored = localStorage.getItem(SEED_KEY);
    if (stored && HEX_COLOR.test(stored)) return stored;
  } catch {
    /* noop */
  }
  return SEED;
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readPreference);
  const [mode, setMode] = useState<ThemeMode>(() => resolveMode(readPreference()));
  const [seed, setSeedState] = useState<string>(readSeed);

  useEffect(() => {
    if (preference !== 'system') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setMode(query.matches ? 'dark' : 'light');
    onChange();
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [preference]);

  useEffect(() => {
    setMode(resolveMode(preference));
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      /* noop */
    }
  }, [preference]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  const theme = useMemo(() => createAppTheme(mode, seed), [mode, seed]);

  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = theme.md.color.surface;
  }, [theme]);

  const setPreference = useCallback((next: ThemePreference) => setPreferenceState(next), []);
  const setSeed = useCallback((next: string) => {
    if (!HEX_COLOR.test(next)) return;
    setSeedState(next);
    try {
      localStorage.setItem(SEED_KEY, next);
    } catch {
      /* noop */
    }
  }, []);
  const toggle = useCallback(() => {
    setPreferenceState((current) => {
      const resolved = resolveMode(current);
      return resolved === 'dark' ? 'light' : 'dark';
    });
  }, []);

  const value = useMemo(
    () => ({ preference, mode, seed, setPreference, setSeed, toggle }),
    [preference, mode, seed, setPreference, setSeed, toggle],
  );

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        <GlobalStyles styles={tokensToCss(theme.md, ':root, :root[data-theme]')} />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}

export function useColorMode(): ColorModeContextValue {
  const context = useContext(ColorModeContext);
  if (!context) throw new Error('useColorMode must be used inside AppThemeProvider');
  return context;
}
