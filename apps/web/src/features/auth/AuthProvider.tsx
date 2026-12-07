import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { User } from '@docollab/shared';
import { useMe } from './queries';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const query = useMe();
  const value = useMemo<AuthContextValue>(
    () => ({
      user: query.data?.user ?? null,
      isLoading: query.isPending,
      isAuthenticated: Boolean(query.data?.user),
    }),
    [query.data?.user, query.isPending],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
