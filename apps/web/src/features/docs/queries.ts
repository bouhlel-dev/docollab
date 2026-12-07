import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type {
  DocumentDetail,
  DocumentSharing,
  DocumentSummary,
  ShareLinkRole,
  ShareRole,
} from '@docollab/shared';
import { ApiError, documentsApi, sharingApi } from '../../lib/api';

export const documentKeys = {
  all: ['documents'] as const,
  detail: (id: string) => ['documents', id] as const,
  revisions: (id: string) => ['documents', id, 'revisions'] as const,
  sharing: (id: string) => ['documents', id, 'sharing'] as const,
};

export function useDocuments() {
  return useQuery({
    queryKey: documentKeys.all,
    queryFn: documentsApi.list,
    staleTime: 10_000,
  });
}

export function useDocument(id: string | undefined, shareToken?: string) {
  return useQuery({
    queryKey: documentKeys.detail(id ?? ''),
    queryFn: () => documentsApi.get(id ?? '', shareToken),
    enabled: Boolean(id),
    // Bypass React Query's online gate: when the browser is offline we want the
    // request to fail fast so the page can fall back to a cached copy instead
    // of sitting in a permanently paused "loading" state.
    networkMode: 'always',
    retry: (failureCount, error) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
      if (error instanceof ApiError && (error.status === 404 || error.status === 401)) return false;
      return failureCount < 2;
    },
  });
}

export function useCreateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (title?: string) => documentsApi.create(title ? { title } : {}),
    onSuccess: (document) => {
      queryClient.setQueryData(documentKeys.detail(document.id), document);
      void queryClient.invalidateQueries({ queryKey: documentKeys.all });
    },
  });
}

interface RenameVariables {
  id: string;
  title: string;
}

export function useRenameDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, title }: RenameVariables) => documentsApi.rename(id, { title }),
    onMutate: async ({ id, title }) => {
      await queryClient.cancelQueries({ queryKey: documentKeys.all });
      const previousList = queryClient.getQueryData<DocumentSummary[]>(documentKeys.all);
      const previousDetail = queryClient.getQueryData<DocumentDetail>(documentKeys.detail(id));

      const now = new Date().toISOString();
      if (previousList) {
        queryClient.setQueryData<DocumentSummary[]>(
          documentKeys.all,
          previousList.map((item) => (item.id === id ? { ...item, title, updatedAt: now } : item)),
        );
      }
      if (previousDetail) {
        queryClient.setQueryData<DocumentDetail>(documentKeys.detail(id), {
          ...previousDetail,
          title,
          updatedAt: now,
        });
      }

      return { previousList, previousDetail };
    },
    onError: (_error, variables, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(documentKeys.all, context.previousList);
      }
      if (context?.previousDetail) {
        queryClient.setQueryData(documentKeys.detail(variables.id), context.previousDetail);
      }
    },
    onSuccess: (document) => {
      queryClient.setQueryData(documentKeys.detail(document.id), document);
    },
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({ queryKey: documentKeys.all });
      void queryClient.invalidateQueries({ queryKey: documentKeys.detail(variables.id) });
    },
  });
}

export function useRevisions(id: string, enabled = true, shareToken?: string) {
  return useQuery({
    queryKey: documentKeys.revisions(id),
    queryFn: () => documentsApi.revisions(id, shareToken),
    enabled: enabled && Boolean(id),
    staleTime: 5_000,
  });
}

export function useRestoreRevision(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (revisionId: string) => documentsApi.restore(id, revisionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: documentKeys.revisions(id) });
      void queryClient.invalidateQueries({ queryKey: documentKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: documentKeys.all });
    },
  });
}

function applySharing(queryClient: QueryClient, sharing: DocumentSharing): void {
  queryClient.setQueryData(documentKeys.sharing(sharing.documentId), sharing);
}

export function useSharing(id: string, enabled = true) {
  return useQuery({
    queryKey: documentKeys.sharing(id),
    queryFn: () => sharingApi.get(id),
    enabled: enabled && Boolean(id),
    retry: false,
  });
}

export function useInviteMember(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; role: ShareRole }) => sharingApi.invite(id, input),
    onSuccess: (sharing) => applySharing(queryClient, sharing),
  });
}

export function useUpdateMember(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { userId: string; role: ShareRole }) =>
      sharingApi.updateMember(id, input.userId, input.role),
    onSuccess: (sharing) => applySharing(queryClient, sharing),
  });
}

export function useRemoveMember(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => sharingApi.removeMember(id, userId),
    onSuccess: (sharing) => applySharing(queryClient, sharing),
  });
}

export function useSetShareLink(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (role: ShareLinkRole) => sharingApi.setShareLink(id, role),
    onSuccess: (sharing) => applySharing(queryClient, sharing),
  });
}
