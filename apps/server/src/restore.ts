import * as Y from 'yjs';
import { setPendingRevisionLabel, type CollabServer } from './collab.js';
import { docTextStats } from './text.js';
import { collabNameFor, type DocumentRecord, type DocumentStore, type RevisionRecord } from './store.js';

type XmlNode = Y.XmlElement | Y.XmlText | Y.XmlHook;
type ClonedNode = Y.XmlElement | Y.XmlText;

function cloneNode(node: XmlNode): ClonedNode | null {
  if (node instanceof Y.XmlText) {
    const text = new Y.XmlText();
    let offset = 0;
    for (const op of node.toDelta()) {
      if (typeof op.insert === 'string') {
        text.insert(offset, op.insert, op.attributes as Record<string, unknown> | undefined);
        offset += op.insert.length;
      }
    }
    for (const [key, value] of Object.entries(node.getAttributes())) {
      if (value !== undefined) text.setAttribute(key, value);
    }
    return text;
  }

  if (node instanceof Y.XmlHook) return null;

  const element = new Y.XmlElement(node.nodeName ?? 'paragraph');
  for (const [key, value] of Object.entries(node.getAttributes())) {
    if (value !== undefined) element.setAttribute(key, value);
  }
  const children = node
    .toArray()
    .map(cloneNode)
    .filter((child): child is ClonedNode => child !== null);
  element.insert(0, children);
  return element;
}

/**
 * Replaces the live document with the contents of a saved revision. Connected
 * clients receive the resulting Yjs update through the normal Hocuspocus flow.
 */
export async function restoreRevision(
  collab: CollabServer,
  store: DocumentStore,
  record: DocumentRecord,
  revision: RevisionRecord,
  author: { id: string; name: string } = { id: record.ownerId, name: record.ownerName },
): Promise<void> {
  const source = new Y.Doc();
  Y.applyUpdate(source, revision.snapshot, 'docollab:restore');
  const nodes = source
    .getXmlFragment('default')
    .toArray()
    .map(cloneNode)
    .filter((node): node is ClonedNode => node !== null);

  const label = `Restored “${revision.label}”`;
  const startedAt = Date.now();
  setPendingRevisionLabel(record.id, label);

  const connection = await collab.openDirectConnection(collabNameFor(record.id), {
    source: `restore:${revision.id}`,
  });

  try {
    await connection.transact((document) => {
      const fragment = document.getXmlFragment('default');
      fragment.delete(0, fragment.length);
      if (nodes.length > 0) fragment.insert(0, nodes);
    });

    const document = connection.document;
    if (!document) throw new Error('Could not open the document for restore');

    const update = Y.encodeStateAsUpdate(document);
    await store.setSnapshot(record.id, update);
    await store.touch(record.id);

    // Hocuspocus usually persists the restored state immediately and picks
    // up the pending label. Create the revision ourselves only if it did not.
    const [latest] = await store.listRevisions(record.id, 1);
    if (!latest || latest.createdAt.getTime() < startedAt) {
      const { wordCount, characterCount } = docTextStats(document);
      await store.createRevision(record.id, update, {
        label,
        authorId: author.id,
        authorName: author.name,
        wordCount,
        characterCount,
      });
    }
  } finally {
    await connection.disconnect();
  }
}
