import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, '..', 'screenshots');
await mkdir(outDir, { recursive: true });

const BASE = process.env.SCREENSHOT_BASE ?? 'http://localhost:5173';
const DOC = process.env.SCREENSHOT_DOC ?? 'demo-atlas';
const EMAIL = process.env.SCREENSHOT_EMAIL ?? 'demo@docollab.dev';
const PASSWORD = process.env.SCREENSHOT_PASSWORD ?? 'docollab-demo';

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  colorScheme: 'light',
  reducedMotion: 'reduce',
  locale: 'en-US',
});
const page = await context.newPage();
page.setDefaultTimeout(20_000);

async function setPrefs(locale) {
  await page.evaluate((loc) => {
    localStorage.setItem('docollab.locale', loc);
    localStorage.setItem('docollab.theme', 'light');
  }, locale);
}

async function goto(path, { ready } = {}) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  if (ready) await page.waitForSelector(ready, { state: 'visible' });
}

async function setLocale(locale) {
  await setPrefs(locale);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
}

async function shoot(name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(outDir, `${name}.png`), fullPage: true });
  console.log('captured', name);
}

async function closeDialog() {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
}

// --- Auth screens (fresh, unauthenticated) ---
await goto('/signin');
await setPrefs('en');
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('text=Welcome back', { state: 'visible' }).catch(() => {});
await shoot('01-signin-en');

await goto('/signup');
await page.waitForSelector('text=Create your account', { state: 'visible' }).catch(() => {});
await shoot('02-signup-en');

// --- Sign in ---
await goto('/signin');
await page.locator('input[type="email"]').fill(EMAIL);
await page.locator('input[type="password"]').fill(PASSWORD);
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForURL(`${BASE}/`, { timeout: 20_000 });
await page.waitForSelector('text=Documents', { state: 'visible' });
await page.waitForTimeout(600);

// --- English ---
await setPrefs('en');
await goto('/', { ready: 'text=Documents' });
await page.waitForTimeout(600);
await shoot('03-documents-en');

await goto(`/doc/${DOC}`);
await page.waitForSelector('.ProseMirror', { state: 'visible' });
await page.waitForTimeout(1200);
await shoot('04-editor-en');

// Share dialog
await page.getByRole('button', { name: 'Share', exact: true }).click();
await page.waitForSelector('[role="dialog"]');
await page.waitForTimeout(600);
await shoot('05-share-dialog-en');
await closeDialog();

// Version history
await page.getByRole('button', { name: 'Version history' }).click();
await page.waitForSelector('[role="dialog"]');
await page.waitForTimeout(700);
await shoot('06-version-history-en');
await closeDialog();

// Shared page
await goto('/shared', { ready: 'h1' });
await page.waitForTimeout(500);
await shoot('08-shared-en');

// Not found
await goto('/this-page-does-not-exist');
await page.waitForTimeout(400);
await shoot('09-not-found-en');

// Settings (from the grid, where the navigation settings button exists)
await goto('/', { ready: 'text=Documents' });
await page.getByRole('button', { name: 'Open settings' }).first().click();
await page.waitForSelector('[role="dialog"]');
await page.waitForTimeout(500);
await shoot('10-settings-en');
await closeDialog();

// --- French ---
await goto('/', { ready: 'h1' });
await setLocale('fr');
await page.waitForTimeout(600);
await shoot('11-documents-fr');

await page.getByRole('button', { name: 'Ouvrir les paramètres' }).first().click();
await page.waitForSelector('[role="dialog"]');
await page.waitForTimeout(500);
await shoot('12-settings-fr');
await closeDialog();

await goto(`/doc/${DOC}`);
await page.waitForSelector('.ProseMirror', { state: 'visible' });
await page.waitForTimeout(1200);
await shoot('13-editor-fr');

// --- Japanese ---
await goto('/', { ready: 'h1' });
await setLocale('ja');
await page.waitForTimeout(600);
await shoot('14-documents-ja');

await page.getByRole('button', { name: '設定を開く' }).first().click();
await page.waitForSelector('[role="dialog"]');
await page.waitForTimeout(500);
await shoot('15-settings-ja');
await closeDialog();

await goto(`/doc/${DOC}`);
await page.waitForSelector('.ProseMirror', { state: 'visible' });
await page.waitForTimeout(1200);
await shoot('16-editor-ja');

// Restore English preference at the end.
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' }).catch(() => {});
await setLocale('en').catch(() => {});

await browser.close();
console.log('Screenshots written to', outDir);
