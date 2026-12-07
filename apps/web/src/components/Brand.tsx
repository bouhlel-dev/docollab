import { Box, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import { Icon } from './Icon';

export function Brand({ showWordmark = true }: { showWordmark?: boolean }) {
  const { t } = useI18n();
  return (
    <Box
      component={RouterLink}
      to="/"
      aria-label={t('brand.homeAria')}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.25,
        textDecoration: 'none',
        color: 'inherit',
        borderRadius: 'var(--md-sys-shape-corner-small)',
        px: 0.5,
        py: 0.25,
      }}
    >
      <Box
        sx={(theme) => ({
          width: 36,
          height: 36,
          borderRadius: '10px',
          backgroundColor: theme.md.color.primary,
          color: theme.md.color.onPrimary,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        })}
      >
        <Icon name="description" size={22} filled />
      </Box>
      {showWordmark && (
        <Typography
          component="span"
          sx={(theme) => ({
            fontFamily: 'var(--md-sys-typescale-title-large-font)',
            fontSize: 22,
            lineHeight: '28px',
            fontWeight: 500,
            letterSpacing: '-0.2px',
            color: theme.md.color.onSurface,
          })}
        >
          Docollab
        </Typography>
      )}
    </Box>
  );
}
