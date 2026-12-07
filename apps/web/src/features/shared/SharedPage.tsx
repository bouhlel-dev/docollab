import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, Skeleton, Typography } from '@mui/material';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';
import { DocumentCard } from '../docs/DocumentCard';
import { useDocuments } from '../docs/queries';

export function SharedPage() {
  const { data, isPending, isError, error, refetch } = useDocuments();
  const { t } = useI18n();
  const shared = (data ?? []).filter((document) => document.role !== 'owner');

  return (
    <Box className="md-fade-in">
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          flexWrap: 'wrap',
          mb: 3,
        }}
      >
        <Box>
          <Typography
            component="h1"
            sx={(theme) => ({
              fontFamily: 'var(--md-sys-typescale-headline-large-font)',
              fontSize: { xs: 28, sm: 32 },
              lineHeight: { xs: '36px', sm: '40px' },
              fontWeight: 500,
              letterSpacing: '-0.5px',
              color: theme.md.color.onSurface,
            })}
          >
            {t('shared.title')}
          </Typography>
          <Typography
            sx={(theme) => ({
              mt: 0.5,
              fontSize: 14,
              lineHeight: '20px',
              color: theme.md.color.onSurfaceVariant,
              maxWidth: 560,
            })}
          >
            {t('shared.subtitle')}
          </Typography>
        </Box>
      </Box>

      {isPending && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(260px, 1fr))' },
            gap: 2,
          }}
          aria-label={t('shared.loadingAria')}
        >
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} sx={{ p: 2.5, minHeight: 188 }}>
              <Skeleton variant="rounded" width={44} height={44} />
              <Skeleton variant="text" width="80%" sx={{ mt: 1 }} />
              <Skeleton variant="text" width="50%" />
            </Card>
          ))}
        </Box>
      )}

      {isError && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Icon name="cloud_off" size={40} />
          <Typography sx={{ mt: 1.5, fontSize: 18, fontWeight: 500 }}>
            {t('shared.loadErrorTitle')}
          </Typography>
          <Typography sx={{ mt: 0.5, fontSize: 13 }}>
            {error instanceof Error ? error.message : t('common.somethingWrong')}
          </Typography>
          <Button variant="outlined" onClick={() => void refetch()} sx={{ mt: 2 }}>
            {t('common.tryAgain')}
          </Button>
        </Card>
      )}

      {!isPending && !isError && shared.length === 0 && (
        <Card sx={{ p: { xs: 4, sm: 6 }, textAlign: 'center' }}>
          <Box
            sx={(theme) => ({
              width: 64,
              height: 64,
              borderRadius: '50%',
              backgroundColor: theme.md.color.surfaceContainerHigh,
              color: theme.md.color.onSurfaceVariant,
              display: 'grid',
              placeItems: 'center',
              mx: 'auto',
              mb: 2,
            })}
          >
            <Icon name="group" size={30} />
          </Box>
          <Typography
            component="h2"
            sx={(theme) => ({
              fontFamily: 'var(--md-sys-typescale-headline-small-font)',
              fontSize: 22,
              fontWeight: 500,
              color: theme.md.color.onSurface,
            })}
          >
            {t('shared.emptyTitle')}
          </Typography>
          <Typography
            sx={(theme) => ({
              mt: 1,
              mx: 'auto',
              maxWidth: 460,
              fontSize: 14,
              lineHeight: '22px',
              color: theme.md.color.onSurfaceVariant,
            })}
          >
            {t('shared.emptyBody', { email: 'teammate@docollab.dev' })}
          </Typography>
          <Button
            component={RouterLink}
            to="/"
            variant="contained"
            startIcon={<Icon name="arrow_back" size={18} />}
            sx={{ mt: 2.5 }}
          >
            {t('shared.backToDocuments')}
          </Button>
        </Card>
      )}

      {!isPending && !isError && shared.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(260px, 1fr))' },
            gap: 2,
          }}
        >
          {shared.map((document) => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </Box>
      )}
    </Box>
  );
}
