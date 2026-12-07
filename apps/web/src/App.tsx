import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppThemeProvider } from './app/theme';
import { AppShell } from './app/AppShell';
import { SnackbarProvider } from './components/SnackbarProvider';
import { I18nProvider } from './i18n/I18nProvider';
import { AuthProvider } from './features/auth/AuthProvider';
import { RequireAuth } from './features/auth/RequireAuth';
import { SignInPage } from './features/auth/SignInPage';
import { SignUpPage } from './features/auth/SignUpPage';
import { IdentityProvider } from './features/identity/IdentityProvider';
import { DocumentsPage } from './features/docs/DocumentsPage';
import { EditorPage } from './features/editor/EditorPage';
import { NotFoundPage } from './features/shared/NotFoundPage';
import { SharedPage } from './features/shared/SharedPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppThemeProvider>
        <I18nProvider>
          <SnackbarProvider>
            <AuthProvider>
              <IdentityProvider>
                <BrowserRouter>
                  <Routes>
                    <Route path="signin" element={<SignInPage />} />
                    <Route path="signup" element={<SignUpPage />} />
                    <Route
                      element={
                        <RequireAuth>
                          <AppShell />
                        </RequireAuth>
                      }
                    >
                      <Route index element={<DocumentsPage />} />
                      <Route path="shared" element={<SharedPage />} />
                    </Route>
                    <Route path="doc/:documentId" element={<EditorPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </BrowserRouter>
              </IdentityProvider>
            </AuthProvider>
          </SnackbarProvider>
        </I18nProvider>
      </AppThemeProvider>
    </QueryClientProvider>
  );
}
