import { useState } from 'react';
import { Avatar, Box, Divider, Menu, Tooltip, Typography } from '@mui/material';
import { createUserColorRoles } from '@docollab/ui-theme';
import type { DocumentRole } from '@docollab/shared';
import { useColorMode } from '../../app/theme';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';
import type { MessageKey } from '../../i18n/messages';
import { initials } from '../identity/IdentityProvider';
import type { Collaborator, PresenceStatus } from './usePresence';

interface PresenceChipsProps {
  collaborators: Collaborator[];
  selfClientId: number | null;
  max?: number;
  size?: number;
}

const STATUS_KEY: Record<PresenceStatus, MessageKey> = {
  typing: 'presence.typing',
  editing: 'presence.editing',
  viewing: 'presence.viewing',
  idle: 'presence.idle',
};

function roleKey(role: DocumentRole | null): MessageKey {
  if (role === 'owner') return 'common.owner';
  if (role === 'editor') return 'common.editor';
  if (role === 'viewer') return 'common.viewer';
  return 'common.guest';
}

function sortedCollaborators(collaborators: Collaborator[], selfClientId: number | null): Collaborator[] {
  return [...collaborators].sort((a, b) => {
    const aSelf = a.isSelf || a.clientId === selfClientId;
    const bSelf = b.isSelf || b.clientId === selfClientId;
    if (aSelf !== bSelf) return aSelf ? -1 : 1;
    return 0;
  });
}

