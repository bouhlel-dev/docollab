import type { ShareRole } from '@docollab/shared';

/**
 * Stable ids make the seeded workspace idempotent across restarts and give the
 * README a predictable demo account to document.
 */
export const DEMO_USER_ID = '11111111-1111-4111-8111-111111111111';
export const TEAMMATE_USER_ID = '22222222-2222-4222-8222-222222222222';

export const DEMO_EMAIL = 'demo@docollab.dev';
export const TEAMMATE_EMAIL = 'teammate@docollab.dev';
export const DEMO_PASSWORD = 'docollab-demo';
export const DEMO_NAME = 'Avery Chen';
export const TEAMMATE_NAME = 'Mika Tanaka';

export interface SeedAccount {
  id: string;
  email: string;
  name: string;
  password: string;
}

export const seedAccounts: SeedAccount[] = [
  {
    id: DEMO_USER_ID,
    email: DEMO_EMAIL,
    name: DEMO_NAME,
    password: DEMO_PASSWORD,
  },
  {
    id: TEAMMATE_USER_ID,
    email: TEAMMATE_EMAIL,
    name: TEAMMATE_NAME,
    password: DEMO_PASSWORD,
  },
];

export interface SeedMembership {
  documentId: string;
  userId: string;
  role: ShareRole;
}

export const seedMemberships: SeedMembership[] = [
  { documentId: 'demo-atlas', userId: TEAMMATE_USER_ID, role: 'editor' },
  { documentId: 'demo-design-review', userId: TEAMMATE_USER_ID, role: 'viewer' },
];
