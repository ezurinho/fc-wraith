// Final screenshots for docs and the report. Run: npm run shots
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer, launchBrowser, newGamePage, shot } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'shots');
const srv = await startServer(path.join(root, 'dist'));
const browser = await launchBrowser();
const { page, errors } = await newGamePage(browser, srv.url, { settle: 2200 });

// 1. menu
await shot(page, out, '01-menu.png');

// 2. team select
await page.click('[data-action="solo"]');
await page.waitForTimeout(600);
await shot(page, out, '02-select.png');

// 3. kickoff + play
await page.click('#btn-kickoff');
await page.waitForTimeout(700);
await shot(page, out, '03-kickoff.png');
await page.evaluate(() => window.__fcw.simulate(2.6));
await page.waitForTimeout(400);
await page.keyboard.down('KeyD');
await page.waitForTimeout(1400);
await page.keyboard.up('KeyD');
await page.evaluate(() => window.__fcw.simulate(0.6));
await page.waitForTimeout(500);
await shot(page, out, '04-play.png');

// 4. charge shot
await page.evaluate(() => {
  const m = window.__fcw.match;
  const p = m.teams[0].players[m.teams[0].active];
  p.state = 'idle'; p.stateTime = 0;
  m.carrier = p; m.ball.x = p.x; m.ball.z = p.z + 0.5; m.ball.vx = 0; m.ball.vz = 0;
});
await page.keyboard.down('KeyK');
await page.waitForTimeout(700);
await shot(page, out, '05-charge.png');
await page.keyboard.up('KeyK');
await page.waitForTimeout(400);

// 5. player close-up
await page.evaluate(() => window.__fcw.photo([2.6, 1.5, -3.4], [0, 1.0, -0.6]));
await page.waitForTimeout(900);
await shot(page, out, '10-player-closeup.png');

// 6. goal close-up
await page.evaluate(() => window.__fcw.photo([5.5, 2.4, 26.5], [0, 1.2, 34]));
await page.waitForTimeout(900);
await shot(page, out, '11-goal-closeup.png');

// 7. goal celebration (real camera)
await page.evaluate(() => { window.__fcw.photo(null); window.__fcw.forceGoal(1); });
await page.waitForTimeout(4200);
await shot(page, out, '13-goal-celebration.png');

// 8. local 2P select
await page.evaluate(() => window.__fcw.app.quitToMenu());
await page.waitForTimeout(1000);
await page.click('[data-action="local"]');
await page.waitForTimeout(1300);
await shot(page, out, '14-local2p.png');

// 9. online lobby
await page.click('#btn-select-back');
await page.waitForTimeout(700);
await page.click('[data-action="online"]');
await page.waitForTimeout(1000);
await shot(page, out, '15-online.png');

// 10. cup run
await page.click('#btn-online-back');
await page.waitForTimeout(700);
await page.click('[data-action="cup"]');
await page.waitForTimeout(800);
await shot(page, out, '16-cup.png');
await page.click('#btn-cup-start');
await page.waitForTimeout(800);
await shot(page, out, '17-cup-run.png');
await page.click('#btn-cup-back');
await page.waitForTimeout(600);

// 11. career: play a quick 3-0 match so the record has data
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#btn-kickoff');
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.simulate(2.5));
await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); });
await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
await page.evaluate(() => window.__fcw.simulate(0.2));
await page.waitForTimeout(700);
await page.click('#btn-result-menu');
await page.waitForTimeout(700);
await page.click('[data-action="stats"]');
await page.waitForTimeout(800);
await shot(page, out, '18-career.png');

console.log('errors:', errors.length ? errors : 'none');
await browser.close();
await srv.close();
