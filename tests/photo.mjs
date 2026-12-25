// Close-up renders for review.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer, launchBrowser, newGamePage, shot } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'shots');
const srv = await startServer(path.join(root, 'dist'));
const browser = await launchBrowser();
const { page, errors } = await newGamePage(browser, srv.url, { settle: 1500 });

await page.click('[data-action="solo"]');
await page.waitForTimeout(300);
await page.click('#btn-kickoff');
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.simulate(2.6));
await page.waitForTimeout(400);

// player close-up at kickoff
await page.evaluate(() => window.__fcw.photo([2.6, 1.5, -3.4], [0, 1.0, -0.6]));
await page.waitForTimeout(700);
await shot(page, out, '10-player-closeup.png');

// goal close-up
await page.evaluate(() => window.__fcw.photo([5.5, 2.4, 26.5], [0, 1.2, 34]));
await page.waitForTimeout(700);
await shot(page, out, '11-goal-closeup.png');

// wide stadium
await page.evaluate(() => window.__fcw.photo([-40, 32, -44], [0, 2, 0]));
await page.waitForTimeout(700);
await shot(page, out, '12-stadium-wide.png');

// goal celebration
await page.evaluate(() => { window.__fcw.photo(null); window.__fcw.forceGoal(1); });
await page.waitForTimeout(1300);
await shot(page, out, '13-goal-celebration.png');

console.log('errors:', errors.length ? errors : 'none');
await browser.close();
await srv.close();
