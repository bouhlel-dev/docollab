import { useEffect, useState } from 'react';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import type { DocumentRole } from '@docollab/shared';

/**
 * What a collaborator is doing right now.
 *
 * `typing` is broadcast explicitly while a client is producing edits.
 * `editing` means they interacted recently but are not typing this instant.
 * `viewing` is used for read-only participants (share-link viewers).
 * `idle` means an editor has not touched the document for a while.
 */
export type PresenceStatus = 'typing' | 'editing' | 'viewing' | 'idle';

export interface Collaborator {
  clientId: number;
  id: string;
  name: string;
  role: DocumentRole | null;
  status: PresenceStatus;
  isSelf: boolean;
}

interface PresenceActivity {
  lastActive?: unknown;
  typing?: unknown;
}

interface PresenceUser {
  id?: unknown;
  name?: unknown;
  role?: unknown;
  activity?: PresenceActivity | null;
}

interface PresenceState {
  user?: PresenceUser | null;
}

/** Editors are considered idle after this much inactivity. */
const IDLE_AFTER_MS = 20_000;

/**
 * Recompute at a low frequency so idle transitions appear even when no
 * awareness message arrives. The awareness protocol itself removes clients
 * that stop heartbeating (~30s), so disconnected tabs disappear on their own.
 */
const REFRESH_MS = 5_000;

const ROLES = new Set<string>(['owner', 'editor', 'viewer']);

function roleOf(value: unknown): DocumentRole | null {
  return typeof value === 'string' && ROLES.has(value) ? (value as DocumentRole) : null;
}

function lastActiveOf(user: PresenceUser): number | null {
  const value = user.activity?.lastActive;
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function statusOf(user: PresenceUser, lastActive: number | null, now: number): PresenceStatus {
  if (user.activity?.typing === true) return 'typing';
  if (roleOf(user.role) === 'viewer') return 'viewing';
  if (lastActive !== null && now - lastActive > IDLE_AFTER_MS) return 'idle';
  return 'editing';
}

const STATUS_ORDER: Record<PresenceStatus, number> = {
  typing: 0,
  editing: 1,
  viewing: 2,
  idle: 3,
};

function sameCollaborators(a: Collaborator[], b: Collaborator[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((left, index) => {
    const right = b[index];
    return (
      right !== undefined &&
      left.clientId === right.clientId &&
      left.id === right.id &&
      left.name === right.name &&
      left.role === right.role &&
      left.status === right.status &&
      left.isSelf === right.isSelf
    );
  });
}

/**
 * Live presence list derived from the Yjs awareness state. The local user is
 * included so the UI can decide how to present "you" versus collaborators.
 * Collaborators are ordered: you, people typing, editors, viewers, idle.
 */
export function usePresence(provider: HocuspocusProvider | null): Collaborator[] {
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);

  useEffect(() => {
    const awareness = provider?.awareness;
    if (!awareness) {
      setCollaborators((current) => (current.length === 0 ? current : []));
      return;
    }

    const sync = () => {
      const now = Date.now();
      const next: Collaborator[] = [];

      awareness.getStates().forEach((raw, clientId) => {
        const user = (raw as PresenceState).user;
        if (!user || typeof user.name !== 'string' || !user.name.trim()) return;

        const lastActive = lastActiveOf(user);
        next.push({
          clientId,
          id: typeof user.id === 'string' && user.id ? user.id : String(clientId),
          name: user.name.trim(),
          role: roleOf(user.role),
          status: statusOf(user, lastActive, now),
          isSelf: clientId === awareness.clientID,
        });
      });

      next.sort((a, b) => {
        if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
        const byStatus = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        if (byStatus !== 0) return byStatus;
        return a.name.localeCompare(b.name);
      });

      setCollaborators((current) => (sameCollaborators(current, next) ? current : next));
    };

    sync();
    awareness.on('change', sync);
    const timer = window.setInterval(sync, REFRESH_MS);

    return () => {
      awareness.off('change', sync);
      window.clearInterval(timer);
    };
  }, [provider]);

  return collaborators;
}
