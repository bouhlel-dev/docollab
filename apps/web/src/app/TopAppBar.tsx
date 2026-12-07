import { Box, Button, Typography } from '@mui/material';
import { AppIconButton } from '../components/AppIconButton';
import { Brand } from '../components/Brand';
import { Icon } from '../components/Icon';
import { ProfileMenu } from '../components/ProfileMenu';
import { ThemeToggle } from '../components/ThemeToggle';
import { useI18n } from '../i18n/I18nProvider';

interface TopAppBarProps {
  onCreate: () => void;
  creating: boolean;
  onOpenSettings: () => void;
}

export function TopAppBar({ onCreate, creating, onOpenSettings }: TopAppBarProps) {
  const { t } = useI18n();
  return (
    <Box
      component="header"
      sx={(theme) => ({
        position: 'sticky',
        top: 0,
        zIndex: theme.zIndex.appBar,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        minHeight: 64,
        px: { xs: 2, sm: 3 },
        backgroundColor: theme.md.color.surface,
        borderBottom: `1px solid ${theme.md.color.outlineVariant}`,
      })}
    >
      <Box sx={{ display: { lg: 'none' } }}>
        <Brand />
      </Box>
      <Typography
        sx={(theme) => ({
          display: { xs: 'none', lg: 'block' },
          fontSize: 14,
          fontWeight: 500,
          letterSpacing: '0.1px',
          color: theme.md.color.onSurfaceVariant,
        })}
      >
        {t('nav.workspace')}
      </Typography>

      <Box sx={{ flex: 1 }} />

      <Button
        variant="contained"
        startIcon={<Icon name="add" size={20} />}
        onClick={onCreate}
        disabled={creating}
        sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
      >
        {t('nav.newDocument')}
      </Button>

      <AppIconButton
        icon="add"
        label={t('nav.newDocument')}
        onClick={onCreate}
        disabled={creating}
        sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
      />

      <ThemeToggle />
      <ProfileMenu onOpenSettings={onOpenSettings} />
    </Box>
  );
}
