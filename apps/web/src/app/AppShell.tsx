import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Box, Button, CircularProgress, Fab, Tooltip, Typography } from '@mui/material';
import { Brand } from '../components/Brand';
import { Icon } from '../components/Icon';
import { SettingsDialog } from '../features/settings/SettingsDialog';
import { useCreateDocumentAction } from '../features/docs/useCreateDocumentAction';
import { useI18n } from '../i18n/I18nProvider';
import { TopAppBar } from './TopAppBar';

interface NavItemDef {
  to: string;
  labelKey: 'nav.documents' | 'nav.shared';
  icon: string;
  end?: boolean;
}

const NAV_ITEMS: NavItemDef[] = [
  { to: '/', labelKey: 'nav.documents', icon: 'description', end: true },
  { to: '/shared', labelKey: 'nav.shared', icon: 'group' },
];

const ROW_RADIUS = 'var(--md-sys-shape-corner-full)';

function NavItem({
  item,
  variant,
}: {
  item: NavItemDef;
  variant: 'expanded' | 'rail' | 'bottom';
}) {
  const { t } = useI18n();
  const label = t(item.labelKey);
  return (
    <NavLink to={item.to} end={item.end} aria-label={label} style={{ textDecoration: 'none' }}>
      {({ isActive }) => (
        <Box
          sx={(theme) => ({
            display: 'flex',
            flexDirection: variant === 'bottom' ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: variant === 'expanded' ? 'flex-start' : 'center',
            gap: variant === 'bottom' ? 0.25 : 1.5,
            width: variant === 'rail' ? 56 : variant === 'bottom' ? '100%' : 'auto',
            height: variant === 'rail' ? 56 : variant === 'bottom' ? 64 : 48,
            px: variant === 'expanded' ? 2 : 0,
            borderRadius: variant === 'bottom' ? 'var(--md-sys-shape-corner-large)' : ROW_RADIUS,
            textDecoration: 'none',
            color: isActive ? theme.md.color.onSecondaryContainer : theme.md.color.onSurfaceVariant,
            backgroundColor: isActive ? theme.md.color.secondaryContainer : 'transparent',
            fontFamily: 'var(--md-sys-typescale-label-large-font)',
            fontSize: variant === 'bottom' ? 11 : 14,
            fontWeight: 500,
            letterSpacing: '0.1px',
            transition: `background-color ${theme.md.motion.durationShort3} ${theme.md.motion.easingStandard}`,
            '&:hover': {
              backgroundColor: isActive
                ? theme.md.color.secondaryContainer
                : theme.md.color.surfaceContainerHigh,
            },
            '&:focus-visible': {
              outline: `2px solid ${theme.md.color.primary}`,
              outlineOffset: 2,
            },
          })}
        >
          <Icon name={item.icon} size={22} filled={isActive} />
          <Typography
            component="span"
            sx={{
              display: variant === 'rail' ? 'none' : 'block',
              fontSize: 'inherit',
              fontWeight: 'inherit',
              letterSpacing: 'inherit',
              lineHeight: 1.2,
            }}
          >
            {label}
          </Typography>
        </Box>
      )}
    </NavLink>
  );
}

function SettingsNavItem({
  variant,
  onClick,
}: {
  variant: 'expanded' | 'rail';
  onClick: () => void;
}) {
  const { t } = useI18n();
  return (
    <Tooltip title={t('nav.settings')} placement={variant === 'rail' ? 'right' : 'top'} enterDelay={400} describeChild>
      <Box
        component="button"
        type="button"
        onClick={onClick}
        aria-label={t('nav.openSettings')}
        sx={(theme) => ({
          display: 'flex',
          alignItems: 'center',
          justifyContent: variant === 'expanded' ? 'flex-start' : 'center',
          gap: 1.5,
          width: variant === 'rail' ? 56 : '100%',
          height: variant === 'rail' ? 56 : 48,
          px: variant === 'expanded' ? 2 : 0,
          border: 'none',
          borderRadius: ROW_RADIUS,
          backgroundColor: 'transparent',
          color: theme.md.color.onSurfaceVariant,
          fontFamily: 'var(--md-sys-typescale-label-large-font)',
          fontSize: 14,
          fontWeight: 500,
          cursor: 'pointer',
          '&:hover': { backgroundColor: theme.md.color.surfaceContainerHigh },
          '&:focus-visible': {
            outline: `2px solid ${theme.md.color.primary}`,
            outlineOffset: 2,
          },
        })}
      >
        <Icon name="settings" size={22} />
        {variant === 'expanded' && <span>{t('nav.settings')}</span>}
      </Box>
    </Tooltip>
  );
}

