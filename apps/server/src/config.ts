import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  HOST: z.string().min(1).default('0.0.0.0'),
  WEB_ORIGIN: z.string().url().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  INSTANCE_ID: z.string().min(1).default('server-1'),

  /** Postgres connection. Without it the server falls back to in-memory mode. */
  DATABASE_URL: z.string().url().optional(),
  DATABASE_SSL: z.enum(['true', 'false']).default('false'),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
  /**
   * Redis connection for horizontal scaling. When set, document updates,
   * awareness, and stateless messages are shared with every other server
   * instance on the same Redis prefix. Omit for a single-instance server.
   */
  REDIS_URL: z.string().url().optional(),
  REDIS_PREFIX: z.string().min(1).default('docollab'),
  /** Number of versions kept per document. */
  VERSION_HISTORY_LIMIT: z.coerce.number().int().min(5).max(500).default(100),
  /** Lifetime of a signed-in browser session. */
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
});

export type AppConfig = z.infer<typeof envSchema>;

export const config: AppConfig = envSchema.parse(process.env);
