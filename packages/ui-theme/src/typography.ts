import { FONT_STACK_BRAND, FONT_STACK_MONO, FONT_STACK_PLAIN } from './constants.js';

export interface TypeStyle {
  font: 'plain' | 'brand' | 'mono';
  size: number;
  lineHeight: number;
  weight: number;
  letterSpacing: number;
}

/** Material Design 3 type scale (2024 baseline). */
export const TYPE_SCALE = {
  displayLarge: { font: 'brand', size: 57, lineHeight: 64, weight: 400, letterSpacing: -0.25 },
  displayMedium: { font: 'brand', size: 45, lineHeight: 52, weight: 400, letterSpacing: 0 },
  displaySmall: { font: 'brand', size: 36, lineHeight: 44, weight: 400, letterSpacing: 0 },
  headlineLarge: { font: 'brand', size: 32, lineHeight: 40, weight: 400, letterSpacing: 0 },
  headlineMedium: { font: 'brand', size: 28, lineHeight: 36, weight: 400, letterSpacing: 0 },
  headlineSmall: { font: 'brand', size: 24, lineHeight: 32, weight: 400, letterSpacing: 0 },
  titleLarge: { font: 'brand', size: 22, lineHeight: 28, weight: 400, letterSpacing: 0 },
  titleMedium: { font: 'plain', size: 16, lineHeight: 24, weight: 500, letterSpacing: 0.15 },
  titleSmall: { font: 'plain', size: 14, lineHeight: 20, weight: 500, letterSpacing: 0.1 },
  bodyLarge: { font: 'plain', size: 16, lineHeight: 24, weight: 400, letterSpacing: 0.5 },
  bodyMedium: { font: 'plain', size: 14, lineHeight: 20, weight: 400, letterSpacing: 0.25 },
  bodySmall: { font: 'plain', size: 12, lineHeight: 16, weight: 400, letterSpacing: 0.4 },
  labelLarge: { font: 'plain', size: 14, lineHeight: 20, weight: 500, letterSpacing: 0.1 },
  labelMedium: { font: 'plain', size: 12, lineHeight: 16, weight: 500, letterSpacing: 0.5 },
  labelSmall: { font: 'plain', size: 11, lineHeight: 16, weight: 500, letterSpacing: 0.5 },
} as const satisfies Record<string, TypeStyle>;

export type TypeScaleName = keyof typeof TYPE_SCALE;
export type TypeScale = typeof TYPE_SCALE;

export const FONT_FAMILIES = {
  plain: FONT_STACK_PLAIN,
  brand: FONT_STACK_BRAND,
  mono: FONT_STACK_MONO,
} as const;

export function typeStyleToCss(style: TypeStyle): {
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing: string;
} {
  return {
    fontFamily: FONT_FAMILIES[style.font],
    fontSize: `${style.size}px`,
    lineHeight: `${style.lineHeight}px`,
    fontWeight: style.weight,
    letterSpacing: `${style.letterSpacing}px`,
  };
}
