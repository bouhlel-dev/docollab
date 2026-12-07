import { useEffect, useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { SEED_PRESETS } from '@docollab/ui-theme';
import { useColorMode, type ThemePreference } from '../../app/theme';
import { Icon } from '../../components/Icon';
import { useSnackbar } from '../../components/SnackbarProvider';
import { useI18n } from '../../i18n/I18nProvider';
import { LOCALES, LOCALE_META, type Locale } from '../../i18n/locales';
import { useAuth } from '../auth/AuthProvider';
import { useIdentity } from '../identity/IdentityProvider';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

const toggleGroupSx = {
  gap: 1,
  flexWrap: 'wrap',
  '& .MuiToggleButton-root': {
    border: '1px solid var(--md-sys-color-outline)',
    borderRadius: 'var(--md-sys-shape-corner-full)',
    px: 2,
    py: 0.75,
    gap: 1,
    textTransform: 'none',
    fontSize: 13,
    fontWeight: 500,
  },
} as const;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Box sx={{ py: 2.5 }}>
      <Typography
        sx={(theme) => ({
          fontFamily: 'var(--md-sys-typescale-title-small-font)',
          fontSize: 14,
          fontWeight: 600,
          color: theme.md.color.onSurface,
          mb: 0.5,
        })}
      >
        {title}
      </Typography>
      {description && (
        <Typography
          sx={(theme) => ({
            fontFamily: 'var(--md-sys-typescale-body-small-font)',
            fontSize: 12,
            lineHeight: '18px',
            color: theme.md.color.onSurfaceVariant,
            mb: 2,
            maxWidth: 460,
          })}
        >
          {description}
        </Typography>
      )}
      {children}
    </Box>
  );
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const { preference, setPreference, seed, setSeed } = useColorMode();
  const { identity, rename } = useIdentity();
  const { user } = useAuth();
  const { notify } = useSnackbar();
  const { t, locale, setLocale } = useI18n();
  const [name, setName] = useState(identity.name);

  useEffect(() => {
    if (open) setName(identity.name);
  }, [open, identity.name]);

  const handleSaveName = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    rename(trimmed);
    notify(t('settings.nameUpdated'));
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="settings-dialog-title"
    >
      <DialogTitle id="settings-dialog-title">{t('settings.title')}</DialogTitle>
      <DialogContent dividers sx={{ py: 0 }}>
        <Section title={t('settings.appearanceTitle')} description={t('settings.appearanceBody')}>
          <ToggleButtonGroup
            exclusive
            value={preference}
            onChange={(_event, value: ThemePreference | null) => {
              if (value) setPreference(value);
            }}
            aria-label={t('settings.themePreferenceAria')}
            sx={toggleGroupSx}
          >
            <ToggleButton value="system" aria-label={t('theme.followSystem')}>
              <Icon name="brightness_auto" size={18} />
              {t('theme.system')}
            </ToggleButton>
            <ToggleButton value="light" aria-label={t('theme.useLight')}>
              <Icon name="light_mode" size={18} />
              {t('theme.light')}
            </ToggleButton>
            <ToggleButton value="dark" aria-label={t('theme.useDark')}>
              <Icon name="dark_mode" size={18} />
              {t('theme.dark')}
            </ToggleButton>
          </ToggleButtonGroup>
        </Section>

        <Divider />

        <Section
          title={t('settings.dynamicColorTitle')}
          description={t('settings.dynamicColorBody')}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            {SEED_PRESETS.map((preset) => {
              const selected = seed.toLowerCase() === preset.value.toLowerCase();
              return (
                <Box
                  key={preset.value}
                  component="button"
                  type="button"
                  aria-label={t('settings.useSeed', { name: preset.name })}
                  aria-pressed={selected}
                  title={preset.name}
                  onClick={() => setSeed(preset.value)}
                  sx={(theme) => ({
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    border: selected
                      ? `2px solid ${theme.md.color.onSurface}`
                      : `1px solid ${theme.md.color.outlineVariant}`,
                    backgroundColor: preset.value,
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                    p: 0,
                    transition:
                      'transform var(--md-sys-motion-duration-short3) var(--md-sys-motion-easing-standard)',
                    '&:hover': { transform: 'scale(1.08)' },
                  })}
                >
                  {selected && (
                    <Box
                      sx={(theme) => ({
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        backgroundColor: theme.md.color.surface,
                        color: theme.md.color.onSurface,
                        display: 'grid',
                        placeItems: 'center',
                      })}
                    >
                      <Icon name="check" size={15} />
                    </Box>
                  )}
                </Box>
              );
            })}

            <Box
              component="label"
              sx={(theme) => ({
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                height: 36,
                px: 1.5,
                borderRadius: 'var(--md-sys-shape-corner-full)',
                border: `1px solid ${theme.md.color.outline}`,
                color: theme.md.color.onSurfaceVariant,
                cursor: 'pointer',
                fontSize: 12,
                fontFamily: 'var(--md-sys-typescale-label-medium-font)',
                '&:focus-within': {
                  outline: `2px solid ${theme.md.color.primary}`,
                  outlineOffset: 2,
                },
              })}
            >
              <Icon name="palette" size={18} />
              {seed.toUpperCase()}
              <input
                type="color"
                value={seed}
                onChange={(event) => setSeed(event.target.value)}
                aria-label={t('settings.customSeed')}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0,
                  cursor: 'pointer',
                }}
              />
            </Box>
          </Box>
        </Section>

        <Divider />

        <Section
          title={user ? t('settings.accountProfile') : t('settings.presenceProfile')}
          description={
            user
              ? t('settings.accountBody', { email: user.email })
              : t('settings.presenceBody')
          }
        >
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <TextField
              value={name}
              onChange={(event) => setName(event.target.value)}
              label={t('settings.displayName')}
              size="small"
              inputProps={{ maxLength: 48, 'aria-label': t('settings.displayName') }}
              sx={{ minWidth: 240, flex: 1 }}
            />
            <Button
              variant="outlined"
              onClick={handleSaveName}
              disabled={!name.trim() || name.trim() === identity.name}
            >
              {t('common.save')}
            </Button>
          </Box>
        </Section>

        <Divider />

        <Section title={t('settings.languageTitle')} description={t('settings.languageBody')}>
          <ToggleButtonGroup
            exclusive
            value={locale}
            onChange={(_event, value: Locale | null) => {
              if (value) setLocale(value);
            }}
            aria-label={t('settings.languageSelectorAria')}
            sx={toggleGroupSx}
          >
            {LOCALES.map((code) => {
              const meta = LOCALE_META[code];
              return (
                <ToggleButton
                  key={code}
                  value={code}
                  aria-label={meta.englishLabel}
                  lang={meta.htmlLang}
                >
                  <Icon name="translate" size={18} />
                  {meta.label}
                </ToggleButton>
              );
            })}
          </ToggleButtonGroup>
        </Section>

        <Divider />

        <Section title={t('settings.aboutTitle')}>
          <Typography
            sx={(theme) => ({
              fontSize: 12,
              lineHeight: '20px',
              color: theme.md.color.onSurfaceVariant,
            })}
          >
            {t('settings.aboutVersion')}
            <br />
            {t('settings.aboutStack')}
          </Typography>
        </Section>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
