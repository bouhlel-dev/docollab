import { useEffect, useMemo, useRef } from 'react';
import { useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import type { Transaction } from '@tiptap/pm/state';
import type { HocuspocusProvider } from '@hocuspocus/provider';
import type { DocumentRole } from '@docollab/shared';
import { createUserColorRoles, type ThemeMode } from '@docollab/ui-theme';
import { useI18n } from '../../i18n/I18nProvider';
import type { Identity } from '../identity/IdentityProvider';

interface UseCollaborativeEditorOptions {
  provider: HocuspocusProvider;
  identity: Identity;
  mode: ThemeMode;
  role: DocumentRole;
  readOnly?: boolean;
}

interface PresenceActivity {
  lastActive: number;
  typing: boolean;
}

/** How long typing is advertised after the last local keystroke. */
const TYPING_TIMEOUT_MS = 2_000;

/** Minimum gap between awareness broadcasts while typing. */
const PRESENCE_THROTTLE_MS = 400;

function userKey(user: Record<string, unknown>): string {
  return typeof user.id === 'string' && user.id ? user.id : String(user.name ?? 'guest');
}

function isTyping(user: Record<string, unknown>): boolean {
  const activity = user.activity as { typing?: unknown } | null | undefined;
  return activity?.typing === true;
}

function renderCursor(user: Record<string, unknown>, mode: ThemeMode): HTMLElement {
  const colors = createUserColorRoles(userKey(user), mode);
  const cursor = document.createElement('span');
  cursor.className = 'collaboration-cursor__caret';
  cursor.style.setProperty('--cursor-color', colors.cursor);
  cursor.style.setProperty('--cursor-on-color', colors.onCursor);
  cursor.style.borderColor = colors.cursor;
  cursor.dataset.typing = isTyping(user) ? 'true' : 'false';

  const name = typeof user.name === 'string' && user.name.trim() ? user.name.trim() : 'Guest';
  const label = document.createElement('div');
  label.className = 'collaboration-cursor__label';
  label.style.backgroundColor = colors.cursor;
  label.style.color = colors.onCursor;
  label.textContent = name.length > 32 ? `${name.slice(0, 31)}…` : name;
  cursor.appendChild(label);

  return cursor;
}

function renderSelection(user: Record<string, unknown>, mode: ThemeMode) {
  const colors = createUserColorRoles(userKey(user), mode);
  return {
    class: 'collaboration-cursor__selection',
    // Tokens are always six-digit hex, so appending alpha is safe.
    style: `background-color: ${colors.cursor}33`,
  };
}

/**
 * TipTap editor bound to the session's Yjs document, with remote carets and
 * presence driven by the provider's awareness instance. Local activity is
 * broadcast as a small `activity` field so presence chips can show who is
 * typing, editing, viewing, or idle.
 */
export function useCollaborativeEditor({
  provider,
  identity,
  mode,
  role,
  readOnly = false,
}: UseCollaborativeEditorOptions): Editor | null {
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const { t, locale } = useI18n();

  const activityRef = useRef<PresenceActivity>({ lastActive: Date.now(), typing: false });

  const user = useMemo(
    () => ({ id: identity.id, name: identity.name, role }),
    [identity.id, identity.name, role],
  );

  const editor = useEditor(
    {
      immediatelyRender: true,
      editable: !readOnly,
      extensions: [
        StarterKit.configure({
          history: false,
          heading: { levels: [1, 2, 3] },
        }),
        Underline,
        Placeholder.configure({
          placeholder: readOnly ? t('editor.placeholderReadOnly') : t('editor.placeholder'),
          emptyEditorClass: 'is-editor-empty',
        }),
        Collaboration.configure({
          document: provider.document,
          field: 'default',
        }),
        CollaborationCursor.configure({
          provider,
          user: { ...user, activity: activityRef.current },
          render: (cursorUser) => renderCursor(cursorUser, modeRef.current),
          selectionRender: (cursorUser) => renderSelection(cursorUser, modeRef.current),
        }),
      ],
      editorProps: {
        attributes: {
          class: 'docollab-editor',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': t('editor.contentAria'),
          'aria-readonly': readOnly ? 'true' : 'false',
          spellcheck: 'true',
          autocapitalize: 'sentences',
        },
      },
    },
    [provider, identity.id, role, readOnly, locale],
  );

  // Keep the awareness identity in sync when the display name or role changes.
  useEffect(() => {
    if (!editor) return;
    editor.commands.updateUser({
      id: identity.id,
      name: identity.name,
      role,
      activity: activityRef.current,
    });
  }, [editor, identity.id, identity.name, role]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  // Broadcast a lightweight activity snapshot for the presence UI.
  useEffect(() => {
    if (!editor) return;

    const publish = (typing: boolean) => {
      const activity: PresenceActivity = { lastActive: Date.now(), typing };
      activityRef.current = activity;
      editor.commands.updateUser({ ...user, activity });
    };

    if (readOnly) {
      publish(false);
      return;
    }

    let typing = false;
    let lastPublished = 0;
    let typingTimer: number | undefined;

    const broadcast = (nextTyping: boolean, force = false) => {
      const now = Date.now();
      const changed = nextTyping !== typing;
      typing = nextTyping;
      // Always advertise a typing state transition; throttle only repeats.
      if (!force && !changed && now - lastPublished < PRESENCE_THROTTLE_MS) return;
      lastPublished = now;
      publish(nextTyping);
    };

    const stopTyping = () => {
      if (!typing) return;
      broadcast(false, true);
    };

    const onUpdate = ({ transaction }: { transaction: Transaction }) => {
      // y-prosemirror tags remote Yjs updates. Ignore those so a collaborator's
      // edits never make this client look like it is typing.
      if (transaction.getMeta('y-sync')) return;

      broadcast(true);
      if (typingTimer) window.clearTimeout(typingTimer);
      typingTimer = window.setTimeout(stopTyping, TYPING_TIMEOUT_MS);
    };

    const onSelection = () => broadcast(typing);
    const onBlur = () => stopTyping();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') stopTyping();
    };

    editor.on('update', onUpdate);
    editor.on('selectionUpdate', onSelection);
    editor.on('focus', onSelection);
    editor.on('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Seed presence immediately so collaborators see us before the first edit.
    publish(false);

    return () => {
      editor.off('update', onUpdate);
      editor.off('selectionUpdate', onSelection);
      editor.off('focus', onSelection);
      editor.off('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (typingTimer) window.clearTimeout(typingTimer);
    };
  }, [editor, readOnly, user]);

  // Cursor colors depend on the active palette. Touch awareness so
  // y-prosemirror rebuilds its cursor decorations with the new colors.
  useEffect(() => {
    if (!editor) return;
    const awareness = provider.awareness;
    const local = awareness?.getLocalState();
    if (awareness && local) awareness.setLocalState({ ...local });
  }, [editor, mode, provider]);

  return editor;
}