export function PresenceChips({ collaborators, selfClientId, max = 3, size = 30 }: PresenceChipsProps) {
  const { mode } = useColorMode();
  const { t, tp, formatNumber } = useI18n();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  if (collaborators.length === 0) return null;

  const ordered = sortedCollaborators(collaborators, selfClientId);
  const shown = ordered.slice(0, max);
  const overflow = ordered.length - shown.length;
  const countLabel = tp('presence.people', collaborators.length);
  const statusLabel = (status: PresenceStatus) => t(STATUS_KEY[status]);

  const close = () => setAnchorEl(null);

  return (
    <>
      <Box
        component="button"
        type="button"
        className="presence-stack"
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={open ? 'true' : undefined}
        sx={(theme) => ({
          display: 'inline-flex',
          alignItems: 'center',
          border: 'none',
          p: 0,
          m: 0,
          font: 'inherit',
          color: 'inherit',
          background: 'transparent',
          cursor: 'pointer',
          borderRadius: 'var(--md-sys-shape-corner-full)',
          '&:focus-visible': {
            outline: `2px solid ${theme.md.color.primary}`,
            outlineOffset: 3,
          },
        })}
      >
        {shown.map((user, index) => {
            const colors = createUserColorRoles(user.id, mode);
            const isSelf = user.isSelf || user.clientId === selfClientId;
            return (
              <Box
                key={user.clientId}
                sx={{
                  position: 'relative',
                  ml: index === 0 ? 0 : '-9px',
                  zIndex: shown.length - index,
                  transition: 'transform var(--md-sys-motion-duration-short3) var(--md-sys-motion-easing-standard)',
                  '.presence-stack:hover &': { transform: 'translateY(-1px)' },
                }}
              >
                <Tooltip
                  title={
                    isSelf
                      ? t('presence.selfLabel', { name: user.name, status: statusLabel(user.status) })
                      : t('presence.otherLabel', { name: user.name, status: statusLabel(user.status) })
                  }
                  enterDelay={250}
                  describeChild
                >
                  <Avatar
                    alt={user.name}
                    sx={(theme) => ({
                      width: size,
                      height: size,
                      fontSize: Math.max(11, Math.round(size * 0.38)),
                      fontWeight: 600,
                      backgroundColor: colors.container,
                      color: colors.onContainer,
                      border: `2px solid ${theme.md.color.surface}`,
                      boxShadow: isSelf ? `inset 0 0 0 1px ${theme.md.color.primary}` : 'none',
                    })}
                  >
                    {initials(user.name)}
                  </Avatar>
                </Tooltip>
                <StatusDot status={user.status} />
              </Box>
            );
          })}
          {overflow > 0 && (
            <Tooltip title={t('presence.more', { count: formatNumber(overflow) })} enterDelay={250} describeChild>
              <Box
                sx={(theme) => ({
                  position: 'relative',
                  ml: '-9px',
                  zIndex: 0,
                  width: size,
                  height: size,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  backgroundColor: theme.md.color.surfaceContainerHighest,
                  color: theme.md.color.onSurfaceVariant,
                  border: `2px solid ${theme.md.color.surface}`,
                  fontSize: Math.max(10, Math.round(size * 0.32)),
                  fontWeight: 600,
                })}
              >
                +{overflow}
              </Box>
            </Tooltip>
          )}
          <span className="sr-only">{`${countLabel}. ${t('presence.showDetails')}`}</span>
        </Box>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: { sx: { width: 304, mt: 1, borderRadius: 'var(--md-sys-shape-corner-medium)' } },
          list: { 'aria-label': t('presence.listAria'), sx: { py: 0 } },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1.5 }}>
          <Icon name="group" size={18} />
          <Typography
            sx={(theme) => ({
              flex: 1,
              fontFamily: 'var(--md-sys-typescale-title-small-font)',
              fontSize: 14,
              fontWeight: 600,
              color: theme.md.color.onSurface,
            })}
          >
            {t('presence.inDocument')}
          </Typography>
          <Typography
            sx={(theme) => ({
              fontSize: 12,
              fontWeight: 500,
              color: theme.md.color.onSurfaceVariant,
            })}
          >
            {formatNumber(collaborators.length)}
          </Typography>
        </Box>
        <Divider />
        <Box className="md-scroll" sx={{ maxHeight: 340, overflowY: 'auto', py: 0.5 }}>
          {ordered.map((user) => {
            const colors = createUserColorRoles(user.id, mode);
            const isSelf = user.isSelf || user.clientId === selfClientId;
            return (
              <Box
                key={user.clientId}
                sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1 }}
              >
                <Box sx={{ position: 'relative', flexShrink: 0 }}>
                  <Avatar
                    sx={{
                      width: 34,
                      height: 34,
                      fontSize: 13,
                      fontWeight: 600,
                      backgroundColor: colors.container,
                      color: colors.onContainer,
                    }}
                  >
                    {initials(user.name)}
                  </Avatar>
                  <StatusDot status={user.status} size={10} />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }}>
                    <Typography
                      noWrap
                      sx={(theme) => ({
                        fontSize: 14,
                        fontWeight: 500,
                        color: theme.md.color.onSurface,
                      })}
                    >
                      {user.name}
                    </Typography>
                    {isSelf && (
                      <Box
                        component="span"
                        sx={(theme) => ({
                          flexShrink: 0,
                          px: 0.75,
                          py: 0.1,
                          borderRadius: 'var(--md-sys-shape-corner-full)',
                          backgroundColor: theme.md.color.secondaryContainer,
                          color: theme.md.color.onSecondaryContainer,
                          fontSize: 10,
                          fontWeight: 600,
                          lineHeight: '16px',
                        })}
                      >
                        {t('common.you')}
                      </Box>
                    )}
                  </Box>
                  <Typography
                    sx={(theme) => ({
                      fontSize: 12,
                      lineHeight: '18px',
                      color: theme.md.color.onSurfaceVariant,
                    })}
                  >
                    {t(roleKey(user.role))} · {statusLabel(user.status)}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
      </Menu>
    </>
  );
}

function StatusDot({ status, size = 9 }: { status: PresenceStatus; size?: number }) {
  return (
    <Box
      aria-hidden="true"
      className={status === 'typing' ? 'presence-dot presence-dot--typing' : 'presence-dot'}
      sx={(theme) => ({
        position: 'absolute',
        right: -1,
        bottom: -1,
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor:
          status === 'typing' || status === 'editing'
            ? theme.md.color.primary
            : status === 'viewing'
              ? theme.md.color.tertiary
              : theme.md.color.outline,
        border: `2px solid ${theme.md.color.surface}`,
        boxSizing: 'border-box',
      })}
    />
  );
}
