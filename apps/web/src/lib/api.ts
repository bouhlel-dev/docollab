import type {
  ApiErrorBody,
  AuthResponse,
  CreateDocumentInput,
  DocumentDetail,
  DocumentSharing,
  DocumentSummary,
  InviteMemberInput,
  RevisionHistory,
  ShareLinkRole,
  ShareRole,
  SignInInput,
  SignUpInput,
  UpdateDocumentInput,
  UpdateProfileInput,
  User,
} from '@docollab/shared';

const BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') ?? '/api';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = 'request_failed') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
  } catch (error) {
    throw new ApiError(
      'Cannot reach the server. Check your connection.',
      0,
      error instanceof Error ? error.name : 'network_error',
    );
  }

  if (!response.ok) {
    let body: Partial<ApiErrorBody> = {};
    try {
      body = (await response.json()) as Partial<ApiErrorBody>;
    } catch {
      /* non-JSON error */
    }
    throw new ApiError(
      body.message || `Request failed with status ${response.status}.`,
      response.status,
      body.error ?? 'request_failed',
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function withShare(path: string, shareToken?: string): string {
  if (!shareToken) return path;
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}share=${encodeURIComponent(shareToken)}`;
}

export const authApi = {
  me(): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/me');
  },

  signIn(input: SignInInput): Promise<{ user: User }> {
    return request<{ user: User }>('/auth/signin', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  signUp(input: SignUpInput): Promise<{ user: User }> {
    return request<{ user: User }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  signOut(): Promise<void> {
    return request<void>('/auth/signout', { method: 'POST' });
  },

  updateProfile(input: UpdateProfileInput): Promise<{ user: User }> {
    return request<{ user: User }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
};

export const documentsApi = {
  async list(): Promise<DocumentSummary[]> {
    const data = await request<{ documents: DocumentSummary[] }>('/documents');
    return data.documents;
  },

  get(id: string, shareToken?: string): Promise<DocumentDetail> {
    return request<DocumentDetail>(
      withShare(`/documents/${encodeURIComponent(id)}`, shareToken),
    );
  },

  create(input: CreateDocumentInput = {}): Promise<DocumentDetail> {
    return request<DocumentDetail>('/documents', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  rename(id: string, input: UpdateDocumentInput): Promise<DocumentDetail> {
    return request<DocumentDetail>(`/documents/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  revisions(id: string, shareToken?: string): Promise<RevisionHistory> {
    return request<RevisionHistory>(
      withShare(`/documents/${encodeURIComponent(id)}/revisions`, shareToken),
    );
  },

  restore(id: string, revisionId: string): Promise<DocumentDetail> {
    return request<DocumentDetail>(
      `/documents/${encodeURIComponent(id)}/revisions/${encodeURIComponent(revisionId)}/restore`,
      { method: 'POST' },
    );
  },
};

export const sharingApi = {
  get(id: string): Promise<DocumentSharing> {
    return request<DocumentSharing>(`/documents/${encodeURIComponent(id)}/sharing`);
  },

  invite(id: string, input: InviteMemberInput): Promise<DocumentSharing> {
    return request<DocumentSharing>(`/documents/${encodeURIComponent(id)}/members`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateMember(id: string, userId: string, role: ShareRole): Promise<DocumentSharing> {
    return request<DocumentSharing>(
      `/documents/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
      { method: 'PATCH', body: JSON.stringify({ role }) },
    );
  },

  removeMember(id: string, userId: string): Promise<DocumentSharing> {
    return request<DocumentSharing>(
      `/documents/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
    );
  },

  setShareLink(id: string, role: ShareLinkRole): Promise<DocumentSharing> {
    return request<DocumentSharing>(`/documents/${encodeURIComponent(id)}/share-link`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  },
};
