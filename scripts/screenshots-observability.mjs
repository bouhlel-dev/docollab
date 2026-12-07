import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, '..', 'screenshots');
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.setDefaultTimeout(30_000);

async function fullPage(name) {
  await page.waitForTimeout(800);
  await page.screenshot({ path: resolve(outDir, name), fullPage: true });
  console.log('captured', name);
}

// Prometheus targets
await page.goto('http://localhost:9090/targets', { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await fullPage('16-prometheus-targets.png');

// Prometheus graph
await page.goto('http://localhost:9090/graph?g0.expr=rate(docollab_http_requests_total%5B1m%5D)&g0.tab=0&g0.display_mode=lines&g0.show_exemplars=0&g0.range_input=15m', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
// execute the expression
const execute = page.getByRole('button', { name: 'Execute' });
if (await execute.count()) { await execute.click().catch(() => {}); }
await page.waitForTimeout(2000);
await fullPage('17-prometheus-graph.png');

// Grafana login
await page.goto('http://localhost:3003/login', { waitUntil: 'networkidle' });
await page.locator('input[name="user"]').fill('admin');
await page.locator('input[name="password"]').fill('docollab');
await page.getByRole('button', { name: 'Log in' }).click();
await page.waitForLoadState('networkidle');
await page.waitForTimeout(1500);

// Dashboard
await page.goto('http://localhost:3003/d/docollab-overview/docollab-overview', { waitUntil: 'networkidle' });
await page.waitForTimeout(2500);
await fullPage('18-grafana-dashboard.png');

// Also capture Grafana datasource / full dashboard scrolled via full page is already done; capture metrics endpoint page too
await page.goto('http://localhost:3001/metrics', { waitUntil: 'load' });
await page.waitForTimeout(500);
await fullPage('19-metrics-endpoint.png');

await browser.close();
console.log('done');