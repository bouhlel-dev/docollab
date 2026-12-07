import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import { Brand } from '../../components/Brand';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <Box
      sx={(theme) => ({
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: theme.md.color.surface,
      })}
    >
      <Box sx={{ p: 2 }}>
        <Brand />
      </Box>
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 3,
          pb: 8,
          textAlign: 'center',
        }}
      >
        <Box sx={{ maxWidth: 440 }}>
          <Box
            sx={(theme) => ({
              width: 72,
              height: 72,
              borderRadius: '50%',
              backgroundColor: theme.md.color.surfaceContainerHigh,
              color: theme.md.color.onSurfaceVariant,
              display: 'grid',
              placeItems: 'center',
              mx: 'auto',
              mb: 2.5,
            })}
          >
            <Icon name="explore_off" size={34} />
          </Box>
          <Typography
            component="h1"
            sx={(theme) => ({
              fontFamily: 'var(--md-sys-typescale-headline-medium-font)',
              fontSize: 28,
              lineHeight: '36px',
              fontWeight: 500,
              color: theme.md.color.onSurface,
            })}
          >
            {t('notFound.title')}
          </Typography>
          <Typography
            sx={(theme) => ({
              mt: 1,
              mb: 3,
              fontSize: 14,
              lineHeight: '22px',
              color: theme.md.color.onSurfaceVariant,
            })}
          >
            {t('notFound.body')}
          </Typography>
          <Button component={RouterLink} to="/" variant="contained" startIcon={<Icon name="home" size={18} />}>
            {t('notFound.back')}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

