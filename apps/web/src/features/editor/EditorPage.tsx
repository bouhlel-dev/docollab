import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  LinearProgress,
  Skeleton,
  Typography,
} from '@mui/material';
import { EditorContent } from '@tiptap/react';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import type { DocumentDetail } from '@docollab/shared';
import { ApiError } from '../../lib/api';
import { cacheDocumentDetail, readCachedDocument } from '../../lib/documentCache';
import { useOnlineStatus } from '../../lib/useOnlineStatus';
import { countCharacters, countWords } from '../../lib/words';
import { useSnackbar } from '../../components/SnackbarProvider';
import { Icon } from '../../components/Icon';
import { AppIconButton } from '../../components/AppIconButton';
import { useColorMode } from '../../app/theme';
import { useI18n } from '../../i18n/I18nProvider';
import { useAuth } from '../auth/AuthProvider';
import { useIdentity } from '../identity/IdentityProvider';
import { SettingsDialog } from '../settings/SettingsDialog';
import { useDocument, useRenameDocument } from '../docs/queries';
import { ShareDialog } from '../docs/ShareDialog';
import { VersionHistoryDialog } from '../docs/VersionHistoryDialog';
import { usePresence } from '../presence/usePresence';
import { EditorAppBar } from './EditorAppBar';
import { EditorToolbar } from './EditorToolbar';
import { useCollabSession, type ConnectionStatus } from './useCollabSession';
import { useCollaborativeEditor } from './useCollaborativeEditor';

interface EditorViewProps {
  document: DocumentDetail;
  provider: HocuspocusProvider;
  status: ConnectionStatus;
  synced: boolean;
  sessionError: string | null;
  shareToken?: string;
  readOnly: boolean;
  canManage: boolean;
  offline: boolean;
}

