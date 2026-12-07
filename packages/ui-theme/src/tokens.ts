import { DEFAULT_SEED, type ThemeMode } from './constants.js';
import { COLOR_ROLES, createColorRoles, type ColorRoles } from './colors.js';
import { FONT_FAMILIES, TYPE_SCALE, type TypeScale } from './typography.js';

export interface AppTokens {
  seed: string;
  mode: ThemeMode;
  color: ColorRoles;
  typescale: TypeScale;
  shape: typeof SHAPE;
  motion: typeof MOTION;
  elevation: typeof ELEVATION;
  state: typeof STATE;
}

export const SHAPE = {
  none: 0,
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  extraLarge: 28,
  full: 9999,
} as const;

export const MOTION = {
  easingLinear: 'cubic-bezier(0, 0, 1, 1)',
  easingStandard: 'cubic-bezier(0.2, 0, 0, 1)',
  easingStandardDecelerate: 'cubic-bezier(0, 0, 0, 1)',
  easingStandardAccelerate: 'cubic-bezier(0.3, 0, 1, 1)',
  easingEmphasized: 'cubic-bezier(0.2, 0, 0, 1)',
  easingEmphasizedDecelerate: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
  easingEmphasizedAccelerate: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
  durationShort1: '50ms',
  durationShort2: '100ms',
  durationShort3: '150ms',
  durationShort4: '200ms',
  durationMedium1: '250ms',
  durationMedium2: '300ms',
  durationMedium3: '350ms',
  durationMedium4: '400ms',
  durationLong1: '450ms',
  durationLong2: '500ms',
} as const;

export const ELEVATION = {
  level0: 'none',
  level1: '0 1px 2px rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)',
  level2: '0 1px 2px rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)',
  level3: '0 4px 8px 3px rgba(0, 0, 0, 0.15), 0 1px 3px rgba(0, 0, 0, 0.3)',
  level4: '0 6px 10px 4px rgba(0, 0, 0, 0.15), 0 2px 3px rgba(0, 0, 0, 0.3)',
  level5: '0 8px 12px 6px rgba(0, 0, 0, 0.15), 0 4px 4px rgba(0, 0, 0, 0.3)',
} as const;

export const STATE = {
  hoverOpacity: 0.08,
  focusOpacity: 0.1,
  pressedOpacity: 0.1,
  draggedOpacity: 0.16,
  disabledOpacity: 0.38,
  disabledContainerOpacity: 0.12,
} as const;

export function createTokens(mode: ThemeMode, seed: string = DEFAULT_SEED): AppTokens {
  return {
    seed,
    mode,
    color: createColorRoles(seed, mode),
    typescale: TYPE_SCALE,
    shape: SHAPE,
    motion: MOTION,
    elevation: ELEVATION,
    state: STATE,
  };
}

function kebab(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([a-zA-Z])([0-9])/g, '$1-$2')
    .toLowerCase();
}

function declarations(tokens: AppTokens): string {
  const lines: string[] = [`  color-scheme: ${tokens.mode};`];

  for (const role of COLOR_ROLES) {
    lines.push(`  --md-sys-color-${kebab(role)}: ${tokens.color[role]};`);
  }

  for (const [name, style] of Object.entries(tokens.typescale)) {
    const key = kebab(name);
    lines.push(`  --md-sys-typescale-${key}-font: ${FONT_FAMILIES[style.font]};`);
    lines.push(`  --md-sys-typescale-${key}-size: ${style.size}px;`);
    lines.push(`  --md-sys-typescale-${key}-line-height: ${style.lineHeight}px;`);
    lines.push(`  --md-sys-typescale-${key}-weight: ${style.weight};`);
    lines.push(`  --md-sys-typescale-${key}-letter-spacing: ${style.letterSpacing}px;`);
  }

  for (const [name, value] of Object.entries(tokens.shape)) {
    lines.push(`  --md-sys-shape-corner-${kebab(name)}: ${value}px;`);
  }

  lines.push(`  --md-sys-shape-corner-full: ${tokens.shape.full}px;`);
  lines.push(`  --md-sys-elevation-level0: ${tokens.elevation.level0};`);
  for (const level of [1, 2, 3, 4, 5] as const) {
    lines.push(`  --md-sys-elevation-level${level}: ${tokens.elevation[`level${level}`]};`);
  }

  for (const [name, value] of Object.entries(tokens.motion)) {
    lines.push(`  --md-sys-motion-${kebab(name)}: ${value};`);
  }

  for (const [name, value] of Object.entries(tokens.state)) {
    lines.push(`  --md-sys-state-${kebab(name)}: ${value};`);
  }

  lines.push('  --md-sys-state-focus-indicator-thickness: 2px;');
  lines.push('  --md-sys-state-focus-indicator-offset: 2px;');

  return lines.join('\n');
}

export function tokensToCss(tokens: AppTokens, selector = ':root'): string {
  return `${selector} {\n${declarations(tokens)}\n}`;
}

/** Static stylesheet with light, dark and system-preference fallbacks. */
export function buildThemeCss(seed: string = DEFAULT_SEED): string {
  const light = createTokens('light', seed);
  const dark = createTokens('dark', seed);
  return [
    '/* Generated from the seed color by @docollab/ui-theme. Do not edit. */',
    tokensToCss(light, ':root, [data-theme="light"]'),
    tokensToCss(dark, '[data-theme="dark"]'),
    `@media (prefers-color-scheme: dark) {\n${tokensToCss(dark, ':root:not([data-theme="light"])')}\n}`,
    '',
  ].join('\n\n');
}
