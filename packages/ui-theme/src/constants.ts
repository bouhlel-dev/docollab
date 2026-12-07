/**
 * Single seed color for the whole product. Every color in the app is derived
 * from this value by the Material color utilities (HCT) pipeline.
 */
export const DEFAULT_SEED = '#0B57D0';

/** Curated seeds offered in appearance settings. */
export const SEED_PRESETS = [
  { name: 'Google blue', value: '#0B57D0' },
  { name: 'Iris', value: '#6750A4' },
  { name: 'Jade', value: '#00696D' },
  { name: 'Moss', value: '#386A20' },
  { name: 'Clay', value: '#8B5000' },
  { name: 'Rose', value: '#984061' },
] as const;

/** System preference is resolved at runtime; this is the persisted override. */
export type ThemeMode = 'light' | 'dark';

export const FONT_STACK_PLAIN =
  "'Roboto Flex Variable', 'Noto Sans JP Variable', 'Hiragino Sans', 'Yu Gothic UI', 'Segoe UI', system-ui, sans-serif";
export const FONT_STACK_BRAND =
  "'Roboto Flex Variable', 'Noto Sans JP Variable', 'Hiragino Sans', 'Yu Gothic UI', 'Segoe UI', system-ui, sans-serif";
export const FONT_STACK_MONO =
  "'Roboto Mono Variable', 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
