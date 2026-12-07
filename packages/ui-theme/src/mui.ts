import { alpha, createTheme, type ThemeOptions } from '@mui/material/styles';
import { DEFAULT_SEED, type ThemeMode } from './constants.js';
import { createTokens, type AppTokens } from './tokens.js';
import { FONT_FAMILIES, TYPE_SCALE, typeStyleToCss } from './typography.js';

declare module '@mui/material/styles' {
  interface Theme {
    md: AppTokens;
  }
  interface ThemeOptions {
    md?: AppTokens;
  }
  interface Palette {
    tertiary: Palette['primary'];
  }
  interface PaletteOptions {
    tertiary?: PaletteOptions['primary'];
  }
}

const stateLayer = (color: string, opacity: number) =>
  `linear-gradient(${alpha(color, opacity)}, ${alpha(color, opacity)})`;

export function createAppTheme(mode: ThemeMode, seed: string = DEFAULT_SEED) {
  const tokens = createTokens(mode, seed);
  const c = tokens.color;
  const t = tokens.typescale;

  const options: ThemeOptions = {
    md: tokens,
    palette: {
      mode,
      primary: {
        main: c.primary,
        light: c.primaryContainer,
        dark: c.primary,
        contrastText: c.onPrimary,
      },
      secondary: {
        main: c.secondary,
        light: c.secondaryContainer,
        dark: c.secondary,
        contrastText: c.onSecondary,
      },
      tertiary: {
        main: c.tertiary,
        light: c.tertiaryContainer,
        dark: c.tertiary,
        contrastText: c.onTertiary,
      },
      error: {
        main: c.error,
        light: c.errorContainer,
        dark: c.error,
        contrastText: c.onError,
      },
      info: {
        main: c.secondary,
        contrastText: c.onSecondary,
      },
      success: {
        main: c.tertiary,
        contrastText: c.onTertiary,
      },
      background: {
        default: c.surface,
        paper: c.surfaceContainerLow,
      },
      text: {
        primary: c.onSurface,
        secondary: c.onSurfaceVariant,
        disabled: alpha(c.onSurface, tokens.state.disabledOpacity),
      },
      divider: c.outlineVariant,
      action: {
        active: c.onSurfaceVariant,
        hover: alpha(c.onSurface, tokens.state.hoverOpacity),
        selected: alpha(c.onSurface, tokens.state.focusOpacity),
        disabled: alpha(c.onSurface, tokens.state.disabledOpacity),
        disabledBackground: alpha(c.onSurface, tokens.state.disabledContainerOpacity),
        focus: alpha(c.onSurface, tokens.state.focusOpacity),
        hoverOpacity: tokens.state.hoverOpacity,
      },
    },
    shape: {
      borderRadius: tokens.shape.medium,
    },
    breakpoints: {
      values: {
        xs: 0,
        sm: 600,
        md: 840,
        lg: 1240,
        xl: 1600,
      },
    },
    typography: {
      fontFamily: FONT_FAMILIES.plain,
      fontSize: TYPE_SCALE.bodyMedium.size,
      htmlFontSize: 16,
      h1: typeStyleToCss(TYPE_SCALE.displaySmall),
      h2: typeStyleToCss(TYPE_SCALE.headlineLarge),
      h3: typeStyleToCss(TYPE_SCALE.headlineMedium),
      h4: typeStyleToCss(TYPE_SCALE.headlineSmall),
      h5: typeStyleToCss(TYPE_SCALE.titleLarge),
      h6: typeStyleToCss(TYPE_SCALE.titleMedium),
      subtitle1: typeStyleToCss(TYPE_SCALE.titleSmall),
      subtitle2: typeStyleToCss(TYPE_SCALE.labelLarge),
      body1: typeStyleToCss(TYPE_SCALE.bodyLarge),
      body2: typeStyleToCss(TYPE_SCALE.bodyMedium),
      button: typeStyleToCss(TYPE_SCALE.labelLarge),
      caption: typeStyleToCss(TYPE_SCALE.bodySmall),
      overline: typeStyleToCss(TYPE_SCALE.labelSmall),
    },
    transitions: {
      duration: {
        shortest: 50,
        shorter: 100,
        short: 150,
        standard: 250,
        complex: 350,
        enteringScreen: 250,
        leavingScreen: 200,
      },
      easing: {
        easeInOut: tokens.motion.easingStandard,
        easeOut: tokens.motion.easingStandardDecelerate,
        easeIn: tokens.motion.easingStandardAccelerate,
        sharp: tokens.motion.easingEmphasizedAccelerate,
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '@global': {
            html: {
              backgroundColor: c.surface,
              WebkitFontSmoothing: 'antialiased',
              MozOsxFontSmoothing: 'grayscale',
              textRendering: 'optimizeLegibility',
            },
            body: {
              backgroundColor: c.surface,
              color: c.onSurface,
              margin: 0,
              minHeight: '100dvh',
            },
            '#root': {
              minHeight: '100dvh',
            },
            '::selection': {
              backgroundColor: c.primaryContainer,
              color: c.onPrimaryContainer,
            },
            '*:focus-visible': {
              outline: `var(--md-sys-state-focus-indicator-thickness) solid ${c.primary}`,
              outlineOffset: 'var(--md-sys-state-focus-indicator-offset)',
            },
            '@media (prefers-reduced-motion: reduce)': {
              '*, *::before, *::after': {
                animationDuration: '0.01ms !important',
                animationIterationCount: '1 !important',
                transitionDuration: '0.01ms !important',
                scrollBehavior: 'auto !important',
              },
            },
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true, disableRipple: true },
        styleOverrides: {
          root: {
            borderRadius: tokens.shape.full,
            minHeight: 40,
            paddingInline: 24,
            fontWeight: TYPE_SCALE.labelLarge.weight,
            letterSpacing: `${TYPE_SCALE.labelLarge.letterSpacing}px`,
            textTransform: 'none',
            boxShadow: 'none',
            transition: `background-color ${tokens.motion.durationShort4} ${tokens.motion.easingStandard}, box-shadow ${tokens.motion.durationShort4} ${tokens.motion.easingStandard}`,
          },
          sizeSmall: { minHeight: 32, paddingInline: 16 },
          sizeLarge: { minHeight: 48, paddingInline: 32 },
          containedPrimary: {
            backgroundColor: c.primary,
            color: c.onPrimary,
            '&:hover': {
              backgroundColor: c.primary,
              backgroundImage: stateLayer(c.onPrimary, tokens.state.hoverOpacity),
              boxShadow: 'none',
            },
            '&:active': { backgroundImage: stateLayer(c.onPrimary, tokens.state.pressedOpacity) },
            '&.Mui-disabled': {
              backgroundColor: alpha(c.onSurface, tokens.state.disabledContainerOpacity),
              color: alpha(c.onSurface, tokens.state.disabledOpacity),
            },
          },
          outlined: {
            borderColor: c.outline,
            color: c.primary,
            '&:hover': {
              borderColor: c.primary,
              backgroundColor: alpha(c.primary, tokens.state.hoverOpacity),
            },
          },
          text: {
            color: c.primary,
            paddingInline: 12,
            '&:hover': { backgroundColor: alpha(c.primary, tokens.state.hoverOpacity) },
          },
        },
      },
      MuiIconButton: {
        defaultProps: { disableRipple: true },
        styleOverrides: {
          root: {
            color: c.onSurfaceVariant,
            borderRadius: tokens.shape.full,
            transition: `background-color ${tokens.motion.durationShort2} ${tokens.motion.easingStandard}`,
            '&:hover': { backgroundColor: alpha(c.onSurface, tokens.state.hoverOpacity) },
            '&:active': { backgroundColor: alpha(c.onSurface, tokens.state.pressedOpacity) },
            '&.Mui-disabled': { color: alpha(c.onSurface, tokens.state.disabledOpacity) },
          },
        },
      },
      MuiFab: {
        defaultProps: { disableRipple: true },
        styleOverrides: {
          root: {
            backgroundColor: c.primaryContainer,
            color: c.onPrimaryContainer,
            borderRadius: tokens.shape.large,
            minHeight: 56,
            boxShadow: tokens.elevation.level1,
            textTransform: 'none',
            fontWeight: TYPE_SCALE.labelLarge.weight,
            '&:hover': {
              backgroundColor: c.primaryContainer,
              backgroundImage: stateLayer(c.onPrimaryContainer, tokens.state.hoverOpacity),
              boxShadow: tokens.elevation.level2,
            },
            '&:active': { boxShadow: tokens.elevation.level1 },
          },
        },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            backgroundColor: c.surfaceContainerLow,
            borderRadius: tokens.shape.medium,
            border: `1px solid transparent`,
            backgroundImage: 'none',
            transition: `background-color ${tokens.motion.durationShort4} ${tokens.motion.easingStandard}, box-shadow ${tokens.motion.durationShort4} ${tokens.motion.easingStandard}`,
            '&:hover': {
              backgroundColor: c.surfaceContainer,
              boxShadow: tokens.elevation.level1,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          rounded: { borderRadius: tokens.shape.medium },
        },
      },
      MuiAppBar: {
        defaultProps: { elevation: 0, color: 'transparent' },
        styleOverrides: {
          root: {
            backgroundColor: c.surface,
            color: c.onSurface,
            backgroundImage: 'none',
            boxShadow: 'none',
          },
        },
      },
      MuiToolbar: {
        styleOverrides: {
          root: { minHeight: 64, paddingInline: 8 },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: c.surface,
            borderRight: 'none',
            backgroundImage: 'none',
          },
        },
      },
      MuiListItemButton: {
        defaultProps: { disableRipple: true },
        styleOverrides: {
          root: {
            borderRadius: tokens.shape.full,
            minHeight: 56,
            marginInline: 12,
            paddingInline: 16,
            color: c.onSurfaceVariant,
            '&:hover': { backgroundColor: alpha(c.onSurface, tokens.state.hoverOpacity) },
            '&.Mui-selected': {
              backgroundColor: c.secondaryContainer,
              color: c.onSecondaryContainer,
              '&:hover': {
                backgroundColor: c.secondaryContainer,
                backgroundImage: stateLayer(c.onSecondaryContainer, tokens.state.hoverOpacity),
              },
              '& .MuiListItemIcon-root': { color: c.onSecondaryContainer },
            },
          },
        },
      },
      MuiListItemIcon: {
        styleOverrides: { root: { color: c.onSurfaceVariant, minWidth: 40 } },
      },
      MuiListItemText: {
        styleOverrides: {
          primary: { fontSize: TYPE_SCALE.labelLarge.size, fontWeight: 500 },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundColor: c.surfaceContainerHigh,
            borderRadius: tokens.shape.extraLarge,
            backgroundImage: 'none',
            boxShadow: tokens.elevation.level3,
          },
        },
      },
      MuiBackdrop: {
        styleOverrides: {
          root: { backgroundColor: alpha(c.scrim, 0.32) },
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            ...typeStyleToCss(TYPE_SCALE.headlineSmall),
            padding: '24px 24px 16px',
          },
        },
      },
      MuiDialogContent: {
        styleOverrides: { root: { padding: '0 24px' } },
      },
      MuiDialogActions: {
        styleOverrides: { root: { padding: '16px 24px 24px', gap: 8 } },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            backgroundColor: c.surfaceContainer,
            borderRadius: tokens.shape.extraSmall,
            border: `1px solid ${c.outlineVariant}`,
            boxShadow: tokens.elevation.level2,
            paddingBlock: 8,
          },
        },
      },
      MuiMenuItem: {
        defaultProps: { disableRipple: true },
        styleOverrides: {
          root: {
            minHeight: 48,
            marginInline: 8,
            borderRadius: tokens.shape.extraSmall,
            fontSize: TYPE_SCALE.bodyLarge.size,
            '&:hover': { backgroundColor: alpha(c.onSurface, tokens.state.hoverOpacity) },
            '&.Mui-selected': {
              backgroundColor: c.secondaryContainer,
              color: c.onSecondaryContainer,
            },
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: c.inverseSurface,
            color: c.inverseOnSurface,
            borderRadius: tokens.shape.extraSmall,
            padding: '6px 8px',
            fontSize: TYPE_SCALE.bodySmall.size,
            lineHeight: `${TYPE_SCALE.bodySmall.lineHeight}px`,
          },
          arrow: { color: c.inverseSurface },
        },
      },
      MuiChip: {
        defaultProps: { clickable: false },
        styleOverrides: {
          root: {
            borderRadius: tokens.shape.small,
            backgroundColor: c.surfaceContainerHigh,
            color: c.onSurfaceVariant,
            fontWeight: 500,
          },
        },
      },
      MuiAvatar: {
        styleOverrides: {
          root: {
            fontSize: TYPE_SCALE.labelLarge.size,
            fontWeight: 600,
            letterSpacing: '0.1px',
          },
        },
      },
      MuiSnackbarContent: {
        styleOverrides: {
          root: {
            backgroundColor: c.inverseSurface,
            color: c.inverseOnSurface,
            borderRadius: tokens.shape.extraSmall,
            boxShadow: tokens.elevation.level3,
            fontSize: TYPE_SCALE.bodyMedium.size,
            minWidth: 280,
          },
          action: { color: c.inversePrimary },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: tokens.shape.small },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: tokens.shape.extraSmall,
            backgroundColor: 'transparent',
            '& .MuiOutlinedInput-notchedOutline': { borderColor: c.outline },
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: c.onSurface },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: c.primary,
              borderWidth: 2,
            },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: { root: { color: c.onSurfaceVariant } },
      },
      MuiFormHelperText: {
        styleOverrides: { root: { color: c.onSurfaceVariant } },
      },
      MuiDivider: {
        styleOverrides: { root: { borderColor: c.outlineVariant } },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            height: 4,
            borderRadius: tokens.shape.full,
            backgroundColor: c.surfaceContainerHighest,
          },
          bar: { borderRadius: tokens.shape.full },
        },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: { backgroundColor: c.surfaceContainerHigh, borderRadius: tokens.shape.small },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            borderColor: c.outline,
            color: c.onSurfaceVariant,
            textTransform: 'none',
            '&.Mui-selected': {
              backgroundColor: c.secondaryContainer,
              color: c.onSecondaryContainer,
            },
          },
        },
      },
    },
  };

  return createTheme(options);
}

export type AppTheme = ReturnType<typeof createAppTheme>;
