import path from 'node:path';
import { startServer, launchBrowser, newGamePage } from './helpers.mjs';
const srv = await startServer('dist');
const browser = await launchBrowser();
const { page, errors } = await newGamePage(browser, srv.url + '/?low=1', { settle: 800 });
await page.click('[data-action="solo"]');
await page.waitForTimeout(200);
await page.click('#btn-kickoff');
await page.waitForTimeout(400);
await page.evaluate(() => window.__fcw.simulate(2.5));
const s0 = await page.evaluate(() => window.__fcw.snapshot());
console.log('before', JSON.stringify({ phase: s0.phase, active: s0.active, p4: s0.players[0][4], carrier: s0.carrier }));
await page.keyboard.down('KeyD');
for (let i = 0; i < 4; i++) {
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => ({ keys: [...window.__fcw.input.keys], kb1: window.__fcw.input.kb1.moveX, snap: window.__fcw.snapshot() }));
  console.log(i, 'keys', st.keys.join(','), 'kb1', st.kb1, 'p4', JSON.stringify(st.snap.players[0][4]), 'active', st.snap.active[0], 'carrier', st.snap.carrier, 'phase', st.snap.phase);
}
await page.keyboard.up('KeyD');
console.log('errors', errors);
await browser.close(); await srv.close();
