import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  MAX_DOCUMENT_ID_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MAX_TITLE_LENGTH,
  MIN_PASSWORD_LENGTH,
  type ApiErrorBody,
  type DocumentDetail,
  type DocumentRole,
  type DocumentSharing,
  type DocumentSummary,
  type RevisionHistory,
  type RevisionSummary,
  type ShareRole,
  type User,
} from '@docollab/shared';
import { config } from './config.js';
import { documentsTotal } from './metrics.js';
import {
  currentUser,
  endSession,
  requireUser,
  startSession,
} from './auth.js';
import { httpError } from './errors.js';
import { hashPassword, verifyPassword } from './passwords.js';
import {
  collabNameFor,
  normalizeEmail,
  toDetail,
  toRevisionSummary,
  toSummary,
  type DocumentAccess,
  type DocumentStore,
  type UserRecord,
} from './store.js';
import { seedDocumentContent, type CollabServer } from './collab.js';
import { restoreRevision } from './restore.js';

const idSchema = z
  .string()
  .min(1)
  .max(MAX_DOCUMENT_ID_LENGTH)
  .regex(/^[A-Za-z0-9-]+$/);

const revisionIdSchema = z.string().uuid();
const userIdSchema = z.string().uuid();
const shareTokenSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/);

const emailSchema = z.string().trim().max(MAX_EMAIL_LENGTH).email();
const passwordSchema = z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH);
const nameSchema = z.string().trim().min(1).max(MAX_NAME_LENGTH);
const roleSchema = z.enum(['editor', 'viewer']);

const signUpSchema = z
  .object({ email: emailSchema, password: passwordSchema, name: nameSchema })
  .strict();
const signInSchema = z.object({ email: emailSchema, password: passwordSchema }).strict();
const profileSchema = z.object({ name: nameSchema }).strict();

const createSchema = z
  .object({
    title: z.string().trim().min(1).max(MAX_TITLE_LENGTH).optional(),
  })
  .strict();

const updateSchema = z
  .object({
    title: z.string().trim().min(1).max(MAX_TITLE_LENGTH),
  })
  .strict();

const inviteSchema = z.object({ email: emailSchema, role: roleSchema }).strict();
const memberRoleSchema = z.object({ role: roleSchema }).strict();
const shareLinkSchema = z.object({ role: z.enum(['off', 'editor', 'viewer']) }).strict();

const MANAGE_ROLES: DocumentRole[] = ['owner', 'editor'];

function errorBody(error: string, message: string, statusCode: number): ApiErrorBody {
  return { error, message, statusCode };
}

function parseId(value: unknown): string {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw httpError(404, 'not_found', 'That document does not exist.');
  return parsed.data;
}

function parseShareToken(request: { query: unknown }): string | undefined {
  const query = request.query as { share?: unknown } | undefined;
  const parsed = shareTokenSchema.safeParse(query?.share);
  return parsed.success ? parsed.data : undefined;
}

function toUser(user: UserRecord): User {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt.toISOString(),
  };
}

async function accessForDocument(
  store: DocumentStore,
  request: FastifyRequest,
  id: string,
): Promise<DocumentAccess> {
  const user = await currentUser(store, request);
  const shareToken = parseShareToken(request);
  if (!user && !shareToken) {
    throw httpError(401, 'signin_required', 'Sign in or use a share link to open this document.');
  }
  const access = await store.resolveAccess(id, { userId: user?.id, shareToken });
  if (!access) {
    throw httpError(404, 'not_found', 'That document does not exist.');
  }
  return access;
}

async function requireAccess(
  store: DocumentStore,
  request: FastifyRequest,
  id: string,
  roles?: DocumentRole[],
): Promise<{ access: DocumentAccess; user: UserRecord }> {
  const user = await requireUser(store, request);
  const access = await store.resolveAccess(id, { userId: user.id });
  if (!access) throw httpError(404, 'not_found', 'That document does not exist.');
  if (roles && !roles.includes(access.role)) {
    throw httpError(403, 'forbidden', 'You do not have permission to do that.');
  }
  return { access, user };
}

async function buildSharing(store: DocumentStore, access: DocumentAccess): Promise<DocumentSharing> {
  const document = access.document;
  const owner = await store.getUserById(document.ownerId);
  const members = await store.listMembers(document.id);
  const link = await store.getShareLink(document.id);

  return {
    documentId: document.id,
    owner: {
      userId: document.ownerId,
      name: owner?.name ?? document.ownerName,
      email: owner?.email ?? '',
    },
    members: members.map((member) => ({
      userId: member.userId,
      name: member.name,
      email: member.email,
      role: member.role,
      createdAt: member.createdAt.toISOString(),
    })),
    link: link
      ? {
          enabled: true,
          role: link.role,
          token: link.token,
          updatedAt: link.updatedAt.toISOString(),
        }
      : { enabled: false, role: 'viewer', token: null, updatedAt: null },
  };
}

