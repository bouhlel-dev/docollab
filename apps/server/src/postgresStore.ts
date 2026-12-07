import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import type { DocumentRole, ShareRole } from '@docollab/shared';
import type { Db } from './db.js';
import { hashPassword } from './passwords.js';
import {
  DEMO_NAME,
  DEMO_USER_ID,
  seedAccounts,
  seedMemberships,
} from './seed.js';
import {
  createShareToken,
  normalizeEmail,
  seedDocuments,
  type CreateDocumentInput,
  type CreateRevisionInput,
  type CreateUserInput,
  type DocumentAccess,
  type DocumentRecord,
  type DocumentStore,
  type MemberRecord,
  type RevisionRecord,
  type SessionRecord,
  type SessionWithUser,
  type ShareLinkRecord,
  type UserRecord,
  type Viewer,
} from './store.js';

interface DocumentRow {
  id: string;
  title: string;
  owner_id: string;
  owner_name: string;
  snapshot: Buffer | null;
  created_at: Date;
  updated_at: Date;
}

interface AccessRow extends DocumentRow {
  role: DocumentRole;
  via: 'owner' | 'member';
}

interface RevisionRow {
  id: string;
  document_id: string;
  label: string;
  author_id: string;
  author_name: string;
  word_count: number;
  character_count: number;
  snapshot: Buffer;
  created_at: Date;
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: Date;
}

interface SessionRow {
  user_id: string;
  email: string;
  name: string;
  password_hash: string;
  user_created_at: Date;
  expires_at: Date;
}

interface MemberRow {
  document_id: string;
  user_id: string;
  name: string;
  email: string;
  role: ShareRole;
  created_at: Date;
}

interface ShareLinkRow {
  document_id: string;
  token: string;
  role: ShareRole;
  created_at: Date;
  updated_at: Date;
}

const DOCUMENT_COLUMNS = `
  id, title, owner_id, owner_name, snapshot, created_at, updated_at
`;

function toRecord(row: DocumentRow): DocumentRecord {
  return {
    id: row.id,
    title: row.title,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    snapshot: row.snapshot ? new Uint8Array(row.snapshot) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    persisted: true,
  };
}

function toRevision(row: RevisionRow): RevisionRecord {
  return {
    id: row.id,
    documentId: row.document_id,
    label: row.label,
    authorId: row.author_id,
    authorName: row.author_name,
    wordCount: row.word_count,
    characterCount: row.character_count,
    snapshot: new Uint8Array(row.snapshot),
    createdAt: row.created_at,
  };
}

function toUser(row: UserRow): UserRecord {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  };
}

