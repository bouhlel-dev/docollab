import {
  Hct,
  MaterialDynamicColors,
  SchemeTonalSpot,
  argbFromHex,
  hexFromArgb,
  type DynamicColor,
  type DynamicScheme,
} from '@material/material-color-utilities';
import type { ThemeMode } from './constants.js';

/**
 * Every M3 color role used by the app. Values are always produced by the
 * Material color utilities from the configured seed — components never carry
 * literal colors.
 */
export const COLOR_ROLES = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'onPrimaryContainer',
  'secondary',
  'onSecondary',
  'secondaryContainer',
  'onSecondaryContainer',
  'tertiary',
  'onTertiary',
  'tertiaryContainer',
  'onTertiaryContainer',
  'error',
  'onError',
  'errorContainer',
  'onErrorContainer',
  'surface',
  'onSurface',
  'surfaceDim',
  'surfaceBright',
  'surfaceContainerLowest',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'surfaceContainerHighest',
  'surfaceVariant',
  'onSurfaceVariant',
  'outline',
  'outlineVariant',
  'inverseSurface',
  'inverseOnSurface',
  'inversePrimary',
  'shadow',
  'scrim',
  'surfaceTint',
  'background',
  'onBackground',
] as const;

export type ColorRole = (typeof COLOR_ROLES)[number];
export type ColorRoles = Record<ColorRole, string>;

export function createScheme(seed: string, mode: ThemeMode): DynamicScheme {
  return new SchemeTonalSpot(Hct.fromInt(argbFromHex(seed)), mode === 'dark', 0);
}

export function createColorRoles(seed: string, mode: ThemeMode): ColorRoles {
  const scheme = createScheme(seed, mode);
  const pick = (color: DynamicColor): string => hexFromArgb(color.getArgb(scheme));

  return {
    primary: pick(MaterialDynamicColors.primary),
    onPrimary: pick(MaterialDynamicColors.onPrimary),
    primaryContainer: pick(MaterialDynamicColors.primaryContainer),
    onPrimaryContainer: pick(MaterialDynamicColors.onPrimaryContainer),
    secondary: pick(MaterialDynamicColors.secondary),
    onSecondary: pick(MaterialDynamicColors.onSecondary),
    secondaryContainer: pick(MaterialDynamicColors.secondaryContainer),
    onSecondaryContainer: pick(MaterialDynamicColors.onSecondaryContainer),
    tertiary: pick(MaterialDynamicColors.tertiary),
    onTertiary: pick(MaterialDynamicColors.onTertiary),
    tertiaryContainer: pick(MaterialDynamicColors.tertiaryContainer),
    onTertiaryContainer: pick(MaterialDynamicColors.onTertiaryContainer),
    error: pick(MaterialDynamicColors.error),
    onError: pick(MaterialDynamicColors.onError),
    errorContainer: pick(MaterialDynamicColors.errorContainer),
    onErrorContainer: pick(MaterialDynamicColors.onErrorContainer),
    surface: pick(MaterialDynamicColors.surface),
    onSurface: pick(MaterialDynamicColors.onSurface),
    surfaceDim: pick(MaterialDynamicColors.surfaceDim),
    surfaceBright: pick(MaterialDynamicColors.surfaceBright),
    surfaceContainerLowest: pick(MaterialDynamicColors.surfaceContainerLowest),
    surfaceContainerLow: pick(MaterialDynamicColors.surfaceContainerLow),
    surfaceContainer: pick(MaterialDynamicColors.surfaceContainer),
    surfaceContainerHigh: pick(MaterialDynamicColors.surfaceContainerHigh),
    surfaceContainerHighest: pick(MaterialDynamicColors.surfaceContainerHighest),
    surfaceVariant: pick(MaterialDynamicColors.surfaceVariant),
    onSurfaceVariant: pick(MaterialDynamicColors.onSurfaceVariant),
    outline: pick(MaterialDynamicColors.outline),
    outlineVariant: pick(MaterialDynamicColors.outlineVariant),
    inverseSurface: pick(MaterialDynamicColors.inverseSurface),
    inverseOnSurface: pick(MaterialDynamicColors.inverseOnSurface),
    inversePrimary: pick(MaterialDynamicColors.inversePrimary),
    shadow: pick(MaterialDynamicColors.shadow),
    scrim: pick(MaterialDynamicColors.scrim),
    surfaceTint: pick(MaterialDynamicColors.surfaceTint),
    background: pick(MaterialDynamicColors.background),
    onBackground: pick(MaterialDynamicColors.onBackground),
  };
}

export interface UserColorRoles {
  seed: string;
  /** Tonal container for avatar / presence chip backgrounds. */
  container: string;
  onContainer: string;
  /** Cursor caret and label background. */
  cursor: string;
  onCursor: string;
}

/** Stable, well-spread seed derived from a user identifier. */
export function seedFromUserId(userId: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < userId.length; i += 1) {
    hash ^= userId.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hue = Math.abs(hash) % 360;
  return hexFromArgb(Hct.from(hue, 56, 48).toInt());
}

/**
 * Per-user M3 tonal palette. Container/onContainer pairs come straight from
 * the M3 scheme, so they stay WCAG AA readable in both themes.
 */
export function createUserColorRoles(userId: string, mode: ThemeMode): UserColorRoles {
  const seed = seedFromUserId(userId);
  const scheme = createScheme(seed, mode);
  const pick = (color: DynamicColor): string => hexFromArgb(color.getArgb(scheme));

  return {
    seed,
    container: pick(MaterialDynamicColors.primaryContainer),
    onContainer: pick(MaterialDynamicColors.onPrimaryContainer),
    cursor: pick(MaterialDynamicColors.primary),
    onCursor: pick(MaterialDynamicColors.onPrimary),
  };
}

