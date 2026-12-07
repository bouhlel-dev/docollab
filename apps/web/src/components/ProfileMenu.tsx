import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  CircularProgress,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import { useColorMode } from '../app/theme';
import { useAuth } from '../features/auth/AuthProvider';
import { useSignOut } from '../features/auth/queries';
import { clearOfflineData } from '../features/editor/offline';
import { useIdentity } from '../features/identity/IdentityProvider';
import { useI18n } from '../i18n/I18nProvider';
import { clearLastUser } from '../lib/lastUser';
import { Icon } from './Icon';
import { UserAvatar } from './UserAvatar';

export function ProfileMenu({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const { identity } = useIdentity();
  const { user } = useAuth();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const { mode, toggle } = useColorMode();
  const { t } = useI18n();
  const open = Boolean(anchorEl);

  const close = () => setAnchorEl(null);

  return (
    <>
      <IconButton
        aria-haspopup="menu"
        aria-expanded={open ? 'true' : undefined}
        onClick={(event) => setAnchorEl(event.currentTarget)}
        sx={{ p: 0.5 }}
      >
        <UserAvatar userId={identity.id} name={identity.name} size={32} />
        <span className="sr-only">{t('profile.openMenu')}</span>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 280, mt: 1 } } }}
      >
        <Box sx={{ px: 2.5, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <UserAvatar userId={identity.id} name={identity.name} size={40} />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={(theme) => ({
                fontFamily: 'var(--md-sys-typescale-title-small-font)',
                fontSize: 14,
                fontWeight: 500,
                color: theme.md.color.onSurface,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              })}
            >
              {identity.name}
            </Typography>
            <Typography
              sx={(theme) => ({
                fontFamily: 'var(--md-sys-typescale-body-small-font)',
                fontSize: 12,
                color: theme.md.color.onSurfaceVariant,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              })}
            >
              {user?.email ?? t('profile.guestAccess')}
            </Typography>
          </Box>
        </Box>
        <Divider sx={{ my: 1 }} />
        <MenuItem
          onClick={() => {
            close();
            onOpenSettings();
          }}
        >
          <ListItemIcon>
            <Icon name="settings" size={20} />
          </ListItemIcon>
          <ListItemText>{t('profile.settings')}</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            close();
            toggle();
          }}
        >
          <ListItemIcon>
            <Icon name={mode === 'dark' ? 'light_mode' : 'dark_mode'} size={20} />
          </ListItemIcon>
          <ListItemText>
            {t('profile.switchTheme', {
              mode: mode === 'dark' ? t('theme.light') : t('theme.dark'),
            })}
          </ListItemText>
        </MenuItem>
        <Divider sx={{ my: 1 }} />
        {user ? (
          <MenuItem
            disabled={signOut.isPending}
            onClick={() => {
              close();
              signOut.mutate(undefined, {
                onSuccess: () => {
                  // Do not leave document bodies readable by the next account
                  // on this device.
                  void clearOfflineData(user.id);
                  clearLastUser();
                  navigate('/signin', { replace: true });
                },
              });
            }}
          >
            <ListItemIcon>
              {signOut.isPending ? <CircularProgress size={18} /> : <Icon name="logout" size={20} />}
            </ListItemIcon>
            <ListItemText>{t('profile.signOut')}</ListItemText>
          </MenuItem>
        ) : (
          <MenuItem
            onClick={() => {
              close();
              navigate('/signin');
            }}
          >
            <ListItemIcon>
              <Icon name="login" size={20} />
            </ListItemIcon>
            <ListItemText>{t('profile.signIn')}</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </>
  );
}
