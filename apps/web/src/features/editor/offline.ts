import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import { clearViewerDocumentCache } from '../../lib/documentCache';

/**
 * Offline storage is versioned separately from the cache format so a future
 * schema change can ignore old databases instead of failing to parse them.
 */
const DB_PREFIX = 'docollab-offline-v1';

export function offlineDatabaseName(viewerKey: string, documentName: string): string {
  return `${DB_PREFIX}:${viewerKey}:${documentName}`;
}

export interface OfflineStore {
  /** Resolves once the local database has been read into the Yjs document. */
  whenLoaded: Promise<void>;
  destroy: () => void;
}

/**
 * Mirrors every Yjs update into IndexedDB. Hocuspocus keeps running on the same
 * document, so edits made while offline are already represented as CRDT
 * updates and merge automatically on reconnect — no custom queue is needed.
 */
export function attachOfflineStore(
  document: Y.Doc,
  viewerKey: string,
  documentName: string,
): OfflineStore {
  const persistence = new IndexeddbPersistence(
    offlineDatabaseName(viewerKey, documentName),
    document,
  );

  return {
    whenLoaded: persistence.whenSynced.then(() => undefined),
    destroy: () => {
      void persistence.destroy();
    },
  };
}

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

/**
 * Removes all local copies for a viewer. Called on sign-out so a shared browser
 * does not keep another account's document bodies around.
 */
export async function clearOfflineData(viewerKey: string): Promise<void> {
  if (!viewerKey) return;
  clearViewerDocumentCache(viewerKey);

  if (typeof indexedDB === 'undefined') return;
  if (typeof indexedDB.databases !== 'function') return;

  const prefix = `${DB_PREFIX}:${viewerKey}:`;
  try {
    const databases = await indexedDB.databases();
    const names = databases
      .map((database) => database.name)
      .filter((name): name is string => Boolean(name && name.startsWith(prefix)));
    await Promise.all(names.map(deleteDatabase));
  } catch {
    /* listing databases is not supported or blocked — best effort */
  }
}
