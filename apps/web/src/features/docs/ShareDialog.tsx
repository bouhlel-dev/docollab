import { useEffect, useState } from 'react';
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
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type { DocumentDetail, ShareLinkRole, ShareRole } from '@docollab/shared';
import { ApiError } from '../../lib/api';
import { copyToClipboard, documentLink } from '../../lib/clipboard';
import { Icon } from '../../components/Icon';
import { UserAvatar } from '../../components/UserAvatar';
import { useSnackbar } from '../../components/SnackbarProvider';
import { useI18n } from '../../i18n/I18nProvider';
import { useAuth } from '../auth/AuthProvider';
import {
  useInviteMember,
  useRemoveMember,
  useSetShareLink,
  useSharing,
  useUpdateMember,
} from './queries';

interface ShareDialogProps {
  open: boolean;
  onClose: () => void;
  document: DocumentDetail;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

export function ShareDialog({ open, onClose, document }: ShareDialogProps) {
  const { user } = useAuth();
  const { notify } = useSnackbar();
  const { t } = useI18n();
  const canManage = Boolean(user) && document.role !== 'viewer';

  const sharingQuery = useSharing(document.id, open && canManage);
  const invite = useInviteMember(document.id);
  const updateMember = useUpdateMember(document.id);
  const removeMember = useRemoveMember(document.id);
  const setShareLink = useSetShareLink(document.id);

  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<ShareRole>('editor');

  useEffect(() => {
    if (!open) return;
    setEmail('');
    setInviteRole('editor');
  }, [open]);

  const sharing = sharingQuery.data;
  const linkUrl = sharing?.link.token
    ? documentLink(document.id, sharing.link.token)
    : documentLink(document.id);

  const handleInvite = () => {
    const trimmed = email.trim();
    if (!trimmed) return;
    invite.mutate(
      { email: trimmed, role: inviteRole },
      {
        onSuccess: () => {
          setEmail('');
          notify(t('share.invited', { email: trimmed }));
        },
        onError: (error) => notify(errorMessage(error, t('share.inviteFailed'))),
      },
    );
  };

  const handleCopy = async () => {
    const copied = await copyToClipboard(linkUrl);
    notify(copied ? t('common.copied') : t('common.copyFailedManual'));
  };

  const handleLinkRole = (role: ShareLinkRole) => {
    setShareLink.mutate(role, {
      onError: (error) => notify(errorMessage(error, t('share.linkFailed'))),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="share-dialog-title"
    >
      <DialogTitle id="share-dialog-title">
        {t('share.title', { title: document.title })}
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        {!canManage && (
          <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
            {user ? t('share.viewerNotice') : t('share.signInNotice')}
          </Alert>
        )}

        {canManage && sharingQuery.isPending && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={28} aria-label={t('share.loading')} />
          </Box>
        )}

        {canManage && sharingQuery.isError && (
          <Alert severity="error" variant="outlined">
            {errorMessage(sharingQuery.error, t('share.loadError'))}
          </Alert>
        )}

        {canManage && sharing && (
          <>
            <Typography
              sx={(theme) => ({
                fontFamily: 'var(--md-sys-typescale-title-small-font)',
                fontSize: 14,
                fontWeight: 600,
                color: theme.md.color.onSurface,
                mb: 1.5,
              })}
            >
              {t('share.peopleWithAccess')}
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}>
                <UserAvatar userId={sharing.owner.userId} name={sharing.owner.name} size={36} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    sx={(theme) => ({
                      fontSize: 14,
                      fontWeight: 500,
                      color: theme.md.color.onSurface,
                    })}
                  >
                    {sharing.owner.name}
                  </Typography>
                  <Typography
                    sx={(theme) => ({
                      fontSize: 12,
                      color: theme.md.color.onSurfaceVariant,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    })}
                  >
                    {sharing.owner.email}
                  </Typography>
                </Box>
                <Chip label={t('common.owner')} size="small" variant="outlined" />
              </Box>

              {sharing.members.map((member) => (
                <Box
                  key={member.userId}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}
                >
                  <UserAvatar userId={member.userId} name={member.name} size={36} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      sx={(theme) => ({
                        fontSize: 14,
                        fontWeight: 500,
                        color: theme.md.color.onSurface,
                      })}
                    >
                      {member.name}
                    </Typography>
                    <Typography
                      sx={(theme) => ({
                        fontSize: 12,
                        color: theme.md.color.onSurfaceVariant,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      })}
                    >
                      {member.email}
                    </Typography>
                  </Box>

                  <FormControl size="small" sx={{ minWidth: 116 }}>
                    <InputLabel id={`role-${member.userId}`} sx={{ position: 'absolute', clip: 'rect(0 0 0 0)' }}>
                      {t('share.role')}
                    </InputLabel>
                    <Select
                      value={member.role}
                      inputProps={{ 'aria-label': t('share.roleFor', { name: member.name }) }}
                      onChange={(event) =>
                        updateMember.mutate(
                          {
                            userId: member.userId,
                            role: event.target.value as ShareRole,
                          },
                          {
                            onError: (error) =>
                              notify(errorMessage(error, t('share.roleFailed'))),
                          },
                        )
                      }
                      disabled={updateMember.isPending}
                    >
                      <MenuItem value="editor">{t('share.canEdit')}</MenuItem>
                      <MenuItem value="viewer">{t('share.canView')}</MenuItem>
                    </Select>
                  </FormControl>

                  <Tooltip title={t('share.remove', { name: member.name })} describeChild>
                    <span>
                      <IconButton
                        aria-label={t('share.remove', { name: member.name })}
                        onClick={() =>
                          removeMember.mutate(member.userId, {
                            onSuccess: () => notify(t('share.removed', { name: member.name })),
                            onError: (error) =>
                              notify(errorMessage(error, t('share.removeFailed'))),
                          })
                        }
                        disabled={removeMember.isPending}
                      >
                        <Icon name="person_remove" size={20} />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Box>
              ))}
            </Box>

            <Box
              component="form"
              onSubmit={(event) => {
                event.preventDefault();
                handleInvite();
              }}
              sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mt: 2, flexWrap: 'wrap' }}
            >
              <TextField
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                label={t('share.inviteEmail')}
                size="small"
                type="email"
                fullWidth
                sx={{ flex: 1, minWidth: 200 }}
              />
              <FormControl size="small" sx={{ minWidth: 124 }}>
                <InputLabel id="invite-role-label">{t('share.role')}</InputLabel>
                <Select
                  labelId="invite-role-label"
                  label={t('share.role')}
                  value={inviteRole}
                  onChange={(event) => setInviteRole(event.target.value as ShareRole)}
                >
                  <MenuItem value="editor">{t('share.canEdit')}</MenuItem>
                  <MenuItem value="viewer">{t('share.canView')}</MenuItem>
                </Select>
              </FormControl>
              <Button
                type="submit"
                variant="contained"
                disabled={!email.trim() || invite.isPending}
                startIcon={
                  invite.isPending ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <Icon name="person_add" size={18} />
                  )
                }
                sx={{ minHeight: 40 }}
              >
                {t('share.invite')}
              </Button>
            </Box>

