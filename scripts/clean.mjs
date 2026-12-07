import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

const targets = [
  'apps/server/dist',
  'apps/web/dist',
  'packages/shared/dist',
  'packages/crdt/dist',
  'playwright-report',
  'test-results',
  'coverage',
];

for (const target of targets) {
  const path = resolve(root, target);
  await rm(path, { recursive: true, force: true });
  console.log(`cleaned ${target}`);
}