function EditorLoading({
  document,
  status,
  error,
}: {
  document: DocumentDetail;
  status: ConnectionStatus;
  error: string | null;
}) {
  const { t } = useI18n();
  return (
    <Box className="editor-root">
      <Box
        component="header"
        sx={(theme) => ({
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: { xs: 1, sm: 2 },
          minHeight: 64,
          backgroundColor: theme.md.color.surface,
          borderBottom: `1px solid ${theme.md.color.outlineVariant}`,
        })}
      >
        <AppIconButton icon="arrow_back" label={t('editor.back')} disabled />
        <Typography
          sx={(theme) => ({
            flex: 1,
            minWidth: 0,
            px: 1,
            fontSize: 18,
            fontWeight: 500,
            color: theme.md.color.onSurface,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          })}
        >
          {document.title}
        </Typography>
        <Typography
          role="status"
          aria-live="polite"
          sx={(theme) => ({ fontSize: 12, color: theme.md.color.onSurfaceVariant })}
        >
          {error
            ? t('editor.statusUnavailable')
            : status === 'disconnected'
              ? t('editor.statusReconnecting')
              : t('editor.statusConnecting')}
        </Typography>
      </Box>
      <LinearProgress
        aria-label={t('editor.opening')}
        sx={{ height: 3, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
      />
      <Box className="editor-scroll md-scroll" sx={{ display: 'flex', justifyContent: 'center' }}>
        <Box className="editor-stage" sx={{ width: '100%' }}>
          <Box className="doc-paper">
            <Skeleton variant="text" width="55%" height={38} />
            <Skeleton variant="text" width="92%" sx={{ mt: 2 }} />
            <Skeleton variant="text" width="88%" />
            <Skeleton variant="text" width="76%" />
            <Skeleton variant="text" width="90%" sx={{ mt: 3 }} />
            <Skeleton variant="text" width="64%" />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function CollaborativeEditorView({
  document,
  provider,
  status,
  synced,
  sessionError,
  shareToken,
  readOnly,
  canManage,
  offline,
}: EditorViewProps) {
  const navigate = useNavigate();
  const { identity } = useIdentity();
  const { mode } = useColorMode();
  const { notify } = useSnackbar();
  const { t, tp, formatNumber } = useI18n();
  const rename = useRenameDocument();
  const collaborators = usePresence(provider);
  const editor = useCollaborativeEditor({
    provider,
    identity,
    mode,
    role: document.role,
    readOnly,
  });

  const [title, setTitle] = useState(document.title);
  const [shareOpen, setShareOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    setTitle(document.title);
  }, [document.id, document.title]);

  const commitTitle = () => {
    if (readOnly || offline) {
      setTitle(document.title);
      return;
    }
    const next = title.trim();
    if (!next) {
      setTitle(document.title);
      return;
    }
    if (next === document.title) return;

    rename.mutate(
      { id: document.id, title: next },
      {
        onError: (error) => {
          setTitle(document.title);
          notify(error instanceof ApiError ? error.message : t('editor.titleSaveFailed'));
        },
      },
    );
  };

  const text = editor?.getText() ?? '';
  const words = countWords(text);
  const characters = countCharacters(text);
  const selfClientId = provider.awareness?.clientID ?? null;

  return (
    <Box className="editor-root">
      <a className="skip-link" href="#document-content">
        {t('editor.skip')}
      </a>
      <EditorAppBar
        title={title}
        onTitleChange={setTitle}
        onTitleCommit={commitTitle}
        status={status}
        synced={synced}
        error={sessionError}
        collaborators={collaborators}
        selfClientId={selfClientId}
        onShare={() => setShareOpen(true)}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        readOnly={readOnly}
        canManage={canManage}
        offline={offline}
      />

      <EditorToolbar editor={editor} disabled={readOnly} />

      {offline && !sessionError && (
        <Box
          role="status"
          aria-live="polite"
          sx={(theme) => ({
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            px: { xs: 2, sm: 3 },
            py: 1,
            flexShrink: 0,
            backgroundColor: theme.md.color.tertiaryContainer,
            color: theme.md.color.onTertiaryContainer,
            fontFamily: 'var(--md-sys-typescale-body-small-font)',
            fontSize: 13,
            lineHeight: '18px',
          })}
        >
          <Icon name="cloud_off" size={18} />
          <span>{t('editor.offlineBanner')}</span>
        </Box>
      )}

      {readOnly && !sessionError && (
        <Alert
          severity="info"
          variant="outlined"
          sx={{ mx: 2, mt: 2 }}
          icon={<Icon name="visibility" size={20} />}
        >
          {t('editor.readOnlyBanner')}
        </Alert>
      )}

      {sessionError && (
        <Alert
          severity="error"
          variant="outlined"
          sx={{ mx: 2, mt: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => navigate('/')}>
              {t('editor.sessionBack')}
            </Button>
          }
        >
          {sessionError}
        </Alert>
      )}

      <Box className="editor-scroll md-scroll" id="document-content" tabIndex={-1}>
        <Box className="editor-stage">
          <Box className="doc-paper">
            {editor ? <EditorContent editor={editor} /> : null}
          </Box>

          <Box className="editor-status">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Box component="span" aria-live="off">
                {tp('editor.word', words)}
              </Box>
              <Box component="span" aria-hidden="true">
                ·
              </Box>
              <Box component="span">
                {t('editor.characters', { count: formatNumber(characters) })}
              </Box>
              {readOnly && (
                <>
                  <Box component="span" aria-hidden="true">
                    ·
                  </Box>
                  <Box component="span">{t('editor.viewOnly')}</Box>
                </>
              )}
            </Box>
            <Box
              sx={{
                display: { xs: 'none', sm: 'flex' },
                alignItems: 'center',
                gap: 0.75,
              }}
            >
              <Icon name={offline ? 'offline_pin' : document.persisted ? 'database' : 'memory'} size={16} />
              {offline
                ? t('editor.savedDevice')
                : document.persisted
                  ? t('editor.savedPostgres')
                  : t('editor.inMemory')}
            </Box>
          </Box>
        </Box>
      </Box>

      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} document={document} />
      <VersionHistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        documentId={document.id}
        persisted={document.persisted}
        shareToken={shareToken}
        canRestore={canManage}
      />
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </Box>
  );
}

function DocumentEditor({
  document,
  shareToken,
  viewerKey,
  offline,
}: {
  document: DocumentDetail;
  shareToken?: string;
  viewerKey: string;
  offline: boolean;
}) {
  const session = useCollabSession(document.collabDocument, shareToken, viewerKey);
  const { provider } = session;
  const readOnly = document.role === 'viewer';
  const canManage = document.role === 'owner' || document.role === 'editor';

  // Wait for either the server sync or the local IndexedDB copy before showing
  // the editor, so an offline reload does not flash an empty document.
  if (!provider || !(session.localReady || session.synced)) {
    return <EditorLoading document={document} status={session.status} error={session.error} />;
  }

  return (
    <CollaborativeEditorView
      document={document}
      provider={provider}
      status={session.status}
      synced={session.synced}
      sessionError={session.error}
      shareToken={shareToken}
      readOnly={readOnly}
      canManage={canManage}
      offline={offline}
    />
  );
}

export function EditorPage() {
  const { documentId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const shareToken = searchParams.get('share') ?? undefined;
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();
  const { identity } = useIdentity();
  const online = useOnlineStatus();
  const viewerKey = identity.id;
  const query = useDocument(documentId, shareToken);

  // Remember metadata (title, role, collab id) so the editor can mount from
  // cache when the API is unreachable.
  useEffect(() => {
    if (query.data) cacheDocumentDetail(query.data, viewerKey);
  }, [query.data, viewerKey]);

  // Keep the editor in offline mode until the API answers again. A refetch
  // briefly clears React Query's error state, which must not drop the cached
  // document back to a loading skeleton.
  const [serverUnreachable, setServerUnreachable] = useState(false);

  useEffect(() => {
    if (query.isSuccess) {
      setServerUnreachable(false);
      return;
    }
    if (!query.isError) return;
    const error = query.error;
    if (error instanceof ApiError && (error.status === 0 || error.status >= 500)) {
      setServerUnreachable(true);
    }
  }, [query.isSuccess, query.isError, query.error]);

  // React Query retries are paused while the browser is offline; refresh once
  // when the network returns. Compare against the previous value so being
  // online the whole time does not start a refetch loop while the API is down.
  const wasOnline = useRef(online);
  useEffect(() => {
    if (online && !wasOnline.current && query.isError) void query.refetch();
    wasOnline.current = online;
  }, [online, query.isError, query.refetch]);

  // While the API is unreachable, poll quietly so the editor returns to online
  // mode on its own when the server comes back.
  useEffect(() => {
    if (!serverUnreachable) return;
    const timer = window.setInterval(() => void query.refetch(), 8_000);
    return () => window.clearInterval(timer);
  }, [serverUnreachable, query.refetch]);

  const cached = documentId ? readCachedDocument(viewerKey, documentId) : null;
  // Status 0 is a DNS/connection failure; 5xx usually means the API or a dev
  // proxy is down. Both should fall back to the local copy, while 401/403/404
  // must still surface as real access errors.
  const offline = !online || serverUnreachable;
  const detail = query.data ?? (offline && cached ? cached.detail : undefined);

  if (!detail) {
    if (query.isPending) {
      return (
        <Box className="editor-root" sx={{ alignItems: 'center', justifyContent: 'center' }}>
          <LinearProgress sx={{ width: '60%', maxWidth: 420 }} aria-label={t('editor.loading')} />
        </Box>
      );
    }

    const apiError = query.error instanceof ApiError ? query.error : null;
    const notFound = apiError?.status === 404;
    const needsSignIn = apiError?.status === 401 && !isAuthenticated;
    const offlineWithoutCache = offline;

    return (
      <Box
        className="editor-root"
        sx={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', px: 3 }}
      >
        <Box sx={{ maxWidth: 440 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <Icon
              name={
                offlineWithoutCache ? 'cloud_off' : needsSignIn ? 'lock' : notFound ? 'search_off' : 'error'
              }
              size={48}
            />
          </Box>
          <Typography
            component="h1"
            sx={(theme) => ({
              fontSize: 24,
              lineHeight: '32px',
              fontWeight: 500,
              color: theme.md.color.onSurface,
              mb: 1,
            })}
          >
            {offlineWithoutCache
              ? t('editor.offlineTitle')
              : needsSignIn
                ? t('editor.signInTitle')
                : notFound
                  ? t('editor.notFoundTitle')
                  : t('editor.openErrorTitle')}
          </Typography>
          <Typography
            sx={(theme) => ({
              fontSize: 14,
              lineHeight: '22px',
              color: theme.md.color.onSurfaceVariant,
              mb: 3,
            })}
          >
            {offlineWithoutCache
              ? t('editor.offlineBody')
              : needsSignIn
                ? t('editor.signInBody')
                : notFound
                  ? t('editor.notFoundBody')
                  : t('editor.openErrorBody')}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
            {needsSignIn ? (
              <Button
                component={RouterLink}
                to="/signin"
                state={{ from: `/doc/${documentId}${shareToken ? `?share=${shareToken}` : ''}` }}
                variant="contained"
              >
                {t('auth.signIn')}
              </Button>
            ) : (
              <Button component={RouterLink} to="/" variant="contained">
                {t('editor.backToDocuments')}
              </Button>
            )}
            {!notFound && !needsSignIn && !offlineWithoutCache && (
              <Button variant="outlined" onClick={() => void query.refetch()}>
                {t('common.tryAgain')}
              </Button>
            )}
          </Box>
        </Box>
      </Box>
    );
  }

  return (
    <DocumentEditor
      key={detail.id}
      document={detail}
      shareToken={shareToken}
      viewerKey={viewerKey}
      offline={offline}
    />
  );
}
