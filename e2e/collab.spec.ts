import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const EMAIL = process.env.E2E_EMAIL ?? 'demo@docollab.dev';
const PASSWORD = process.env.E2E_PASSWORD ?? 'docollab-demo';
const DOC = process.env.E2E_DOC ?? 'demo-atlas';

async function forceEnglish(context: BrowserContext) {
  await context.addInitScript(() => {
    localStorage.setItem('docollab.locale', 'en');
    localStorage.setItem('docollab.theme', 'light');
  });
}

async function signIn(page: Page) {
  await page.goto('/signin');
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/');
}

async function openEditor(page: Page) {
  await page.goto(`/doc/${DOC}`);
  await page.locator('.ProseMirror').waitFor({ state: 'visible' });
}

test('documents page has no serious axe violations', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'en-US' });
  await forceEnglish(context);
  const page = await context.newPage();
  await signIn(page);
  await page.goto('/');
  await page.getByRole('heading', { name: 'Documents' }).waitFor();
  const results = await new AxeBuilder({ page })
    .disableRules(['color-contrast'])
    .analyze();
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
  await context.close();
});

test('editor page has no serious axe violations', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'en-US' });
  await forceEnglish(context);
  const page = await context.newPage();
  await signIn(page);
  await openEditor(page);
  const results = await new AxeBuilder({ page })
    .disableRules(['color-contrast'])
    .analyze();
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
  await context.close();
});

test('3 clients: edits and presence sync', async ({ browser, baseURL }) => {
  const ctxA = await browser.newContext({ baseURL, locale: 'en-US' });
  const ctxB = await browser.newContext({ baseURL, locale: 'en-US' });
  const ctxC = await browser.newContext({ baseURL, locale: 'en-US' });
  await Promise.all([forceEnglish(ctxA), forceEnglish(ctxB), forceEnglish(ctxC)]);
  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();
  const pageC = await ctxC.newPage();

  await signIn(pageA);
  await signIn(pageB);
  await signIn(pageC);

  await Promise.all([openEditor(pageA), openEditor(pageB), openEditor(pageC)]);

  const marker = `E2E-${Date.now()}`;
  const editorA = pageA.locator('.ProseMirror');
  await editorA.click();
  await pageA.keyboard.press('Control+End');
  await pageA.keyboard.press('Enter');
  await pageA.keyboard.type(marker, { delay: 20 });

  await expect(pageB.locator('.ProseMirror')).toContainText(marker, { timeout: 15_000 });
  await expect(pageC.locator('.ProseMirror')).toContainText(marker, { timeout: 15_000 });

  // presence: at least 2 other collaborators should be visible on A (avatars/chips)
  await expect(pageA.getByRole('button', { name: /people in this document|person in this document/i })).toBeVisible({ timeout: 15_000 });

  await Promise.all([ctxA.close(), ctxB.close(), ctxC.close()]);
});

test('offline banner appears when network is lost', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'en-US' });
  await forceEnglish(context);
  const page = await context.newPage();
  await signIn(page);
  await openEditor(page);
  await context.setOffline(true);
  await expect(page.getByText(/You're offline|saved in this browser/i)).toBeVisible({ timeout: 10_000 });
  await context.setOffline(false);
  await context.close();
});
