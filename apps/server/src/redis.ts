import RedisClient from 'ioredis';
import { Redis } from '@hocuspocus/extension-redis';
import type { Logger } from 'pino';
import { config } from './config.js';

/**
 * Horizontal scaling for the collaboration server.
 *
 * Without Redis each Node process only knows about the clients connected to
 * itself. With the Hocuspocus Redis extension, document updates, awareness
 * (presence/cursors), and stateless broadcasts are published to Redis and
 * replayed on every other instance. A Redlock-serialised store hook also makes
 * sure only one instance persists a document at a time.
 *
 * Returns `null` when `REDIS_URL` is unset, preserving single-process mode.
 */
export function createRedisExtension(logger: Logger): Redis | null {
  const url = config.REDIS_URL;
  if (!url) return null;

  const safeUrl = url.replace(/\/\/([^@/]+)@/, '//***@');

  return new Redis({
    identifier: config.INSTANCE_ID,
    prefix: config.REDIS_PREFIX,
    // The persistence lock must outlive a slow Postgres write.
    lockTimeout: 5_000,
    // Give late updates a moment to arrive before unloading a document.
    disconnectDelay: 1_000,
    createClient: () => {
      // The extension closes these clients in its onDestroy hook.
      const client = new RedisClient(url, {
        maxRetriesPerRequest: null,
        retryStrategy: (attempt) => Math.min(attempt * 200, 2_000),
      });
      client.on('error', (error) => {
        logger.error({ err: error, redis: safeUrl }, 'redis connection error');
      });
      client.once('ready', () => {
        logger.info({ redis: safeUrl, instance: config.INSTANCE_ID }, 'redis connected');
      });
      return client;
    },
  });
}