export function registerDocumentRoutes(
  app: FastifyInstance,
  store: DocumentStore,
  collab: CollabServer,
): void {
  // Auth --------------------------------------------------------------------

  app.get('/api/auth/me', async (request) => {
    const user = await currentUser(store, request);
    return { user: user ? toUser(user) : null };
  });

  app.post('/api/auth/signup', async (request, reply) => {
    const parsed = signUpSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw httpError(
        400,
        'invalid_request',
        `Use a valid email and a password of at least ${MIN_PASSWORD_LENGTH} characters.`,
      );
    }

    const email = normalizeEmail(parsed.data.email);
    if (await store.getUserByEmail(email)) {
      throw httpError(409, 'email_taken', 'An account already uses that email.');
    }

    let user: UserRecord;
    try {
      user = await store.createUser({
        email,
        name: parsed.data.name,
        passwordHash: await hashPassword(parsed.data.password),
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw httpError(409, 'email_taken', 'An account already uses that email.');
      }
      throw error;
    }

    await startSession(store, reply, user);
    return reply.code(201).send({ user: toUser(user) });
  });

  app.post('/api/auth/signin', async (request, reply) => {
    const parsed = signInSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw httpError(401, 'invalid_credentials', 'Email or password is incorrect.');
    }

    const user = await store.getUserByEmail(parsed.data.email);
    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      throw httpError(401, 'invalid_credentials', 'Email or password is incorrect.');
    }

    await startSession(store, reply, user);
    return reply.send({ user: toUser(user) });
  });

  app.post('/api/auth/signout', async (request, reply) => {
    await endSession(store, request, reply);
    return reply.code(204).send();
  });

  app.patch('/api/auth/me', async (request) => {
    const user = await requireUser(store, request);
    const parsed = profileSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw httpError(400, 'invalid_request', 'Enter a display name.');
    }
    const updated = await store.updateUserName(user.id, parsed.data.name);
    if (!updated) throw httpError(404, 'not_found', 'That account no longer exists.');
    return { user: toUser(updated) };
  });

  // Documents ---------------------------------------------------------------

  app.get('/api/documents', async (request) => {
    const user = await requireUser(store, request);
    const documents: DocumentSummary[] = (await store.listAccessible(user.id)).map(toSummary);
    return { documents };
  });

  app.get<{ Params: { id: string } }>('/api/documents/:id', async (request) => {
    const id = parseId(request.params.id);
    const access = await accessForDocument(store, request, id);
    return toDetail(access);
  });

  app.post('/api/documents', async (request, reply) => {
    const user = await requireUser(store, request);
    const parsed = createSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw httpError(400, 'invalid_request', 'Document title is not valid.');
    }

    const record = await store.create({
      ownerId: user.id,
      ownerName: user.name,
      title: parsed.data.title,
    });
    await seedDocumentContent(collab, collabNameFor(record.id), record.id, record.title, store);

    const created: DocumentDetail = toDetail({
      document: record,
      role: 'owner',
      via: 'owner',
      userId: user.id,
    });
    return reply.code(201).send(created);
  });

  app.patch<{ Params: { id: string } }>('/api/documents/:id', async (request) => {
    const id = parseId(request.params.id);
    const { access } = await requireAccess(store, request, id, MANAGE_ROLES);

    const parsed = updateSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw httpError(400, 'invalid_request', 'Document title is not valid.');
    }

    const updated = await store.updateTitle(id, parsed.data.title);
    if (!updated) throw httpError(404, 'not_found', 'That document does not exist.');
    return toDetail({ ...access, document: updated });
  });

  app.get<{ Params: { id: string } }>('/api/documents/:id/revisions', async (request) => {
    const id = parseId(request.params.id);
    await accessForDocument(store, request, id);

    const revisions = await store.listRevisions(id, config.VERSION_HISTORY_LIMIT);
    const currentId = revisions[0]?.id;
    const body: RevisionHistory = {
      documentId: id,
      revisions: revisions.map((revision) =>
        toRevisionSummary(revision, revision.id === currentId),
      ),
    };
    return body;
  });

  app.post<{ Params: { id: string; revisionId: string } }>(
    '/api/documents/:id/revisions/:revisionId/restore',
    async (request) => {
      const id = parseId(request.params.id);
      const { access, user } = await requireAccess(store, request, id, MANAGE_ROLES);

      const parsed = revisionIdSchema.safeParse(request.params.revisionId);
      if (!parsed.success) {
        throw httpError(400, 'invalid_request', 'That version does not exist.');
      }

      const revision = await store.getRevision(id, parsed.data);
      if (!revision) throw httpError(404, 'not_found', 'That version does not exist.');

      await restoreRevision(collab, store, access.document, revision, {
        id: user.id,
        name: user.name,
      });
      const updated = await store.get(id);
      return toDetail({ ...access, document: updated ?? access.document });
    },
  );

  // Sharing -----------------------------------------------------------------

  app.get<{ Params: { id: string } }>('/api/documents/:id/sharing', async (request) => {
    const id = parseId(request.params.id);
    const { access } = await requireAccess(store, request, id, MANAGE_ROLES);
    return buildSharing(store, access);
  });

  app.post<{ Params: { id: string } }>('/api/documents/:id/members', async (request) => {
    const id = parseId(request.params.id);
    const { access } = await requireAccess(store, request, id, MANAGE_ROLES);

    const parsed = inviteSchema.safeParse(request.body ?? {});
    if (!parsed.success) throw httpError(400, 'invalid_request', 'Enter a valid email and role.');

    const invitee = await store.getUserByEmail(parsed.data.email);
    if (!invitee) {
      throw httpError(
        404,
        'user_not_found',
        'No Docollab account uses that email yet. Ask them to sign up first.',
      );
    }
    if (invitee.id === access.document.ownerId) {
      throw httpError(409, 'already_owner', 'That person already owns this document.');
    }

    await store.upsertMember(id, invitee.id, parsed.data.role as ShareRole);
    return buildSharing(store, access);
  });

  app.patch<{ Params: { id: string; userId: string } }>(
    '/api/documents/:id/members/:userId',
    async (request) => {
      const id = parseId(request.params.id);
      const { access } = await requireAccess(store, request, id, MANAGE_ROLES);

      const target = userIdSchema.safeParse(request.params.userId);
      if (!target.success) throw httpError(404, 'not_found', 'That member no longer exists.');
      if (target.data === access.document.ownerId) {
        throw httpError(409, 'already_owner', 'The owner’s role cannot be changed.');
      }

      const parsed = memberRoleSchema.safeParse(request.body ?? {});
      if (!parsed.success) throw httpError(400, 'invalid_request', 'Choose a valid role.');

      const members = await store.listMembers(id);
      if (!members.some((member) => member.userId === target.data)) {
        throw httpError(404, 'not_found', 'That member no longer exists.');
      }

      await store.upsertMember(id, target.data, parsed.data.role as ShareRole);
      return buildSharing(store, access);
    },
  );

  app.delete<{ Params: { id: string; userId: string } }>(
    '/api/documents/:id/members/:userId',
    async (request) => {
      const id = parseId(request.params.id);
      const { access } = await requireAccess(store, request, id, MANAGE_ROLES);

      const target = userIdSchema.safeParse(request.params.userId);
      if (!target.success) throw httpError(404, 'not_found', 'That member no longer exists.');
      if (target.data === access.document.ownerId) {
        throw httpError(409, 'already_owner', 'The owner cannot be removed.');
      }

      await store.removeMember(id, target.data);
      return buildSharing(store, access);
    },
  );

  app.put<{ Params: { id: string } }>('/api/documents/:id/share-link', async (request) => {
    const id = parseId(request.params.id);
    const { access } = await requireAccess(store, request, id, MANAGE_ROLES);

    const parsed = shareLinkSchema.safeParse(request.body ?? {});
    if (!parsed.success) throw httpError(400, 'invalid_request', 'Choose a valid link role.');

    await store.setShareLink(
      id,
      parsed.data.role === 'off' ? null : (parsed.data.role as ShareRole),
    );
    return buildSharing(store, access);
  });

  // Health ------------------------------------------------------------------

  app.get('/healthz', async () => {
    const documents = await store.countDocuments();
    documentsTotal.set(documents);
    return {
      status: 'ok',
      service: 'docollab-server',
      instance: config.INSTANCE_ID,
      uptimeSeconds: Math.round(process.uptime()),
      documents,
      storage: store.persisted ? 'postgres' : 'memory',
      scaling: config.REDIS_URL ? 'redis' : 'single',
    };
  });

  app.get('/readyz', async (_request, reply) => {
    return reply.send({ status: 'ready' });
  });
}

export type { DocumentStore };
