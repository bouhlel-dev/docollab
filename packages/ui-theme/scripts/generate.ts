import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_SEED } from '../src/constants.js';
import { buildThemeCss } from '../src/tokens.js';

const here = dirname(fileURLToPath(import.meta.url));
const outFile = resolve(here, '../generated/tokens.css');
const seed = process.env.SEED_COLOR?.trim() || DEFAULT_SEED;

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, buildThemeCss(seed), 'utf8');

console.log(`[ui-theme] wrote ${outFile} from seed ${seed}`);
