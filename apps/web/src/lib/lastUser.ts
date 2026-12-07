/**
 * Remembers the last signed-in account on this device. When the API is
 * unreachable, `/auth/me` fails and the app cannot know who is signed in, but
 * offline documents are stored per user id. Keeping the last identity around
 * lets the editor reopen that user's cached document without a connection.
 *
 * The record is cleared on sign-out together with the offline document data.
 */

const STORAGE_KEY = 'docollab.last-user.v1';

export interface LastUser {
  id: string;
  name: string;
}

type Listener = () => void;

const listeners = new Set<Listener>();
let cached: LastUser | null | undefined;

function parse(raw: string | null): LastUser | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<LastUser>;
    if (typeof value.id === 'string' && value.id && typeof value.name === 'string' && value.name) {
      return { id: value.id, name: value.name };
    }
  } catch {
    /* corrupt record — treat as absent */
  }
  return null;
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function readLastUser(): LastUser | null {
  if (cached !== undefined) return cached;
  if (typeof window === 'undefined') return null;
  try {
    cached = parse(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    cached = null;
  }
  return cached;
}

export function writeLastUser(user: LastUser): void {
  const current = readLastUser();
  if (current?.id === user.id && current.name === user.name) return;
  cached = { id: user.id, name: user.name };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch {
    /* storage disabled — offline identity is best effort */
  }
  notify();
}

export function clearLastUser(): void {
  cached = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* noop */
  }
  notify();
}

export function subscribeLastUser(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Keep other tabs in sync when the account changes or signs out.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    cached = parse(event.newValue);
    notify();
  });
}

/** Stable server snapshot for `useSyncExternalStore`. */
export function lastUserServerSnapshot(): LastUser | null {
  return null;
}
