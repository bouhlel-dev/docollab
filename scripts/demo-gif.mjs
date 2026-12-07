import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, '..', 'screenshots');
await mkdir(outDir, { recursive: true });

const BASE = process.env.SCREENSHOT_BASE ?? 'http://localhost:5173';
const DOC = process.env.SCREENSHOT_DOC ?? 'demo-atlas';
const EMAIL = process.env.SCREENSHOT_EMAIL ?? 'demo@docollab.dev';
const PASSWORD = process.env.SCREENSHOT_PASSWORD ?? 'docollab-demo';
const videoDir = resolve(outDir, '.video');

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1,
  colorScheme: 'light',
  locale: 'en-US',
  recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } },
});
const page = await context.newPage();
page.setDefaultTimeout(20_000);

await page.goto(`${BASE}/signin`, { waitUntil: 'networkidle' });
await page.locator('input[type="email"]').fill(EMAIL);
await page.locator('input[type="password"]').fill(PASSWORD);
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForURL(`${BASE}/`);
await page.waitForTimeout(600);

await page.goto(`${BASE}/doc/${DOC}`, { waitUntil: 'networkidle' });
await page.waitForSelector('.ProseMirror', { state: 'visible' });
await page.waitForTimeout(800);

const editor = page.locator('.ProseMirror');
await editor.click();
await page.keyboard.press('Control+End');
await page.keyboard.type(' Real-time collaboration with Yjs.', { delay: 35 });
await page.waitForTimeout(800);
await page.getByRole('button', { name: 'Version history' }).click();
await page.waitForSelector('[role="dialog"]');
await page.waitForTimeout(1200);
await page.keyboard.press('Escape');
await page.waitForTimeout(400);

const video = page.video();
await context.close();
await browser.close();

const webm = await video?.path();
if (!webm) throw new Error('No video recorded');

const gif = resolve(outDir, 'demo.gif');
const palette = resolve(outDir, '.palette.png');
const ffmpeg = process.env.FFMPEG ?? 'C:\\ffmpeg\\bin\\ffmpeg.exe';

const p1 = spawnSync(ffmpeg, ['-y', '-i', webm, '-vf', 'fps=10,scale=960:-1:flags=lanczos,palettegen', palette], { stdio: 'inherit' });
if (p1.status !== 0) throw new Error('palette generation failed');
const p2 = spawnSync(ffmpeg, ['-y', '-i', webm, '-i', palette, '-lavfi', 'fps=10,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse', gif], { stdio: 'inherit' });
if (p2.status !== 0) throw new Error('gif generation failed');

console.log('GIF written to', gif);
