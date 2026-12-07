import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button, Snackbar } from '@mui/material';

interface SnackOptions {
  actionLabel?: string;
  onAction?: () => void;
  duration?: number | null;
}

interface Snack extends SnackOptions {
  id: number;
  message: string;
}

interface SnackbarContextValue {
  notify: (message: string, options?: SnackOptions) => void;
  dismiss: () => void;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Snack[]>([]);
  const nextId = useRef(1);
  const current = queue[0];

  const dismiss = useCallback(() => setQueue((items) => items.slice(1)), []);

  const notify = useCallback((message: string, options: SnackOptions = {}) => {
    const id = nextId.current;
    nextId.current += 1;
    setQueue((items) => [...items, { id, message, ...options }]);
  }, []);

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      <Snackbar
        key={current?.id ?? 'idle'}
        open={Boolean(current)}
        autoHideDuration={current?.duration === null ? null : (current?.duration ?? 4000)}
        onClose={(_event, reason) => {
          if (reason === 'clickaway') return;
          dismiss();
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        message={current?.message}
        role="status"
        aria-live="polite"
        action={
          current?.actionLabel ? (
            <Button
              size="small"
              onClick={() => {
                current.onAction?.();
                dismiss();
              }}
              sx={(theme) => ({
                color: theme.md.color.inversePrimary,
                fontWeight: 500,
                minHeight: 32,
                paddingInline: 12,
              })}
            >
              {current.actionLabel}
            </Button>
          ) : undefined
        }
        sx={{ bottom: { xs: 88, sm: 24 } }}
      />
    </SnackbarContext.Provider>
  );
}

export function useSnackbar(): SnackbarContextValue {
  const context = useContext(SnackbarContext);
  if (!context) throw new Error('useSnackbar must be used inside SnackbarProvider');
  return context;
}
