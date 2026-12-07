import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import { Brand } from '../../components/Brand';
import { useI18n } from '../../i18n/I18nProvider';
import { useAuth } from './AuthProvider';

export function AuthSplash() {
  const { t } = useI18n();
  return (
    <Box
      sx={(theme) => ({
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        backgroundColor: theme.md.color.surface,
        color: theme.md.color.onSurfaceVariant,
      })}
      role="status"
      aria-live="polite"
    >
      <Brand />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <CircularProgress size={20} />
        <Typography sx={{ fontSize: 14 }}>{t('auth.openingWorkspace')}</Typography>
      </Box>
    </Box>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <AuthSplash />;

  if (!user) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/signin" state={{ from }} replace />;
  }

  return <>{children}</>;
}