            <Divider sx={{ my: 2.5 }} />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Icon name="link" size={20} />
              <Typography
                sx={(theme) => ({
                  flex: 1,
                  fontFamily: 'var(--md-sys-typescale-title-small-font)',
                  fontSize: 14,
                  fontWeight: 600,
                  color: theme.md.color.onSurface,
                })}
              >
                {t('share.link')}
              </Typography>
              <FormControl size="small" sx={{ minWidth: 132 }}>
                <Select
                  value={sharing.link.enabled ? sharing.link.role : 'off'}
                  onChange={(event) => handleLinkRole(event.target.value as ShareLinkRole)}
                  inputProps={{ 'aria-label': t('share.linkRoleAria') }}
                  disabled={setShareLink.isPending}
                >
                  <MenuItem value="off">{t('share.off')}</MenuItem>
                  <MenuItem value="viewer">{t('share.anyoneView')}</MenuItem>
                  <MenuItem value="editor">{t('share.anyoneEdit')}</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {sharing.link.enabled && sharing.link.token ? (
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <TextField
                  value={linkUrl}
                  fullWidth
                  size="small"
                  label={t('share.shareLink')}
                  onFocus={(event) => event.currentTarget.select()}
                  InputProps={{ readOnly: true }}
                  sx={{ flex: 1, minWidth: 220 }}
                />
                <Button variant="outlined" onClick={() => void handleCopy()} sx={{ minHeight: 40 }}>
                  {t('share.copyLink')}
                </Button>
              </Box>
            ) : (
              <Typography
                sx={(theme) => ({
                  fontSize: 12,
                  lineHeight: '18px',
                  color: theme.md.color.onSurfaceVariant,
                })}
              >
                {t('share.linkOff')}
              </Typography>
            )}

            {sharing.link.enabled && sharing.link.token && (
              <Typography
                sx={(theme) => ({
                  mt: 1,
                  fontSize: 12,
                  lineHeight: '18px',
                  color: theme.md.color.onSurfaceVariant,
                })}
              >
                {t('share.linkAccess', {
                  action:
                    sharing.link.role === 'editor'
                      ? t('share.editAction')
                      : t('share.viewAction'),
                })}
              </Typography>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('share.done')}</Button>
      </DialogActions>
    </Dialog>
  );
}
