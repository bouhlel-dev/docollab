import { randomBytes, randomUUID } from 'node:crypto';
import type {
  DocumentDetail,
  DocumentRole,
  DocumentSummary,
  RevisionSummary,
  ShareRole,
} from '@docollab/shared';
import { hashPasswordSync } from './passwords.js';
import {
  DEMO_NAME,
  DEMO_USER_ID,
  seedAccounts,
  seedMemberships,
} from './seed.js';

export interface DocumentRecord {
  id: string;
  title: string;
  ownerId: string;
  ownerName: string;
  createdAt: Date;
  updatedAt: Date;
  /** Latest Yjs state. */
  snapshot: Uint8Array | null;
  persisted: boolean;
}

/** A document plus the role the requesting viewer holds on it. */
export interface DocumentAccess {
  document: DocumentRecord;
  role: DocumentRole;
  via: 'owner' | 'member' | 'link';
  /** Signed-in user id, or null for anonymous link holders. */
  userId: string | null;
}

export interface Viewer {
  userId?: string | null;
  shareToken?: string | null;
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
}

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface SessionWithUser {
  user: UserRecord;
  expiresAt: Date;
}

export interface MemberRecord {
  documentId: string;
  userId: string;
  name: string;
  email: string;
  role: ShareRole;
  createdAt: Date;
}

export interface ShareLinkRecord {
  documentId: string;
  token: string;
  role: ShareRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserInput {
  id?: string;
  email: string;
  name: string;
  passwordHash: string;
}

export interface CreateDocumentInput {
  ownerId: string;
  ownerName: string;
  title?: string;
}

export interface RevisionRecord {
  id: string;
  documentId: string;
  label: string;
  createdAt: Date;
  authorId: string;
  authorName: string;
  wordCount: number;
  characterCount: number;
  snapshot: Uint8Array;
}

export interface CreateRevisionInput {
  label: string;
  authorId: string;
  authorName: string;
  wordCount: number;
  characterCount: number;
}

export interface DocumentStore {
  readonly persisted: boolean;
  init(): Promise<void>;
  close(): Promise<void>;

  // Users and sessions
  createUser(input: CreateUserInput): Promise<UserRecord>;
  getUserByEmail(email: string): Promise<UserRecord | undefined>;
  getUserById(id: string): Promise<UserRecord | undefined>;
  updateUserName(id: string, name: string): Promise<UserRecord | undefined>;
  createSession(input: SessionRecord): Promise<void>;
  getSession(tokenHash: string): Promise<SessionWithUser | undefined>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteExpiredSessions(now: Date): Promise<void>;

  // Documents and access
  countDocuments(): Promise<number>;
  listAccessible(userId: string): Promise<DocumentAccess[]>;
  resolveAccess(id: string, viewer: Viewer): Promise<DocumentAccess | undefined>;
  get(id: string): Promise<DocumentRecord | undefined>;
  getByCollabName(documentName: string): Promise<DocumentRecord | undefined>;
  create(input: CreateDocumentInput): Promise<DocumentRecord>;
  updateTitle(id: string, title: string): Promise<DocumentRecord | undefined>;
  touch(id: string): Promise<void>;
  setSnapshot(id: string, update: Uint8Array): Promise<void>;
  getSnapshot(id: string): Promise<Uint8Array | null>;

  // Sharing
  listMembers(documentId: string): Promise<MemberRecord[]>;
  upsertMember(documentId: string, userId: string, role: ShareRole): Promise<void>;
  removeMember(documentId: string, userId: string): Promise<void>;
  getShareLink(documentId: string): Promise<ShareLinkRecord | undefined>;
  setShareLink(documentId: string, role: ShareRole | null): Promise<ShareLinkRecord | null>;

