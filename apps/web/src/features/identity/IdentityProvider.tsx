import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useUpdateProfile } from '../auth/queries';
import {
  lastUserServerSnapshot,
  readLastUser,
  subscribeLastUser,
  writeLastUser,
  type LastUser,
} from '../../lib/lastUser';

export interface Identity {
  id: string;
  name: string;
}

interface IdentityContextValue {
  identity: Identity;
  rename: (name: string) => void;
}

const STORAGE_KEY = 'docollab.guest-identity';
const FIRST_NAMES = [
  'Amber',
  'Teal',
  'Indigo',
  'Sage',
  'Coral',
  'Violet',
  'Ochre',
  'Azure',
  'Jade',
  'Rose',
];
const CREATURES = ['Otter', 'Finch', 'Heron', 'Lynx', 'Panda', 'Koi', 'Sparrow', 'Fox', 'Moth', 'Crane'];

const IdentityContext = createContext<IdentityContextValue | null>(null);

function randomName(): string {
  const first = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)] ?? 'Amber';
  const creature = CREATURES[Math.floor(Math.random() * CREATURES.length)] ?? 'Otter';
  return `${first} ${creature}`;
}

function createGuestIdentity(): Identity {
  return {
    id: crypto.randomUUID(),
    name: randomName(),
  };
}

function loadGuestIdentity(): Identity {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Identity>;
      if (typeof parsed.id === 'string' && typeof parsed.name === 'string' && parsed.name.trim()) {
        return { id: parsed.id, name: parsed.name };
      }
    }
  } catch {
    /* noop */
  }
  return createGuestIdentity();
}

/**
 * Presence identity. Signed-in users use their account name (which they can
 * update from Settings); anonymous share-link visitors get a per-tab guest name.
 */
export function IdentityProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const updateProfile = useUpdateProfile();
  const [guest, setGuest] = useState<Identity>(loadGuestIdentity);
  const lastUser = useSyncExternalStore(
    subscribeLastUser,
    readLastUser,
    lastUserServerSnapshot,
  ) as LastUser | null;

  // Persist the account id so an offline reload still resolves the same
  // per-user IndexedDB copy.
  useEffect(() => {
    if (user) writeLastUser({ id: user.id, name: user.name });
  }, [user]);

  const identity = useMemo<Identity>(() => {
    if (user) return { id: user.id, name: user.name };
    // Prefer the remembered account over a fresh guest id: during startup the
    // API may not have answered yet, and after going offline it never will.
    if (lastUser) return { id: lastUser.id, name: lastUser.name };
    return guest;
  }, [user, lastUser, guest]);

  const rename = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 48);
      if (!trimmed) return;

      if (user) {
        updateProfile.mutate({ name: trimmed });
        return;
      }

      setGuest((current) => {
        const next = { ...current, name: trimmed };
        try {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          /* noop */
        }
        return next;
      });
    },
    [user, updateProfile],
  );

  const value = useMemo(() => ({ identity, rename }), [identity, rename]);

  return <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>;
}

export function useIdentity(): IdentityContextValue {
  const context = useContext(IdentityContext);
  if (!context) throw new Error('useIdentity must be used inside IdentityProvider');
  return context;
}

export function initials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return Array.from(trimmed).slice(0, /[\u3000-\u9fff\uf900-\ufaff]/.test(trimmed) ? 1 : 2).join('');
  }
  return `${Array.from(parts[0] ?? '')[0] ?? ''}${Array.from(parts[1] ?? '')[0] ?? ''}`.toUpperCase();
}
