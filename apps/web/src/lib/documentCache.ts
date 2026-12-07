import type { DocumentDetail } from '@docollab/shared';

/**
 * A small metadata cache so documents can be reopened while the API is not
 * reachable. The document body itself lives in IndexedDB (see `offline.ts`);
 * this only stores the title, role, and collaboration id needed to mount the
 * editor offline.
 *
 * Entries are scoped per viewer so one account's cached copy is not shown to
 * another account or guest using the same browser.
 */

const STORAGE_KEY = 'docollab.document-cache.v1';
const MAX_ENTRIES = 50;

export interface CachedDocument {
  detail: DocumentDetail;
  savedAt: number;
}

type Cache = Record<string, CachedDocument>;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readCache(): Cache {
  const store = storage();
  if (!store) return {};
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Cache;
  } catch {
    return {};
  }
}

function writeCache(cache: Cache): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    /* quota exceeded or storage disabled — offline metadata is best effort */
  }
}

function entryKey(viewerKey: string, documentId: string): string {
  return `${viewerKey}:${documentId}`;
}

export function cacheDocumentDetail(document: DocumentDetail, viewerKey: string): void {
  if (!viewerKey) return;
  const cache = readCache();
  cache[entryKey(viewerKey, document.id)] = { detail: document, savedAt: Date.now() };

  const entries = Object.entries(cache).sort(([, a], [, b]) => b.savedAt - a.savedAt);
  const pruned = Object.fromEntries(entries.slice(0, MAX_ENTRIES));
  writeCache(pruned);
}

export function readCachedDocument(
  viewerKey: string,
  documentId: string,
): CachedDocument | null {
  if (!viewerKey) return null;
  const cached = readCache()[entryKey(viewerKey, documentId)];
  if (!cached || cached.detail.id !== documentId) return null;
  return cached;
}

export function clearViewerDocumentCache(viewerKey: string): void {
  if (!viewerKey) return;
  const cache = readCache();
  const prefix = `${viewerKey}:`;
  const kept = Object.fromEntries(
    Object.entries(cache).filter(([key]) => !key.startsWith(prefix)),
  );
  writeCache(kept);
}
