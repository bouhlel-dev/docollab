import Fastify, {
  LogController,
  type FastifyBaseLogger,
  type FastifyError,
  type FastifyInstance,
} from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { logger } from './logger.js';
import { closePool, createPool, migrate, type Db } from './db.js';
import { InMemoryDocumentStore, type DocumentStore } from './store.js';
import { PostgresDocumentStore } from './postgresStore.js';
import { createCollabServer, type CollabServer } from './collab.js';
import { createRedisExtension } from './redis.js';
import { registerDocumentRoutes } from './routes.js';
import { HttpError } from './errors.js';
import {
  documentsTotal,
  httpRequestDurationSeconds,
  httpRequestsTotal,
  metricsRegistry,
} from './metrics.js';

export interface AppContext {
  app: FastifyInstance;
  store: DocumentStore;
  collab: CollabServer;
}

function isAllowedOrigin(origin: string): boolean {
  if (origin === config.WEB_ORIGIN) return true;
  if (config.NODE_ENV !== 'production') {
    return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  }
  return false;
}

export async function buildApp(): Promise<AppContext> {
  let db: Db | null = null;
  let store: DocumentStore;

  if (config.DATABASE_URL) {
    db = createPool(logger);
    await migrate(db, logger);
    const pgStore = new PostgresDocumentStore(db, logger);
    await pgStore.init();
    store = pgStore;
  } else {
    store = new InMemoryDocumentStore();
    await store.init();
    logger.warn('DATABASE_URL not set; using in-memory store (data lost on restart)');
  }

  const redis = createRedisExtension(logger);
  if (redis) {
    logger.info(
      { instance: config.INSTANCE_ID, prefix: config.REDIS_PREFIX },
      'redis scaling enabled',
    );
  } else {
    logger.warn('REDIS_URL not set; collaboration is limited to this process');
  }

  const collab = createCollabServer({
    store,
    logger,
    extensions: redis ? [redis] : [],
  });
  const wss = new WebSocketServer({ noServer: true });

  const app = Fastify({
    loggerInstance: logger as FastifyBaseLogger,
    trustProxy: true,
    bodyLimit: 256 * 1024,
    logController: new LogController({
      disableRequestLogging: config.NODE_ENV === 'test',
    }),
  });

  await app.register(cors, {
    credentials: true,
    origin(origin, callback) {
      if (!origin || isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin is not allowed'), false);
    },
  });

  await app.register(cookie);

  app.addHook('onResponse', (request, reply) => {
    const route = request.routeOptions.url ?? 'unmatched';
    const status = String(reply.statusCode);
    const method = request.method;
    httpRequestsTotal.inc({ method, route, status });
    const seconds = reply.elapsedTime / 1000;
    if (Number.isFinite(seconds) && seconds >= 0) {
      httpRequestDurationSeconds.observe({ method, route, status }, seconds);
    }
  });

  app.get('/metrics', async (_request, reply) => {
    documentsTotal.set(await store.countDocuments());
    reply.header('content-type', metricsRegistry.contentType);
    return metricsRegistry.metrics();
  });

  registerDocumentRoutes(app, store, collab);

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof HttpError) {
      return reply
        .code(error.statusCode)
        .send({ error: error.code, message: error.message, statusCode: error.statusCode });
    }

    const statusCode =
      error.statusCode && error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500;

    if (statusCode >= 500) {
      request.log.error({ err: error }, 'unhandled request error');
    }

    reply.code(statusCode).send({
      error: statusCode >= 500 ? 'internal_error' : 'request_error',
      message:
        statusCode >= 500 ? 'Something went wrong on our side.' : error.message || 'Bad request.',
      statusCode,
    });
  });

  app.setNotFoundHandler((_request, reply) => {
    reply.code(404).send({
      error: 'not_found',
      message: 'Route not found.',
      statusCode: 404,
    });
  });

  app.server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (!pathname.startsWith('/collab')) {
      socket.destroy();
      return;
    }

    const origin = request.headers.origin;
    if (origin && !isAllowedOrigin(origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (websocket) => {
      collab.handleConnection(websocket, request);
    });
  });

  app.addHook('onClose', async () => {
    for (const client of wss.clients) {
      client.close(1001, 'Server shutting down');
    }
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    await collab.destroy();
    await closePool(db);
  });

  return { app, store, collab };
}
