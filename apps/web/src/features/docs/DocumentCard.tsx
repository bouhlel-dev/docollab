import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Chip,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import { createUserColorRoles } from '@docollab/ui-theme';
import type { DocumentSummary } from '@docollab/shared';
import { AppIconButton } from '../../components/AppIconButton';
import { Icon } from '../../components/Icon';
import { UserAvatar } from '../../components/UserAvatar';
import { useSnackbar } from '../../components/SnackbarProvider';
import { useColorMode } from '../../app/theme';
import { useI18n } from '../../i18n/I18nProvider';
import { copyToClipboard, documentLink } from '../../lib/clipboard';

function roleKey(role: DocumentSummary['role']): 'common.owner' | 'common.editor' | 'common.viewer' {
  if (role === 'owner') return 'common.owner';
  if (role === 'editor') return 'common.editor';
  return 'common.viewer';
}

export function DocumentCard({ document }: { document: DocumentSummary }) {
  const navigate = useNavigate();
  const { notify } = useSnackbar();
  const { mode } = useColorMode();
  const { t, formatRelative } = useI18n();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const colors = createUserColorRoles(document.id, mode);

  const copyLink = async () => {
    setMenuAnchor(null);
    const copied = await copyToClipboard(documentLink(document.id));
    notify(copied ? t('common.copied') : t('common.copyFailed'));
  };

  return (
    <Card
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        p: 2.5,
        minHeight: 188,
        height: '100%',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 'var(--md-sys-shape-corner-small)',
            backgroundColor: colors.container,
            color: colors.onContainer,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <Icon name="description" size={22} filled />
        </Box>

        <Box sx={{ flex: 1, minWidth: 0, pt: 0.25 }}>
          <Typography
            component={RouterLink}
            to={`/doc/${document.id}`}
            aria-label={t('docs.openDocument', { title: document.title })}
            sx={(theme) => ({
              display: 'block',
              fontFamily: 'var(--md-sys-typescale-title-medium-font)',
              fontSize: 16,
              fontWeight: 500,
              lineHeight: '24px',
              color: theme.md.color.onSurface,
              textDecoration: 'none',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              borderRadius: 1,
              '&:hover': { textDecoration: 'underline', textUnderlineOffset: 2 },
              '&::after': {
                content: '""',
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
              },
            })}
          >
            {document.title}
          </Typography>
          <Typography
            sx={(theme) => ({
              mt: 0.5,
              fontFamily: 'var(--md-sys-typescale-body-small-font)',
              fontSize: 12,
              lineHeight: '16px',
              color: theme.md.color.onSurfaceVariant,
            })}
          >
            {t('docs.edited', { time: formatRelative(document.updatedAt) })}
          </Typography>
        </Box>

        <AppIconButton
          icon="more_vert"
          label={`${t('docs.actionsFor', { title: document.title })}`}
          aria-haspopup="menu"
          aria-expanded={menuAnchor ? 'true' : undefined}
          onClick={(event) => setMenuAnchor(event.currentTarget)}
          sx={{ position: 'relative', zIndex: 2, width: 36, height: 36 }}
        />
      </Box>

      <Box
        sx={{
          mt: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <UserAvatar userId={document.ownerId} name={document.ownerName} size={24} />
          <Typography
            sx={(theme) => ({
              fontSize: 12,
              color: theme.md.color.onSurfaceVariant,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            })}
          >
            {document.ownerName}
          </Typography>
        </Box>
        <Chip
          label={t(roleKey(document.role))}
          size="small"
          variant="outlined"
          sx={(theme) => ({
            height: 24,
            fontSize: 11,
            borderColor: theme.md.color.outlineVariant,
            color: theme.md.color.onSurfaceVariant,
          })}
        />
      </Box>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 200 } } }}
      >
        <MenuItem
          onClick={() => {
            setMenuAnchor(null);
            navigate(`/doc/${document.id}`);
          }}
        >
          <ListItemIcon>
            <Icon name="open_in_new" size={20} />
          </ListItemIcon>
          <ListItemText>{t('docs.open')}</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => void copyLink()}>
          <ListItemIcon>
            <Icon name="link" size={20} />
          </ListItemIcon>
          <ListItemText>{t('docs.copyLink')}</ListItemText>
        </MenuItem>
      </Menu>
    </Card>
  );
}
