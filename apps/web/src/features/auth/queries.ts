import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '@docollab/shared';
import { authApi } from '../../lib/api';
import { documentKeys } from '../docs/queries';

export const authKeys = {
  me: ['auth', 'me'] as const,
};

export function useMe() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: authApi.me,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

function storeUser(queryClient: ReturnType<typeof useQueryClient>, user: User | null): void {
  queryClient.setQueryData(authKeys.me, { user });
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.signIn,
    onSuccess: ({ user }) => {
      storeUser(queryClient, user);
      void queryClient.invalidateQueries({ queryKey: documentKeys.all });
    },
  });
}

export function useSignUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.signUp,
    onSuccess: ({ user }) => {
      storeUser(queryClient, user);
      void queryClient.invalidateQueries({ queryKey: documentKeys.all });
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.signOut,
    onSuccess: () => {
      storeUser(queryClient, null);
      queryClient.removeQueries({ queryKey: documentKeys.all });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: ({ user }) => {
      storeUser(queryClient, user);
    },
  });
}
