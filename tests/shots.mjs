// Take screenshots of the main screens for review.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer, launchBrowser, newGamePage, shot } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'shots');
const srv = await startServer(path.join(root, 'dist'));
const browser = await launchBrowser();
const { page, errors } = await newGamePage(browser, srv.url, { settle: 1800 });

await shot(page, out, '01-menu.png');

await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await shot(page, out, '02-select.png');

await page.click('#btn-kickoff');
await page.waitForTimeout(900);
await shot(page, out, '03-kickoff.png');

await page.waitForTimeout(2200);
await page.keyboard.down('KeyD');
await page.waitForTimeout(1400);
await page.keyboard.up('KeyD');
await shot(page, out, '04-play.png');

// shoot
await page.keyboard.down('KeyK');
await page.waitForTimeout(600);
await shot(page, out, '05-charge.png');
await page.keyboard.up('KeyK');
await page.waitForTimeout(500);
await shot(page, out, '06-shot.png');

console.log('errors:', errors.length ? errors : 'none');
const snap = await page.evaluate(() => window.__fcw.snapshot());
console.log('snap:', JSON.stringify({ state: snap.state, phase: snap.phase, score: snap.score, time: snap.time, ball: snap.ball }));
await browser.close();
await srv.close();
