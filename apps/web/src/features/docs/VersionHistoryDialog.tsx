import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
} from '@mui/material';
import { useSnackbar } from '../../components/SnackbarProvider';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';
import type { MessageKey } from '../../i18n/messages';
import { useRestoreRevision, useRevisions } from './queries';

interface VersionHistoryDialogProps {
  open: boolean;
  onClose: () => void;
  documentId: string;
  persisted: boolean;
  shareToken?: string;
  canRestore?: boolean;
}

type Translate = (key: MessageKey, values?: Record<string, string | number>) => string;

/**
 * Revision labels are written in English on the server so they stay stable in
 * storage. Well-known shapes are translated for display; anything else falls
 * back to the stored text.
 */
function localizeRevisionLabel(raw: string, t: Translate): string {
  if (raw === 'Initial version') return t('revision.initial');
  if (raw === 'Empty document') return t('revision.empty');
  const saved = raw.match(/^Saved (.+)$/);
  if (saved) return t('revision.savedAt', { time: saved[1]! });
  const restored = raw.match(/^Restored “(.+)”$/);
  if (restored) return t('revision.restored', { label: localizeRevisionLabel(restored[1]!, t) });
  return raw;
}

export function VersionHistoryDialog({
  open,
  onClose,
  documentId,
  persisted,
  shareToken,
  canRestore = true,
}: VersionHistoryDialogProps) {
  const { notify } = useSnackbar();
  const { t, tp, formatDate, formatRelative, formatNumber } = useI18n();
  const query = useRevisions(documentId, open, shareToken);
  const restore = useRestoreRevision(documentId);

  const handleRestore = (revisionId: string, label: string) => {
    if (!canRestore) return;
    restore.mutate(revisionId, {
      onSuccess: () => notify(t('history.restored', { label: localizeRevisionLabel(label, t) })),
      onError: (error) =>
        notify(error instanceof Error ? error.message : t('history.restoreFailed')),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="version-history-title"
    >
      <DialogTitle id="version-history-title">{t('history.title')}</DialogTitle>
      <DialogContent dividers sx={{ px: 0 }}>
        {!persisted && (
          <Alert severity="info" variant="outlined" sx={{ mx: 2, mt: 1 }}>
            {t('history.memoryNotice')}
          </Alert>
        )}

        {query.isPending && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={28} aria-label={t('history.loading')} />
          </Box>
        )}

        {query.isError && (
          <Box sx={{ px: 2, py: 3 }}>
            <Typography sx={(theme) => ({ color: theme.md.color.error, fontSize: 14 })}>
              {query.error instanceof Error ? query.error.message : t('history.loadError')}
            </Typography>
          </Box>
        )}

        {query.data && query.data.revisions.length === 0 && (
          <Box sx={{ px: 3, py: 5, textAlign: 'center' }}>
            <Box
              sx={(theme) => ({
                width: 56,
                height: 56,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                mx: 'auto',
                mb: 1.5,
                backgroundColor: theme.md.color.surfaceContainerHigh,
                color: theme.md.color.onSurfaceVariant,
              })}
            >
              <Icon name="history" size={26} />
            </Box>
            <Typography sx={(theme) => ({ color: theme.md.color.onSurface, fontSize: 15 })}>
              {t('history.emptyTitle')}
            </Typography>
            <Typography
              sx={(theme) => ({ color: theme.md.color.onSurfaceVariant, fontSize: 13, mt: 0.5 })}
            >
              {t('history.emptyBody')}
            </Typography>
          </Box>
        )}

        {query.data && query.data.revisions.length > 0 && (
          <List disablePadding>
            {query.data.revisions.map((revision, index) => {
              const label = localizeRevisionLabel(revision.label, t);
              const date = formatDate(revision.createdAt);
              return (
                <Box key={revision.id}>
                  {index > 0 && <Divider component="li" />}
                  <ListItem disablePadding>
                    <ListItemButton
                      onClick={() => handleRestore(revision.id, revision.label)}
                      disabled={restore.isPending || revision.current || !canRestore}
                      aria-label={
                        revision.current
                          ? t('history.currentAria', { label, date })
                          : canRestore
                            ? t('history.restoreAria', { label, date })
                            : t('history.versionAria', { label, date })
                      }
                      sx={{ py: 1.5, px: 2 }}
                    >
                      <Box
                        sx={(theme) => ({
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          display: 'grid',
                          placeItems: 'center',
                          mr: 1.5,
                          flexShrink: 0,
                          backgroundColor: revision.current
                            ? theme.md.color.primaryContainer
                            : theme.md.color.surfaceContainerHigh,
                          color: revision.current
                            ? theme.md.color.onPrimaryContainer
                            : theme.md.color.onSurfaceVariant,
                        })}
                      >
                        <Icon name={revision.current ? 'check' : 'history'} size={18} />
                      </Box>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                            <Typography
                              component="span"
                              sx={(theme) => ({ color: theme.md.color.onSurface, fontSize: 14 })}
                            >
                              {label}
                            </Typography>
                            {revision.current && (
                              <Chip
                                label={t('history.current')}
                                size="small"
                                color="primary"
                                variant="filled"
                                sx={{ height: 20, fontSize: 10 }}
                              />
                            )}
                          </Box>
                        }
                        secondary={
                          <Box component="span">
                            <Box component="span">
                              {date} · {formatRelative(revision.createdAt)}
                            </Box>
                            <Box
                              component="span"
                              sx={(theme) => ({ color: theme.md.color.onSurfaceVariant })}
                            >
                              {' — '}
                              {t('history.meta', {
                                author: revision.authorName,
                                words: tp('editor.word', revision.wordCount),
                                characters: t('editor.characters', {
                                  count: formatNumber(revision.characterCount),
                                }),
                              })}
                            </Box>
                          </Box>
                        }
                        secondaryTypographyProps={{ component: 'span', fontSize: 12 }}
                      />
                      {!revision.current && canRestore && <Icon name="restore" size={20} />}
                    </ListItemButton>
                  </ListItem>
                </Box>
              );
            })}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
