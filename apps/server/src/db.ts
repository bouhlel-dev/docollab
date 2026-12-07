import pg from 'pg';
import type { Logger } from 'pino';
import { config } from './config.js';

export type Db = pg.Pool;

export function createPool(logger: Logger): Db {
  const pool = new pg.Pool({
    connectionString: config.DATABASE_URL,
    max: config.DATABASE_POOL_MAX,
    ssl: config.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });

  pool.on('error', (error) => {
    logger.error({ err: error }, 'unexpected postgres pool error');
  });

  return pool;
}

export async function migrate(db: Db, logger: Logger): Promise<void> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            uuid PRIMARY KEY,
      email         text NOT NULL UNIQUE,
      name          text NOT NULL,
      password_hash text NOT NULL,
      created_at    timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash text PRIMARY KEY,
      user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(),
      expires_at timestamptz NOT NULL
    );
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires_at);
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS documents (
      id            text PRIMARY KEY,
      title         text NOT NULL,
      owner_id      text NOT NULL,
      owner_name    text NOT NULL,
      role          text NOT NULL DEFAULT 'owner',
      snapshot      bytea,
      created_at    timestamptz NOT NULL DEFAULT now(),
      updated_at    timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS document_revisions (
      id              uuid PRIMARY KEY,
      document_id     text NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      label           text NOT NULL,
      author_id       text NOT NULL,
      author_name     text NOT NULL,
      word_count      integer NOT NULL DEFAULT 0,
      character_count integer NOT NULL DEFAULT 0,
      snapshot        bytea NOT NULL,
      created_at      timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS document_revisions_document_created_idx
      ON document_revisions (document_id, created_at DESC);
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS document_members (
      document_id text NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role        text NOT NULL CHECK (role IN ('editor', 'viewer')),
      created_at  timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (document_id, user_id)
    );
  `);

  await db.query(`
    CREATE INDEX IF NOT EXISTS document_members_user_idx
      ON document_members (user_id);
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS document_share_links (
      document_id text PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
      token       text NOT NULL UNIQUE,
      role        text NOT NULL CHECK (role IN ('editor', 'viewer')),
      created_at  timestamptz NOT NULL DEFAULT now(),
      updated_at  timestamptz NOT NULL DEFAULT now()
    );
  `);

  logger.info('database migrations complete');
}

export async function closePool(db: Db | null): Promise<void> {
  if (db) await db.end();
}