function toMember(row: MemberRow): MemberRecord {
  return {
    documentId: row.document_id,
    userId: row.user_id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

function toShareLink(row: ShareLinkRow): ShareLinkRecord {
  return {
    documentId: row.document_id,
    token: row.token,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function roleRank(role: ShareRole): number {
  return role === 'editor' ? 2 : 1;
}

export class PostgresDocumentStore implements DocumentStore {
  readonly persisted = true;

  constructor(
    private readonly db: Db,
    private readonly logger: Logger,
  ) {}

  async init(): Promise<void> {
    for (const account of seedAccounts) {
      const existing = await this.db.query<{ id: string }>(
        `SELECT id FROM users WHERE id = $1`,
        [account.id],
      );
      if (existing.rows[0]) continue;
      await this.db.query(
        `
          INSERT INTO users (id, email, name, password_hash)
          VALUES ($1, $2, $3, $4)
        `,
        [
          account.id,
          normalizeEmail(account.email),
          account.name,
          await hashPassword(account.password),
        ],
      );
    }

    // Milestone 1 and 2 stored documents under a shared "guest" owner.
    await this.db.query(
      `UPDATE documents SET owner_id = $1, owner_name = $2 WHERE owner_id = 'guest'`,
      [DEMO_USER_ID, DEMO_NAME],
    );

    for (const seed of seedDocuments) {
      await this.db.query(
        `
          INSERT INTO documents (id, title, owner_id, owner_name, role, created_at, updated_at)
          VALUES ($1, $2, $3, $4, 'owner', $5, $6)
          ON CONFLICT (id) DO NOTHING
        `,
        [seed.id, seed.title, DEMO_USER_ID, DEMO_NAME, seed.createdAt, seed.updatedAt],
      );
    }

    for (const membership of seedMemberships) {
      await this.db.query(
        `
          INSERT INTO document_members (document_id, user_id, role)
          VALUES ($1, $2, $3)
          ON CONFLICT (document_id, user_id) DO NOTHING
        `,
        [membership.documentId, membership.userId, membership.role],
      );
    }

    await this.deleteExpiredSessions(new Date());
    this.logger.info('seeded postgres workspace');
  }

  async close(): Promise<void> {}

  // Users and sessions -------------------------------------------------------

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const { rows } = await this.db.query<UserRow>(
      `
        INSERT INTO users (id, email, name, password_hash)
        VALUES ($1, $2, $3, $4)
        RETURNING id, email, name, password_hash, created_at
      `,
      [input.id ?? randomUUID(), normalizeEmail(input.email), input.name, input.passwordHash],
    );
    const row = rows[0];
    if (!row) throw new Error('Failed to create user');
    return toUser(row);
  }

  async getUserByEmail(email: string): Promise<UserRecord | undefined> {
    const { rows } = await this.db.query<UserRow>(
      `SELECT id, email, name, password_hash, created_at FROM users WHERE lower(email) = $1`,
      [normalizeEmail(email)],
    );
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async getUserById(id: string): Promise<UserRecord | undefined> {
    const { rows } = await this.db.query<UserRow>(
      `SELECT id, email, name, password_hash, created_at FROM users WHERE id = $1`,
      [id],
    );
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async updateUserName(id: string, name: string): Promise<UserRecord | undefined> {
    const { rows } = await this.db.query<UserRow>(
      `
        UPDATE users SET name = $2 WHERE id = $1
        RETURNING id, email, name, password_hash, created_at
      `,
      [id, name],
    );
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async createSession(input: SessionRecord): Promise<void> {
    await this.db.query(
      `
        INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
        VALUES ($1, $2, $3, $4)
      `,
      [input.tokenHash, input.userId, input.createdAt, input.expiresAt],
    );
  }

  async getSession(tokenHash: string): Promise<SessionWithUser | undefined> {
    const { rows } = await this.db.query<SessionRow>(
      `
        SELECT u.id AS user_id, u.email, u.name, u.password_hash,
               u.created_at AS user_created_at, s.expires_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1
      `,
      [tokenHash],
    );
    const row = rows[0];
    if (!row) return undefined;
    return {
      expiresAt: row.expires_at,
      user: {
        id: row.user_id,
        email: row.email,
        name: row.name,
        passwordHash: row.password_hash,
        createdAt: row.user_created_at,
      },
    };
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.db.query(`DELETE FROM sessions WHERE token_hash = $1`, [tokenHash]);
  }

  async deleteExpiredSessions(now: Date): Promise<void> {
    await this.db.query(`DELETE FROM sessions WHERE expires_at <= $1`, [now]);
  }

  // Documents and access -----------------------------------------------------

  async countDocuments(): Promise<number> {
    const { rows } = await this.db.query<{ count: string }>(`SELECT count(*)::text AS count FROM documents`);
    return Number(rows[0]?.count ?? 0);
  }

  async listAccessible(userId: string): Promise<DocumentAccess[]> {
    const { rows } = await this.db.query<AccessRow>(
      `
        SELECT d.id, d.title, d.owner_id, d.owner_name, d.snapshot, d.created_at, d.updated_at,
               CASE WHEN d.owner_id = $1::text THEN 'owner' ELSE m.role END AS role,
               CASE WHEN d.owner_id = $1::text THEN 'owner' ELSE 'member' END AS via
        FROM documents d
        LEFT JOIN document_members m
          ON m.document_id = d.id AND m.user_id = $1::uuid
        WHERE d.owner_id = $1::text OR m.user_id = $1::uuid
        ORDER BY d.updated_at DESC
      `,
      [userId],
    );
    return rows.map((row) => ({
      document: toRecord(row),
      role: row.role,
      via: row.via,
      userId,
    }));
  }

  async resolveAccess(id: string, viewer: Viewer): Promise<DocumentAccess | undefined> {
    const document = await this.get(id);
    if (!document) return undefined;
    const userId = viewer.userId ?? null;

    if (userId && document.ownerId === userId) {
      return { document, role: 'owner', via: 'owner', userId };
    }

    let best: { role: ShareRole; via: 'member' | 'link' } | undefined;

    if (viewer.shareToken) {
      const { rows } = await this.db.query<{ role: ShareRole }>(
        `
          SELECT role FROM document_share_links
          WHERE document_id = $1 AND token = $2
        `,
        [id, viewer.shareToken],
      );
      const link = rows[0];
      if (link) best = { role: link.role, via: 'link' };
    }

    if (userId) {
      const { rows } = await this.db.query<{ role: ShareRole }>(
        `
          SELECT role FROM document_members
          WHERE document_id = $1 AND user_id = $2
        `,
        [id, userId],
      );
      const membership = rows[0];
      if (membership && (!best || roleRank(membership.role) > roleRank(best.role))) {
        best = { role: membership.role, via: 'member' };
      }
    }

    if (!best) return undefined;
    return { document, role: best.role, via: best.via, userId };
  }

  async get(id: string): Promise<DocumentRecord | undefined> {
    const { rows } = await this.db.query<DocumentRow>(
      `SELECT ${DOCUMENT_COLUMNS} FROM documents WHERE id = $1`,
      [id],
    );
    return rows[0] ? toRecord(rows[0]) : undefined;
  }

  async getByCollabName(documentName: string): Promise<DocumentRecord | undefined> {
    const id = documentName.startsWith('doc-') ? documentName.slice(4) : documentName;
    return this.get(id);
  }

  async create(input: CreateDocumentInput): Promise<DocumentRecord> {
    const { rows } = await this.db.query<DocumentRow>(
      `
        INSERT INTO documents (id, title, owner_id, owner_name, role)
        VALUES ($1, $2, $3, $4, 'owner')
        RETURNING ${DOCUMENT_COLUMNS}
      `,
      [
        randomUUID(),
        input.title?.trim() || 'Untitled document',
        input.ownerId,
        input.ownerName,
      ],
    );
    const row = rows[0];
    if (!row) throw new Error('Failed to create document');
    return toRecord(row);
  }

  async updateTitle(id: string, title: string): Promise<DocumentRecord | undefined> {
    const { rows } = await this.db.query<DocumentRow>(
      `
        UPDATE documents
        SET title = $2, updated_at = now()
        WHERE id = $1
        RETURNING ${DOCUMENT_COLUMNS}
      `,
      [id, title],
    );
    return rows[0] ? toRecord(rows[0]) : undefined;
  }

  async touch(id: string): Promise<void> {
    await this.db.query(`UPDATE documents SET updated_at = now() WHERE id = $1`, [id]);
  }

  async setSnapshot(id: string, update: Uint8Array): Promise<void> {
    await this.db.query(
      `UPDATE documents SET snapshot = $2, updated_at = now() WHERE id = $1`,
      [id, Buffer.from(update)],
    );
  }

  async getSnapshot(id: string): Promise<Uint8Array | null> {
    const { rows } = await this.db.query<{ snapshot: Buffer | null }>(
      `SELECT snapshot FROM documents WHERE id = $1`,
      [id],
    );
    const snapshot = rows[0]?.snapshot;
    return snapshot ? new Uint8Array(snapshot) : null;
  }

  // Sharing ------------------------------------------------------------------

  async listMembers(documentId: string): Promise<MemberRecord[]> {
    const { rows } = await this.db.query<MemberRow>(
      `
        SELECT m.document_id, m.user_id, u.name, u.email, m.role, m.created_at
        FROM document_members m
        JOIN users u ON u.id = m.user_id
        WHERE m.document_id = $1
        ORDER BY u.name ASC
      `,
      [documentId],
    );
    return rows.map(toMember);
  }

  async upsertMember(documentId: string, userId: string, role: ShareRole): Promise<void> {
    await this.db.query(
      `
        INSERT INTO document_members (document_id, user_id, role)
        VALUES ($1, $2, $3)
        ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role
      `,
      [documentId, userId, role],
    );
  }

  async removeMember(documentId: string, userId: string): Promise<void> {
    await this.db.query(
      `DELETE FROM document_members WHERE document_id = $1 AND user_id = $2`,
      [documentId, userId],
    );
  }

  async getShareLink(documentId: string): Promise<ShareLinkRecord | undefined> {
    const { rows } = await this.db.query<ShareLinkRow>(
      `
        SELECT document_id, token, role, created_at, updated_at
        FROM document_share_links
        WHERE document_id = $1
      `,
      [documentId],
    );
    return rows[0] ? toShareLink(rows[0]) : undefined;
  }

  async setShareLink(
    documentId: string,
    role: ShareRole | null,
  ): Promise<ShareLinkRecord | null> {
    if (!role) {
      await this.db.query(`DELETE FROM document_share_links WHERE document_id = $1`, [documentId]);
      return null;
    }
    const { rows } = await this.db.query<ShareLinkRow>(
      `
        INSERT INTO document_share_links (document_id, token, role)
        VALUES ($1, $2, $3)
        ON CONFLICT (document_id)
        DO UPDATE SET role = EXCLUDED.role, updated_at = now()
        RETURNING document_id, token, role, created_at, updated_at
      `,
      [documentId, createShareToken(), role],
    );
    const row = rows[0];
    if (!row) throw new Error('Failed to update share link');
    return toShareLink(row);
  }

  // Versions -----------------------------------------------------------------

  async listRevisions(id: string, limit: number): Promise<RevisionRecord[]> {
    const { rows } = await this.db.query<RevisionRow>(
      `
        SELECT id, document_id, label, author_id, author_name, word_count, character_count, snapshot, created_at
        FROM document_revisions
        WHERE document_id = $1
        ORDER BY created_at DESC
        LIMIT $2
      `,
      [id, limit],
    );
    return rows.map(toRevision);
  }

  async createRevision(
    id: string,
    update: Uint8Array,
    input: CreateRevisionInput,
  ): Promise<RevisionRecord> {
    const revision: RevisionRecord = {
      id: randomUUID(),
      documentId: id,
      ...input,
      createdAt: new Date(),
      snapshot: update,
    };
    await this.db.query(
      `
        INSERT INTO document_revisions
          (id, document_id, label, author_id, author_name, word_count, character_count, snapshot, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        revision.id,
        revision.documentId,
        revision.label,
        revision.authorId,
        revision.authorName,
        revision.wordCount,
        revision.characterCount,
        Buffer.from(revision.snapshot),
        revision.createdAt,
      ],
    );
    return revision;
  }

  async getRevision(id: string, revisionId: string): Promise<RevisionRecord | undefined> {
    const { rows } = await this.db.query<RevisionRow>(
      `
        SELECT id, document_id, label, author_id, author_name, word_count, character_count, snapshot, created_at
        FROM document_revisions
        WHERE document_id = $1 AND id = $2
      `,
      [id, revisionId],
    );
    return rows[0] ? toRevision(rows[0]) : undefined;
  }

  async pruneRevisions(documentId: string, keep: number): Promise<void> {
    await this.db.query(
      `
        DELETE FROM document_revisions
        WHERE document_id = $1
          AND id NOT IN (
            SELECT id FROM document_revisions
            WHERE document_id = $1
            ORDER BY created_at DESC
            LIMIT $2
          )
      `,
      [documentId, keep],
    );
  }
}
