import { createHash, randomBytes } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { config } from './config.js';
import { httpError } from './errors.js';
import type { DocumentStore, UserRecord } from './store.js';

export const SESSION_COOKIE = 'docollab_session';

export const SESSION_TTL_MS = config.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function createSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function sessionCookieOptions(): {
  httpOnly: boolean;
  sameSite: 'lax';
  secure: boolean;
  path: string;
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

/** Minimal cookie header parser for the WebSocket upgrade request. */
export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    const raw = part.slice(index + 1).trim();
    try {
      cookies[name] = decodeURIComponent(raw);
    } catch {
      cookies[name] = raw;
    }
  }
  return cookies;
}

export async function userForSessionToken(
  store: DocumentStore,
  token: string,
): Promise<UserRecord | null> {
  const session = await store.getSession(hashToken(token));
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await store.deleteSession(hashToken(token));
    return null;
  }
  return session.user;
}

export async function currentUser(
  store: DocumentStore,
  request: FastifyRequest,
): Promise<UserRecord | null> {
  const token =
    request.cookies[SESSION_COOKIE] ??
    parseCookieHeader(request.headers.cookie)[SESSION_COOKIE];
  if (!token) return null;
  return userForSessionToken(store, token);
}

export async function requireUser(
  store: DocumentStore,
  request: FastifyRequest,
): Promise<UserRecord> {
  const user = await currentUser(store, request);
  if (!user) throw httpError(401, 'signin_required', 'Sign in to continue.');
  return user;
}

/** Creates a session row and writes the HttpOnly cookie onto the response. */
export async function startSession(
  store: DocumentStore,
  reply: FastifyReply,
  user: UserRecord,
): Promise<void> {
  const token = createSessionToken();
  const now = new Date();
  await store.createSession({
    tokenHash: hashToken(token),
    userId: user.id,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
  });
  reply.setCookie(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function endSession(
  store: DocumentStore,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const token =
    request.cookies[SESSION_COOKIE] ??
    parseCookieHeader(request.headers.cookie)[SESSION_COOKIE];
  if (token) await store.deleteSession(hashToken(token));
  reply.clearCookie(SESSION_COOKIE, { path: '/' });
}
