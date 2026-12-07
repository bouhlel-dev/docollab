import { Hocuspocus } from '@hocuspocus/server';
import type { Extension } from '@hocuspocus/server';
import * as Y from 'yjs';
import type { Logger } from 'pino';
import type { DocumentRole } from '@docollab/shared';
import { config } from './config.js';
import { parseCookieHeader, SESSION_COOKIE, userForSessionToken } from './auth.js';
import { docTextStats } from './text.js';
import { trackWsConnect, trackWsDisconnect } from './metrics.js';
import type { DocumentStore } from './store.js';

interface CollabOptions {
  store: DocumentStore;
  logger: Logger;
  /** Cross-instance extensions (currently Redis scaling). */
  extensions?: Extension[];
}

export type CollabServer = Hocuspocus;

const REVISION_MIN_INTERVAL_MS = 15_000;

interface RevisionAuthor {
  id: string;
  name: string;
}

/** Labels supplied by explicit actions (e.g. restore) take over the next automatic save. */
const pendingRevisionLabels = new Map<string, string>();

/** Last editor seen on each document, used to attribute automatic revisions. */
const lastAuthors = new Map<string, RevisionAuthor>();

export function setPendingRevisionLabel(documentId: string, label: string): void {
  pendingRevisionLabels.set(documentId, label);
}

function starterParagraphs(title: string): Y.XmlElement[] {
  return [
    paragraph(`“${title}” is live. Everything you type syncs to everyone who opens this document.`),
    paragraph(
      'Open this link in a second tab or another browser to see presence, live cursors, and conflict-free merging in action.',
    ),
  ];
}

export function createCollabServer({ store, logger, extensions }: CollabOptions): CollabServer {
  return new Hocuspocus({
    name: 'docollab',
    quiet: true,
    stopOnSignals: false,
    debounce: 1000,
    maxDebounce: 5000,
    timeout: 30000,
    ...(extensions && extensions.length > 0 ? { extensions } : {}),

    async onAuthenticate({
      documentName,
      socketId,
      token,
      requestHeaders,
      connection,
    }) {
      const record = await store.getByCollabName(documentName);
      if (!record) {
        logger.warn({ documentName, socketId }, 'rejected unknown document');
        throw new Error('Document not found');
      }

      const cookieToken = parseCookieHeader(requestHeaders.cookie)[SESSION_COOKIE];
      const user = cookieToken ? await userForSessionToken(store, cookieToken) : null;
      const shareToken = token && token !== 'session' ? token : undefined;
      const access = await store.resolveAccess(record.id, {
        userId: user?.id,
        shareToken,
      });

      if (!access) {
        logger.warn({ documentName, socketId }, 'rejected unauthorized client');
        throw new Error('You do not have access to this document.');
      }

      // Server-enforced read-only connection for viewers.
      connection.readOnly = access.role === 'viewer';

      logger.info(
        { documentName, socketId, role: access.role, via: access.via },
        'collab client authenticated',
      );

      return {
        documentId: record.id,
        role: access.role,
        userId: user?.id ?? null,
        userName: user?.name ?? 'Guest',
      };
    },

    async onChange({ documentName, context }) {
      const ctx = context as
        | { userId?: string | null; userName?: string; role?: DocumentRole }
        | undefined;
      if (!ctx?.userId || !ctx.userName || ctx.role === 'viewer') return;
      lastAuthors.set(documentName, { id: ctx.userId, name: ctx.userName });
    },

    async onLoadDocument({ document, documentName }) {
      const record = await store.getByCollabName(documentName);
      if (!record) return document;
      const author = lastAuthors.get(documentName) ?? {
        id: record.ownerId,
        name: record.ownerName,
      };
      const snapshot = await store.getSnapshot(record.id);
      if (snapshot) {
        Y.applyUpdate(document, snapshot, 'docollab:snapshot');
        const revisions = await store.listRevisions(record.id, 1);
        if (revisions.length === 0) {
          await maybeCreateRevision(store, record.id, document, snapshot, author, 'Initial version');
        }
        return document;
      }

      // First open of a document without a stored snapshot: write starter
      // content so the editor is never blank on first load.
      const fragment = document.getXmlFragment('default');
      if (fragment.length === 0) {
        fragment.insert(0, starterParagraphs(record.title));
        const update = Y.encodeStateAsUpdate(document);
        await store.setSnapshot(record.id, update);
        await maybeCreateRevision(store, record.id, document, update, author, 'Initial version');
      }
      return document;
    },

    async onStoreDocument({ document, documentName }) {
      const record = await store.getByCollabName(documentName);
      if (!record) return;
      const author = lastAuthors.get(documentName) ?? {
        id: record.ownerId,
        name: record.ownerName,
      };
      const update = Y.encodeStateAsUpdate(document);
      await store.setSnapshot(record.id, update);
      await store.touch(record.id);
      await maybeCreateRevision(store, record.id, document, update, author);
      logger.debug({ documentName, bytes: update.byteLength }, 'stored document snapshot');
    },

    async onConnect({ documentName, socketId }) {
      trackWsConnect();
      logger.info({ documentName, socketId }, 'collab client connected');
    },

    async onDisconnect({ documentName, socketId }) {
      trackWsDisconnect();
      logger.info({ documentName, socketId }, 'collab client disconnected');
    },
  });
}

function paragraph(text: string): Y.XmlElement {
  const element = new Y.XmlElement('paragraph');
  const content = new Y.XmlText();
  content.insert(0, text);
  element.insert(0, [content]);
  return element;
}

async function maybeCreateRevision(
  store: DocumentStore,
  documentId: string,
  document: Y.Doc,
  update: Uint8Array,
  author: RevisionAuthor,
  forceLabel?: string,
): Promise<void> {
  const recent = await store.listRevisions(documentId, 1);
  const latest = recent[0];
  const now = Date.now();
  const pendingLabel = pendingRevisionLabels.get(documentId);
  if (pendingLabel) pendingRevisionLabels.delete(documentId);

  if (
    !forceLabel &&
    !pendingLabel &&
    latest &&
    now - latest.createdAt.getTime() < REVISION_MIN_INTERVAL_MS
  ) {
    return;
  }

  const { wordCount, characterCount, preview } = docTextStats(document);
  const label =
    forceLabel ??
    pendingLabel ??
    (preview ? `Saved ${new Date().toLocaleTimeString()}` : 'Empty document');
  const revision = await store.createRevision(documentId, update, {
    label,
    authorId: author.id,
    authorName: author.name,
    wordCount,
    characterCount,
  });

  // Keep storage bounded.
  await store.pruneRevisions(documentId, config.VERSION_HISTORY_LIMIT);

  void revision;
}

/**
 * Writes editor-compatible Yjs content into a brand new document. The initial
 * state is also captured so it survives restart/reload.
 */
export async function seedDocumentContent(
  collab: CollabServer,
  documentName: string,
  documentId: string,
  title: string,
  store: DocumentStore,
): Promise<void> {
  const connection = await collab.openDirectConnection(documentName, { source: 'seed' });
  try {
    await connection.transact((document) => {
      const fragment = document.getXmlFragment('default');
      if (fragment.length > 0) return;
      fragment.insert(0, starterParagraphs(title));
    });
    if (connection.document) {
      const update = Y.encodeStateAsUpdate(connection.document);
      await store.setSnapshot(documentId, update);
      const record = await store.get(documentId);
      await maybeCreateRevision(
        store,
        documentId,
        connection.document,
        update,
        { id: record?.ownerId ?? 'system', name: record?.ownerName ?? 'Docollab' },
        'Initial version',
      );
    }
  } finally {
    await connection.disconnect();
  }
}
