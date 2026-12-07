/** Access a signed-in account has to a document. Owners have full control. */
export type DocumentRole = 'owner' | 'editor' | 'viewer';

/** Roles that can be granted to members and share links. */
export type ShareRole = 'editor' | 'viewer';

/** Link sharing states: off, or a role for anyone holding the link. */
export type ShareLinkRole = 'off' | ShareRole;

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User | null;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  name: string;
}

export interface UpdateProfileInput {
  name: string;
}

export interface DocumentSummary {
  id: string;
  title: string;
  ownerId: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
  /** The signed-in user's (or share link holder's) role on this document. */
  role: DocumentRole;
}

export interface DocumentDetail extends DocumentSummary {
  /** WebSocket document name used by the sync provider. */
  collabDocument: string;
  /** True when snapshots are stored in Postgres. */
  persisted: boolean;
}

export interface CreateDocumentInput {
  title?: string;
}

export interface UpdateDocumentInput {
  title?: string;
}

/** One saved version of a document's Yjs state. */
export interface RevisionSummary {
  id: string;
  documentId: string;
  label: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  wordCount: number;
  characterCount: number;
  /** The newest revision is the one currently shown in the editor. */
  current: boolean;
}

export interface RevisionHistory {
  documentId: string;
  revisions: RevisionSummary[];
}

export interface DocumentMember {
  userId: string;
  name: string;
  email: string;
  role: ShareRole;
  createdAt: string;
}

export interface DocumentOwner {
  userId: string;
  name: string;
  email: string;
}

export interface ShareLinkState {
  enabled: boolean;
  /** Role granted while the link is enabled. */
  role: ShareRole;
  token: string | null;
  updatedAt: string | null;
}

export interface DocumentSharing {
  documentId: string;
  owner: DocumentOwner;
  members: DocumentMember[];
  link: ShareLinkState;
}

export interface InviteMemberInput {
  email: string;
  role: ShareRole;
}

export interface UpdateMemberInput {
  role: ShareRole;
}

export interface UpdateShareLinkInput {
  role: ShareLinkRole;
}

export interface ApiErrorBody {
  error: string;
  message: string;
  statusCode: number;
}

export const MAX_TITLE_LENGTH = 200;
export const MAX_DOCUMENT_ID_LENGTH = 64;
export const MAX_NAME_LENGTH = 48;
export const MAX_EMAIL_LENGTH = 254;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