export function AppShell() {
  const { createDocument, isCreating } = useCreateDocumentAction();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { t } = useI18n();

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <a className="skip-link" href="#main-content">
        {t('nav.skipToContent')}
      </a>

      {/* Expanded window class: navigation drawer */}
      <Box
        component="nav"
        aria-label={t('nav.primary')}
        sx={(theme) => ({
          display: { xs: 'none', lg: 'flex' },
          flexDirection: 'column',
          width: 280,
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          height: '100dvh',
          px: 1.5,
          py: 1.5,
          backgroundColor: theme.md.color.surfaceContainerLow,
          borderRight: `1px solid ${theme.md.color.outlineVariant}`,
        })}
      >
        <Box sx={{ px: 1.5, py: 1 }}>
          <Brand />
        </Box>

        <Button
          variant="contained"
          startIcon={isCreating ? <CircularProgress size={18} color="inherit" /> : <Icon name="add" size={20} />}
          onClick={() => void createDocument()}
          disabled={isCreating}
          fullWidth
          sx={{ mt: 2, justifyContent: 'flex-start', minHeight: 48 }}
        >
          {t('nav.newDocument')}
        </Button>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 2 }}>
          {NAV_ITEMS.map((item) => (
            <NavItem key={item.to} item={item} variant="expanded" />
          ))}
        </Box>

        <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <SettingsNavItem variant="expanded" onClick={() => setSettingsOpen(true)} />
        </Box>
      </Box>

      {/* Medium window class: navigation rail */}
      <Box
        component="nav"
        aria-label={t('nav.primary')}
        sx={(theme) => ({
          display: { xs: 'none', sm: 'flex', lg: 'none' },
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1,
          width: 88,
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          height: '100dvh',
          py: 1.5,
          backgroundColor: theme.md.color.surfaceContainerLow,
          borderRight: `1px solid ${theme.md.color.outlineVariant}`,
        })}
      >
        <Box sx={{ mb: 1 }}>
          <Brand showWordmark={false} />
        </Box>

        <Tooltip title={t('nav.newDocument')} placement="right" describeChild>
          <span>
            <Fab
              size="medium"
              color="primary"
              aria-label={t('nav.newDocument')}
              onClick={() => void createDocument()}
              disabled={isCreating}
            >
              {isCreating ? <CircularProgress size={18} color="inherit" /> : <Icon name="add" size={22} />}
            </Fab>
          </span>
        </Tooltip>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 1 }}>
          {NAV_ITEMS.map((item) => (
            <NavItem key={item.to} item={item} variant="rail" />
          ))}
        </Box>

        <Box sx={{ mt: 'auto' }}>
          <SettingsNavItem variant="rail" onClick={() => setSettingsOpen(true)} />
        </Box>
      </Box>

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <TopAppBar
          onCreate={() => void createDocument()}
          creating={isCreating}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{
            flex: 1,
            width: '100%',
            maxWidth: 1280,
            mx: 'auto',
            px: { xs: 2, sm: 3, lg: 4 },
            py: { xs: 3, sm: 4 },
            pb: { xs: 12, sm: 4 },
          }}
        >
          <Outlet />
        </Box>
      </Box>

      {/* Compact window class: bottom navigation */}
      <Box
        component="nav"
        aria-label={t('nav.primary')}
        sx={(theme) => ({
          display: { xs: 'flex', sm: 'none' },
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: theme.zIndex.appBar,
          height: 'calc(80px + env(safe-area-inset-bottom))',
          paddingBottom: 'env(safe-area-inset-bottom)',
          backgroundColor: theme.md.color.surfaceContainer,
          borderTop: `1px solid ${theme.md.color.outlineVariant}`,
        })}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', width: '100%', px: 1 }}>
          <NavItem item={NAV_ITEMS[0]!} variant="bottom" />
          <NavItem item={NAV_ITEMS[1]!} variant="bottom" />
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
            <Tooltip title={t('nav.newDocument')} describeChild>
              <span>
                <Fab
                  size="medium"
                  aria-label={t('nav.newDocument')}
                  onClick={() => void createDocument()}
                  disabled={isCreating}
                  sx={{ mt: -2, width: 52, height: 52, minHeight: 52, borderRadius: '16px' }}
                >
                  {isCreating ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <Icon name="add" size={24} />
                  )}
                </Fab>
              </span>
            </Tooltip>
          </Box>
          <Box
            component="button"
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t('nav.openSettings')}
            sx={(theme) => ({
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.25,
              height: 64,
              border: 'none',
              background: 'transparent',
              color: theme.md.color.onSurfaceVariant,
              fontFamily: 'var(--md-sys-typescale-label-large-font)',
              fontSize: 11,
              fontWeight: 500,
              cursor: 'pointer',
              borderRadius: 'var(--md-sys-shape-corner-large)',
              '&:focus-visible': {
                outline: `2px solid ${theme.md.color.primary}`,
                outlineOffset: 2,
              },
            })}
          >
            <Icon name="settings" size={22} />
            {t('nav.settings')}
          </Box>
        </Box>
      </Box>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </Box>
  );
}