  // Versions
  listRevisions(id: string, limit: number): Promise<RevisionRecord[]>;
  createRevision(id: string, update: Uint8Array, input: CreateRevisionInput): Promise<RevisionRecord>;
  getRevision(id: string, revisionId: string): Promise<RevisionRecord | undefined>;
  pruneRevisions(id: string, keep: number): Promise<void>;
}

export function collabNameFor(id: string): string {
  return `doc-${id}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function createShareToken(): string {
  return randomBytes(18).toString('base64url');
}

function roleRank(role: DocumentRole): number {
  if (role === 'owner') return 3;
  if (role === 'editor') return 2;
  return 1;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const seedDocuments: Array<Pick<DocumentRecord, 'id' | 'title' | 'createdAt' | 'updatedAt'>> =
  [
    {
      id: 'demo-atlas',
      title: 'Project Atlas — launch brief',
      createdAt: new Date(Date.now() - 72 * HOUR),
      updatedAt: new Date(Date.now() - 2 * HOUR),
    },
    {
      id: 'demo-design-review',
      title: 'Design review notes',
      createdAt: new Date(Date.now() - 48 * HOUR),
      updatedAt: new Date(Date.now() - 26 * HOUR),
    },
    {
      id: 'demo-japanese',
      title: '日本語入力テスト',
      createdAt: new Date(Date.now() - 24 * HOUR),
      updatedAt: new Date(Date.now() - 3 * DAY),
    },
  ];

/** In-memory fallback used when DATABASE_URL is not configured. */
export class InMemoryDocumentStore implements DocumentStore {
  readonly persisted = false;
  private readonly byId = new Map<string, DocumentRecord>();
  private readonly revisions = new Map<string, RevisionRecord[]>();
  private readonly usersById = new Map<string, UserRecord>();
  private readonly usersByEmail = new Map<string, UserRecord>();
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly members = new Map<string, Map<string, { role: ShareRole; createdAt: Date }>>();
  private readonly shareLinks = new Map<string, ShareLinkRecord>();
  private seeded = false;

  constructor() {
    for (const seed of seedDocuments) {
      this.byId.set(seed.id, {
        ...seed,
        ownerId: DEMO_USER_ID,
        ownerName: DEMO_NAME,
        snapshot: null,
        persisted: false,
      });
    }
  }

  async init(): Promise<void> {
    if (this.seeded) return;
    this.seeded = true;

    for (const account of seedAccounts) {
      const user: UserRecord = {
        id: account.id,
        email: normalizeEmail(account.email),
        name: account.name,
        passwordHash: hashPasswordSync(account.password),
        createdAt: new Date(),
      };
      this.usersById.set(user.id, user);
      this.usersByEmail.set(user.email, user);
    }

    for (const membership of seedMemberships) {
      await this.upsertMember(
        membership.documentId,
        membership.userId,
        membership.role,
      );
    }
  }

  async close(): Promise<void> {}

  // Users and sessions -------------------------------------------------------

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const user: UserRecord = {
      id: input.id ?? randomUUID(),
      email: normalizeEmail(input.email),
      name: input.name,
      passwordHash: input.passwordHash,
      createdAt: new Date(),
    };
    this.usersById.set(user.id, user);
    this.usersByEmail.set(user.email, user);
    return user;
  }

  async getUserByEmail(email: string): Promise<UserRecord | undefined> {
    return this.usersByEmail.get(normalizeEmail(email));
  }

  async getUserById(id: string): Promise<UserRecord | undefined> {
    return this.usersById.get(id);
  }

  async updateUserName(id: string, name: string): Promise<UserRecord | undefined> {
    const user = this.usersById.get(id);
    if (!user) return undefined;
    user.name = name;
    return user;
  }

  async createSession(input: SessionRecord): Promise<void> {
    this.sessions.set(input.tokenHash, { ...input, createdAt: new Date() });
  }

  async getSession(tokenHash: string): Promise<SessionWithUser | undefined> {
    const session = this.sessions.get(tokenHash);
    if (!session) return undefined;
    const user = this.usersById.get(session.userId);
    if (!user) return undefined;
    return { user, expiresAt: session.expiresAt };
  }

  async deleteSession(tokenHash: string): Promise<void> {
    this.sessions.delete(tokenHash);
  }

  async deleteExpiredSessions(now: Date): Promise<void> {
    for (const [tokenHash, session] of this.sessions) {
      if (session.expiresAt.getTime() <= now.getTime()) this.sessions.delete(tokenHash);
    }
  }

  // Documents and access -----------------------------------------------------

  async countDocuments(): Promise<number> {
    return this.byId.size;
  }

  async listAccessible(userId: string): Promise<DocumentAccess[]> {
    const accessible: DocumentAccess[] = [];
    for (const document of this.byId.values()) {
      if (document.ownerId === userId) {
        accessible.push({ document, role: 'owner', via: 'owner', userId });
        continue;
      }
      const membership = this.members.get(document.id)?.get(userId);
      if (membership) {
        accessible.push({ document, role: membership.role, via: 'member', userId });
      }
    }
    return accessible.sort(
      (a, b) => b.document.updatedAt.getTime() - a.document.updatedAt.getTime(),
    );
  }

  async resolveAccess(id: string, viewer: Viewer): Promise<DocumentAccess | undefined> {
    const document = this.byId.get(id);
    if (!document) return undefined;
    const userId = viewer.userId ?? null;

    if (userId && document.ownerId === userId) {
      return { document, role: 'owner', via: 'owner', userId };
    }

    let best: { role: ShareRole; via: 'member' | 'link' } | undefined;
    if (viewer.shareToken) {
      const link = this.shareLinks.get(id);
      if (link && link.token === viewer.shareToken) {
        best = { role: link.role, via: 'link' };
      }
    }
    if (userId) {
      const membership = this.members.get(id)?.get(userId);
      if (membership && (!best || roleRank(membership.role) > roleRank(best.role))) {
        best = { role: membership.role, via: 'member' };
      }
    }

    if (!best) return undefined;
    return { document, role: best.role, via: best.via, userId };
  }

  async get(id: string): Promise<DocumentRecord | undefined> {
    return this.byId.get(id);
  }

  async getByCollabName(documentName: string): Promise<DocumentRecord | undefined> {
    const id = documentName.startsWith('doc-') ? documentName.slice(4) : documentName;
    return this.byId.get(id);
  }

  async create(input: CreateDocumentInput): Promise<DocumentRecord> {
    const now = new Date();
    const record: DocumentRecord = {
      id: randomUUID(),
      title: input.title?.trim() || 'Untitled document',
      ownerId: input.ownerId,
      ownerName: input.ownerName,
      createdAt: now,
      updatedAt: now,
      snapshot: null,
      persisted: false,
    };
    this.byId.set(record.id, record);
    return record;
  }

  async updateTitle(id: string, title: string): Promise<DocumentRecord | undefined> {
    const record = this.byId.get(id);
    if (!record) return undefined;
    record.title = title;
    record.updatedAt = new Date();
    return record;
  }

  async touch(id: string): Promise<void> {
    const record = this.byId.get(id);
    if (record) record.updatedAt = new Date();
  }

  async setSnapshot(id: string, update: Uint8Array): Promise<void> {
    const record = this.byId.get(id);
    if (record) record.snapshot = update;
  }

  async getSnapshot(id: string): Promise<Uint8Array | null> {
    return this.byId.get(id)?.snapshot ?? null;
  }

  // Sharing ------------------------------------------------------------------

  async listMembers(documentId: string): Promise<MemberRecord[]> {
    const memberships = this.members.get(documentId);
    if (!memberships) return [];
    return [...memberships.entries()]
      .flatMap(([userId, membership]) => {
        const user = this.usersById.get(userId);
        if (!user) return [];
        return [
          {
            documentId,
            userId,
            name: user.name,
            email: user.email,
            role: membership.role,
            createdAt: membership.createdAt,
          },
        ];
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async upsertMember(documentId: string, userId: string, role: ShareRole): Promise<void> {
    const memberships = this.members.get(documentId) ?? new Map();
    const existing = memberships.get(userId);
    memberships.set(userId, { role, createdAt: existing?.createdAt ?? new Date() });
    this.members.set(documentId, memberships);
  }

  async removeMember(documentId: string, userId: string): Promise<void> {
    this.members.get(documentId)?.delete(userId);
  }

  async getShareLink(documentId: string): Promise<ShareLinkRecord | undefined> {
    return this.shareLinks.get(documentId);
  }

  async setShareLink(
    documentId: string,
    role: ShareRole | null,
  ): Promise<ShareLinkRecord | null> {
    if (!role) {
      this.shareLinks.delete(documentId);
      return null;
    }
    const now = new Date();
    const existing = this.shareLinks.get(documentId);
    const record: ShareLinkRecord = existing
      ? { ...existing, role, updatedAt: now }
      : {
          documentId,
          token: createShareToken(),
          role,
          createdAt: now,
          updatedAt: now,
        };
    this.shareLinks.set(documentId, record);
    return record;
  }

  // Versions -----------------------------------------------------------------

  async listRevisions(id: string, limit: number): Promise<RevisionRecord[]> {
    return [...(this.revisions.get(id) ?? [])]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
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
    const list = this.revisions.get(id) ?? [];
    list.push(revision);
    this.revisions.set(id, list);
    return revision;
  }

  async getRevision(id: string, revisionId: string): Promise<RevisionRecord | undefined> {
    return (this.revisions.get(id) ?? []).find((revision) => revision.id === revisionId);
  }

  async pruneRevisions(id: string, keep: number): Promise<void> {
    const list = this.revisions.get(id);
    if (!list || list.length <= keep) return;
    const sorted = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    this.revisions.set(id, sorted.slice(0, keep));
  }
}

export function toSummary(access: DocumentAccess): DocumentSummary {
  const { document, role } = access;
  return {
    id: document.id,
    title: document.title,
    ownerId: document.ownerId,
    ownerName: document.ownerName,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
    role,
  };
}

export function toDetail(access: DocumentAccess): DocumentDetail {
  return {
    ...toSummary(access),
    collabDocument: collabNameFor(access.document.id),
    persisted: access.document.persisted,
  };
}

export function toRevisionSummary(revision: RevisionRecord, current: boolean): RevisionSummary {
  return {
    id: revision.id,
    documentId: revision.documentId,
    label: revision.label,
    createdAt: revision.createdAt.toISOString(),
    authorId: revision.authorId,
    authorName: revision.authorName,
    wordCount: revision.wordCount,
    characterCount: revision.characterCount,
    current,
  };
}
