import { useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import { HocuspocusProvider } from '@hocuspocus/provider';
import { useI18n } from '../../i18n/I18nProvider';
import { collabUrl } from '../../lib/collab';
import { attachOfflineStore, type OfflineStore } from './offline';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export interface CollabSession {
  provider: HocuspocusProvider | null;
  /** Shared document, available before the socket finishes connecting. */
  ydoc: Y.Doc;
  status: ConnectionStatus;
  synced: boolean;
  /** True once the local IndexedDB copy has been read into the document. */
  localReady: boolean;
  error: string | null;
}

/** Never keep the editor on a loading skeleton because storage hung. */
const LOCAL_LOAD_FALLBACK_MS = 1_500;

/**
 * Owns the Yjs document, its IndexedDB mirror, and the Hocuspocus provider. The
 * offline store is attached before the socket so cached edits load even when
 * the server cannot be reached; both write to the same CRDT, so reconnecting
 * merges local and remote changes without a bespoke queue.
 */
export function useCollabSession(
  documentName: string,
  shareToken?: string,
  viewerKey?: string,
): CollabSession {
  const [ydoc] = useState(() => new Y.Doc());
  const [provider, setProvider] = useState<HocuspocusProvider | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [synced, setSynced] = useState(false);
  const [localReady, setLocalReady] = useState(!viewerKey);
  const [error, setError] = useState<string | null>(null);

  // Read the translation through a ref so changing the interface language does
  // not tear down and recreate the WebSocket session.
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    let cancelled = false;
    let store: OfflineStore | null = null;
    let fallbackTimer: number | undefined;

    setError(null);
    setSynced(false);
    setStatus('connecting');
    setLocalReady(!viewerKey);

    if (viewerKey) {
      try {
        store = attachOfflineStore(ydoc, viewerKey, documentName);
        store.whenLoaded
          .then(() => {
            if (!cancelled) setLocalReady(true);
          })
          .catch(() => {
            if (!cancelled) setLocalReady(true);
          });
        // IndexedDB can be unavailable (private mode, blocked storage). Do not
        // let that trap the editor on a skeleton forever.
        fallbackTimer = window.setTimeout(() => {
          if (!cancelled) setLocalReady(true);
        }, LOCAL_LOAD_FALLBACK_MS);
      } catch {
        setLocalReady(true);
      }
    }

    const instance = new HocuspocusProvider({
      url: collabUrl(),
      name: documentName,
      document: ydoc,
      // Share links use the token; signed-in sessions authenticate via cookie.
      token: shareToken || 'session',
      quiet: true,
      onStatus: ({ status: next }) => {
        setStatus(next as ConnectionStatus);
        if (next !== 'connected') setSynced(false);
      },
      onSynced: ({ state }) => setSynced(state),
      onAuthenticationFailed: ({ reason }) => {
        setError(reason || tRef.current('editor.notAvailable'));
      },
    });

    setProvider(instance);

    return () => {
      cancelled = true;
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      store?.destroy();
      setProvider(null);
      instance.destroy();
    };
  }, [documentName, shareToken, viewerKey, ydoc]);

  return { provider, ydoc, status, synced, localReady, error };
}
