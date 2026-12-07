import { Box, Button, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { MAX_TITLE_LENGTH } from '@docollab/shared';
import { AppIconButton } from '../../components/AppIconButton';
import { Icon } from '../../components/Icon';
import { ProfileMenu } from '../../components/ProfileMenu';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useI18n } from '../../i18n/I18nProvider';
import type { MessageKey } from '../../i18n/messages';
import { PresenceChips } from '../presence/PresenceChips';
import type { Collaborator } from '../presence/usePresence';
import type { ConnectionStatus } from './useCollabSession';

interface EditorAppBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  onTitleCommit: () => void;
  status: ConnectionStatus;
  synced: boolean;
  error: string | null;
  collaborators: Collaborator[];
  selfClientId: number | null;
  onShare: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  readOnly?: boolean;
  canManage?: boolean;
  offline?: boolean;
}

function statusPresentation(
  status: ConnectionStatus,
  synced: boolean,
  error: string | null,
  offline: boolean,
  t: (key: MessageKey) => string,
): { label: string; icon: string; tone: 'error' | 'tertiary' | 'primary' | 'onSurfaceVariant' } {
  if (error) return { label: t('editor.statusUnavailable'), icon: 'error', tone: 'error' };
  if (offline) {
    return { label: t('editor.statusOffline'), icon: 'cloud_off', tone: 'tertiary' };
  }
  if (status === 'disconnected') {
    return { label: t('editor.statusReconnecting'), icon: 'cloud_off', tone: 'error' };
  }
  if (status === 'connecting') {
    return { label: t('editor.statusConnecting'), icon: 'cloud_sync', tone: 'onSurfaceVariant' };
  }
  if (synced) return { label: t('editor.statusSaved'), icon: 'cloud_done', tone: 'tertiary' };
  return { label: t('editor.statusSyncing'), icon: 'cloud_sync', tone: 'primary' };
}

export function EditorAppBar({
  title,
  onTitleChange,
  onTitleCommit,
  status,
  synced,
  error,
  collaborators,
  selfClientId,
  onShare,
  onOpenHistory,
  onOpenSettings,
  readOnly = false,
  canManage = true,
  offline = false,
}: EditorAppBarProps) {
  const navigate = useNavigate();
  const theme = useTheme();
  const { t } = useI18n();
  const compact = !useMediaQuery(theme.breakpoints.up('sm'));
  const connection = statusPresentation(status, synced, error, offline, t);
  const titleLocked = readOnly || offline;

  return (
    <Box
      component="header"
      sx={(theme) => ({
        display: 'flex',
        alignItems: 'center',
        gap: { xs: 0.5, sm: 1 },
        px: { xs: 1, sm: 2 },
        minHeight: 64,
        position: 'sticky',
        top: 0,
        zIndex: theme.zIndex.appBar,
        backgroundColor: theme.md.color.surface,
        borderBottom: `1px solid ${theme.md.color.outlineVariant}`,
        flexShrink: 0,
      })}
    >
      <AppIconButton
        icon="arrow_back"
        label={t('editor.back')}
        onClick={() => navigate('/')}
      />

      <Box
        sx={(theme) => ({
          width: 32,
          height: 32,
          borderRadius: '8px',
          display: { xs: 'none', sm: 'grid' },
          placeItems: 'center',
          backgroundColor: theme.md.color.primaryContainer,
          color: theme.md.color.onPrimaryContainer,
          flexShrink: 0,
        })}
      >
        <Icon name="description" size={18} filled />
      </Box>

      <Box
        component="input"
        className="doc-title-input"
        value={title}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onTitleChange(event.target.value)}
        onBlur={onTitleCommit}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          // Let IME composition (e.g. Japanese) own Enter/Escape until it commits.
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        maxLength={MAX_TITLE_LENGTH}
        aria-label={t('editor.titleAria')}
        spellCheck={false}
        readOnly={titleLocked}
        aria-readonly={titleLocked ? 'true' : 'false'}
        title={
          readOnly
            ? t('editor.titleViewerLocked')
            : offline
              ? t('editor.titleOfflineLocked')
              : undefined
        }
        style={titleLocked ? { cursor: 'default' } : undefined}
      />

      <Tooltip title={connection.label} enterDelay={300} describeChild>
        <Box
          role="status"
          aria-live="polite"
          aria-label={connection.label}
          sx={(theme) => ({
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            px: { xs: 0, sm: 1 },
            color: theme.md.color[connection.tone],
            flexShrink: 0,
          })}
        >
          <Icon name={connection.icon} size={20} />
          <Typography
            component="span"
            sx={{
              display: { xs: 'none', md: 'inline' },
              fontSize: 12,
              fontWeight: 500,
              whiteSpace: 'nowrap',
            }}
          >
            {connection.label}
          </Typography>
        </Box>
      </Tooltip>

      <Box sx={{ flex: 1, minWidth: 8 }} />

      <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <PresenceChips
          collaborators={collaborators}
          selfClientId={selfClientId}
          max={compact ? 2 : 3}
          size={compact ? 26 : 30}
        />
      </Box>

      <AppIconButton
        icon="history"
        label={offline ? t('editor.historyOffline') : t('editor.history')}
        onClick={onOpenHistory}
        disabled={offline}
        sx={{ mr: { xs: 0, sm: 0.5 } }}
      />

      <Tooltip title={offline ? t('editor.shareNeedsConnection') : ''} enterDelay={400} describeChild>
        <Box component="span" sx={{ display: 'inline-flex' }}>
          <Button
            variant={canManage ? 'contained' : 'outlined'}
            onClick={onShare}
            disabled={offline}
            startIcon={<Icon name={canManage ? 'person_add' : 'group'} size={18} />}
            sx={{ minHeight: 40, px: { xs: 1.5, sm: 2.5 }, ml: { xs: 0.5, sm: 1 } }}
          >
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
              {canManage ? t('editor.share') : t('editor.people')}
            </Box>
          </Button>
        </Box>
      </Tooltip>

      <ThemeToggle />
      <ProfileMenu onOpenSettings={onOpenSettings} />
    </Box>
  );
}
