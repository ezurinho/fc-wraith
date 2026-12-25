// Check the live site: home, evolution page, images and console errors.
// Run: node tests/live.mjs   (set LIVE_URL to test another URL)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser, shot } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = (process.env.LIVE_URL || 'https://fc-wraith.ezurinho.workers.dev').replace(/\/$/, '');
const out = path.join(root, 'shots', 'live');
let failed = 0;
const check = (ok, name, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
  if (!ok) failed++;
};

const health = await fetch(LIVE + '/api/health').then((r) => r.json()).catch(() => null);
check(!!health && health.ok === true, 'live health', JSON.stringify(health));
const ver = await fetch(LIVE + '/version.json').then((r) => r.json()).catch(() => null);
check(!!ver && !!ver.version, 'live version', JSON.stringify(ver));
check(!!ver && ver.name === 'WRAITH FC', 'live name', JSON.stringify(ver && ver.name));

const browser = await launchBrowser();
try {
  // home
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(LIVE + '/', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  check(await page.locator('#screen-menu').isVisible(), 'home: menu visible');
  check(await page.locator('canvas').count() > 0, 'home: canvas present');
  const title = await page.title();
  check(title.includes('WRAITH FC'), 'home: title', title);
  await shot(page, out, 'live-home.png');
  check(errors.length === 0, 'home: no console errors', errors.slice(0, 3).join(' | '));
  await ctx.close();

  // evolution page
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page2 = await ctx2.newPage();
  const errors2 = [];
  page2.on('pageerror', (e) => errors2.push('pageerror: ' + e.message));
  page2.on('console', (m) => { if (m.type() === 'error') errors2.push('console: ' + m.text()); });
  const resp = await page2.goto(LIVE + '/evolution.html', { waitUntil: 'load' });
  await page2.waitForTimeout(1200);
  check(resp && resp.ok(), 'evolution: loads', String(resp && resp.status()));
  check((await page2.title()).includes('WRAITH FC'), 'evolution: title', await page2.title());
  const imgs = await page2.evaluate(() => Array.from(document.images).map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 })));
  check(imgs.length > 0 && imgs.every((i) => i.ok), 'evolution: images loaded', JSON.stringify(imgs));
  await shot(page2, out, 'live-evolution.png');
  check(errors2.length === 0, 'evolution: no console errors', errors2.slice(0, 3).join(' | '));
  await ctx2.close();
} finally {
  await browser.close();
}
console.log(failed === 0 ? 'LIVE CHECK PASSED' : `${failed} LIVE CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
