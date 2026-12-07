import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  Chip,
  InputAdornment,
  Skeleton,
  TextField,
  Typography,
} from '@mui/material';
import { Icon } from '../../components/Icon';
import { useI18n } from '../../i18n/I18nProvider';
import { useCreateDocumentAction } from './useCreateDocumentAction';
import { useDocuments } from './queries';
import { DocumentCard } from './DocumentCard';

type SortMode = 'updated' | 'title';

export function DocumentsPage() {
  const { data, isPending, isError, error, refetch, isRefetching } = useDocuments();
  const { createDocument, isCreating } = useCreateDocumentAction();
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortMode>('updated');

  const documents = useMemo(() => {
    const list = data ?? [];
    const needle = search.trim().toLowerCase();
    const filtered = needle
      ? list.filter((document) => document.title.toLowerCase().includes(needle))
      : list;
    return [...filtered].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [data, search, sort]);

  return (
    <Box className="md-fade-in">
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          flexWrap: 'wrap',
          mb: { xs: 2.5, sm: 3 },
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
            {t('docs.title')}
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
            {t('docs.subtitle')}
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Icon name="add" size={20} />}
          onClick={() => void createDocument()}
          disabled={isCreating}
          sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
        >
          {t('docs.new')}
        </Button>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexWrap: 'wrap',
          mb: 2.5,
        }}
      >
        <TextField
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('docs.searchPlaceholder')}
          size="small"
          aria-label={t('docs.searchAria')}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Icon name="search" size={20} />
              </InputAdornment>
            ),
          }}
          sx={{ flex: 1, minWidth: 200, maxWidth: 360 }}
        />
        <Box sx={{ display: 'flex', gap: 1 }} role="group" aria-label={t('docs.sortGroup')}>
          <Chip
            label={t('docs.sortUpdated')}
            clickable
            onClick={() => setSort('updated')}
            color={sort === 'updated' ? 'primary' : 'default'}
            variant={sort === 'updated' ? 'filled' : 'outlined'}
            aria-pressed={sort === 'updated'}
          />
          <Chip
            label={t('docs.sortTitle')}
            clickable
            onClick={() => setSort('title')}
            color={sort === 'title' ? 'primary' : 'default'}
            variant={sort === 'title' ? 'filled' : 'outlined'}
            aria-pressed={sort === 'title'}
          />
        </Box>
      </Box>

      {isPending && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(260px, 1fr))' },
            gap: 2,
          }}
          aria-label={t('docs.loadingAria')}
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} sx={{ p: 2.5, minHeight: 188 }}>
              <Box sx={{ display: 'flex', gap: 1.5 }}>
                <Skeleton variant="rounded" width={44} height={44} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="85%" />
                  <Skeleton variant="text" width="55%" />
                </Box>
              </Box>
              <Skeleton variant="text" width="40%" sx={{ mt: 4 }} />
            </Card>
          ))}
        </Box>
      )}

      {isError && (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Icon name="cloud_off" size={40} />
          <Typography
            component="h2"
            sx={(theme) => ({
              mt: 1.5,
              fontSize: 18,
              fontWeight: 500,
              color: theme.md.color.onSurface,
            })}
          >
            {t('docs.loadErrorTitle')}
          </Typography>
          <Typography
            sx={(theme) => ({
              mt: 0.5,
              fontSize: 13,
              color: theme.md.color.onSurfaceVariant,
            })}
          >
            {error instanceof Error ? error.message : t('common.somethingWrong')}
          </Typography>
          <Button
            variant="outlined"
            onClick={() => void refetch()}
            disabled={isRefetching}
            sx={{ mt: 2 }}
          >
            {t('common.tryAgain')}
          </Button>
        </Card>
      )}

      {!isPending && !isError && documents.length === 0 && (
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
            <Icon name={search ? 'search_off' : 'note_add'} size={30} />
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
            {search ? t('docs.noMatches') : t('docs.emptyTitle')}
          </Typography>
          <Typography
            sx={(theme) => ({
              mt: 1,
              mx: 'auto',
              maxWidth: 420,
              fontSize: 14,
              lineHeight: '22px',
              color: theme.md.color.onSurfaceVariant,
            })}
          >
            {search
              ? t('docs.noMatchesBody', { query: search.trim() })
              : t('docs.emptyBody')}
          </Typography>
          {search ? (
            <Button variant="text" onClick={() => setSearch('')} sx={{ mt: 2 }}>
              {t('docs.clearSearch')}
            </Button>
          ) : (
            <Button
              variant="contained"
              startIcon={<Icon name="add" size={20} />}
              onClick={() => void createDocument()}
              disabled={isCreating}
              sx={{ mt: 2 }}
            >
              {t('docs.new')}
            </Button>
          )}
        </Card>
      )}

      {!isPending && !isError && documents.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(260px, 1fr))' },
            gap: 2,
          }}
        >
          {documents.map((document) => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </Box>
      )}

      {!isPending && !isError && !search && (
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <Button component={RouterLink} to="/shared" variant="text" size="small">
            {t('docs.lookingForShared')}
          </Button>
        </Box>
      )}
    </Box>
  );
}
