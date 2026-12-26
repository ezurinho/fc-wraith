// Final screenshots for docs and the report. Run: npm run shots
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer, launchBrowser, newGamePage, shot } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'shots');
const srv = await startServer(path.join(root, 'dist'));
const browser = await launchBrowser();
const { page, errors } = await newGamePage(browser, srv.url, { settle: 2200 });
const waitScreen = (id) => page.waitForFunction((id) => {
  const el = document.getElementById(id);
  return el && !el.classList.contains('hidden') && getComputedStyle(el).opacity === '1';
}, id, { timeout: 25000 });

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

// 4b. stamina bar, cross and free kick (v1.2)
await page.evaluate(() => {
  const m = window.__fcw.match;
  const p = m.teams[0].players[4];
  m.teams[0].active = 4;
  p.x = 0; p.z = 0; p.yaw = 0; p.state = 'idle'; p.stateTime = 0; p.vx = 0; p.vz = 0; p.stamina = 1;
  m.carrier = p; m.ball.x = 0; m.ball.z = 0.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
  for (const o of m.teams[1].players) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; o.tackleCd = 5; }
});
await page.evaluate(() => window.__fcw.simulate(2.2, [{ moveX: 1, moveY: 0, sprint: true }, null]));
await page.waitForTimeout(450);
await shot(page, out, '19-stamina.png');

await page.evaluate(() => {
  const m = window.__fcw.match;
  const p = m.teams[0].players[4];
  m.teams[0].active = 4;
  p.x = 12; p.z = 6; p.yaw = 0.4; p.state = 'idle'; p.stateTime = 0; p.vx = 0; p.vz = 0;
  m.carrier = p; m.ball.x = 12; m.ball.z = 6.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
  const gk = m.teams[1].players[0]; gk.x = 0; gk.z = 32;
  for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; } }
  m.cross(p, { human: true, dirX: 0.4 });
  m.teams[0].active = 3; m.teams[0].switchLock = 5;
});
await page.evaluate(() => window.__fcw.simulate(0.45));
await page.waitForTimeout(450);
await shot(page, out, '20-cross.png');

await page.evaluate(() => {
  const m = window.__fcw.match;
  m.kickoffGrace = 0; m.crossTarget = null; m.crossTimer = 0;
  const defender = m.teams[0].players[1];
  const carrier = m.teams[1].players[4];
  m.teams[0].active = 1; m.teams[0].switchLock = 5;
  defender.x = 0; defender.z = 0; defender.vx = 0; defender.vz = 0; defender.state = 'idle'; defender.tackleCd = 0;
  carrier.x = 0; carrier.z = 0.7; carrier.vx = 0; carrier.vz = 0; carrier.state = 'stunned'; carrier.stateTime = 0;
  carrier.yaw = 0; carrier.targetYaw = 0; carrier.decisionT = 5;
  m.carrier = carrier; m.lastTouch = carrier;
  m.ball.x = 0; m.ball.z = 2.4; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
  for (const t of m.teams) for (const p of t.players) { if (p !== defender && p !== carrier) { p.x = 18; p.z = -28; p.vx = 0; p.vz = 0; } }
});
await page.keyboard.down('KeyX');
await page.waitForTimeout(180);
await page.keyboard.up('KeyX');
await page.waitForTimeout(250);
await shot(page, out, '21-freekick.png');
await page.evaluate(() => window.__fcw.simulate(1.4));
await page.waitForTimeout(300);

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

// 12. league season: table after one round (v1.3)
await page.click('#btn-stats-back');
await page.waitForTimeout(600);
await page.click('[data-action="season"]');
await page.waitForTimeout(600);
await page.click('#season-league-tabs .pill[data-league="sco"]');
await page.waitForTimeout(300);
await page.click('#season-grid .team-card[data-team="283"]');
await page.waitForTimeout(250);
await page.click('#btn-season-start');
await page.waitForTimeout(500);
await page.click('#btn-season-play');
await page.waitForTimeout(500);
await page.evaluate(() => window.__fcw.simulate(2.5));
await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); });
await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
await page.evaluate(() => window.__fcw.simulate(0.2));
await page.waitForTimeout(500);
await page.click('#btn-rematch');
await waitScreen('screen-season');
await page.waitForTimeout(400);
await shot(page, out, '22-season.png');
await page.click('#btn-season-back');
await page.waitForTimeout(600);

// 13. day stadium (v1.3)
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#theme-row .pill[data-theme="day"]');
await page.waitForTimeout(400);
await page.click('#btn-kickoff');
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.simulate(2.5));
await page.evaluate(() => window.__fcw.photo([-34, 17, -50], [0, 5, 0]));
await page.waitForTimeout(900);
await shot(page, out, '23-day.png');

// 14. rain stadium + knee slide celebration (v1.3)
await page.evaluate(() => { clearInterval(window.__tackleHold); window.__fcw.photo(null); window.__fcw.app.quitToMenu(); });
await page.waitForTimeout(700);
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#theme-row .pill[data-theme="rain"]');
await page.waitForTimeout(400);
await page.click('#btn-kickoff');
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.simulate(2.5));
await page.waitForTimeout(600);
await shot(page, out, '24-rain.png');
await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.match.celebration = 'slide'; });
await page.evaluate(() => window.__fcw.simulate(1.35));
await page.waitForTimeout(300);
await page.evaluate(() => {
  const s = window.__fcw.match.goalScorer;
  const sx = Math.sign(s.x) || 1, sz = Math.sign(s.z) || 1;
  document.getElementById('center-overlay').innerHTML = '';
  window.__fcw.photo([s.x - sx * 3.4, 1.9, s.z - sz * 3.4], [s.x, 0.75, s.z]);
});
await page.waitForTimeout(800);
await shot(page, out, '25-knee-slide.png');

// 15. practice screen (v1.4)
await page.evaluate(() => { window.__fcw.photo(null); window.__fcw.app.quitToMenu(); });
await page.waitForTimeout(700);
await page.click('[data-action="practice"]');
await waitScreen('screen-practice');
await page.click('#practice-theme-row .pill[data-theme="night"]');
await page.waitForTimeout(400);
await shot(page, out, '26-practice.png');

// 16. penalty shootout (v1.4)
await page.click('#btn-penalty-start');
await page.waitForTimeout(1300);
await shot(page, out, '27-penalty.png');

// 17. free kick practice (v1.4)
await page.evaluate(() => window.__fcw.app.quitToMenu());
await page.waitForTimeout(700);
await page.click('[data-action="practice"]');
await waitScreen('screen-practice');
await page.waitForTimeout(300);
await page.click('#btn-freekick-start');
await page.waitForTimeout(1300);
await shot(page, out, '28-freekick.png');

// 18. skills: stepover and volley (v1.4)
await page.evaluate(() => window.__fcw.app.quitToMenu());
await page.waitForTimeout(700);
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#btn-kickoff');
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.simulate(2.5));
await page.waitForTimeout(900);
await page.evaluate(() => {
  const m = window.__fcw.match;
  const p = m.teams[0].players[4];
  m.teams[0].active = 4; m.carrier = p; p.x = 0; p.z = 0; p.vx = 0; p.vz = 0; p.state = 'idle'; p.skillCd = 0;
  m.ball.x = 0; m.ball.z = 0.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
  const o = m.teams[1].players[2]; o.x = 0.5; o.z = 1.2; o.vx = 0; o.vz = 0; o.state = 'idle';
  window.__fcw.photo([-4.4, 2.0, -3.4], [0, 0.8, 0.5]);
});
await page.waitForTimeout(400);
await page.keyboard.down('KeyC');
await page.waitForTimeout(140);
await page.keyboard.up('KeyC');
await shot(page, out, '30-stepover.png');
await page.evaluate(() => window.__fcw.photo(null));
await page.waitForTimeout(700);
await page.evaluate(() => {
  const m = window.__fcw.match;
  m.phase = 'play'; m.phaseTime = 0; m.carrier = null;
  const p = m.teams[0].players[4];
  p.x = 0; p.z = 20; p.vx = 0; p.vz = 0; p.state = 'idle'; p.kickCd = 0;
  m.teams[1].players[0].x = 2; m.teams[1].players[0].z = -32.5;
  for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; } }
  window.__fcw.photo([-5.2, 2.3, 15.6], [0, 1.0, 21.2]);
});
await page.waitForTimeout(400);
await page.evaluate(() => {
  const m = window.__fcw.match;
  m.ball.x = 0.3; m.ball.z = 20.6; m.ball.y = 2.0; m.ball.vx = 0; m.ball.vy = 3.5; m.ball.vz = 1;
});
await page.keyboard.down('KeyK');
await page.waitForFunction(() => window.__fcw.match.teams[0].players[4].state === 'volley', null, { timeout: 6000 });
await page.keyboard.up('KeyK');
await page.waitForTimeout(40);
await shot(page, out, '31-volley.png');
await page.evaluate(() => window.__fcw.photo(null));

// 19. season transfers (v1.4)
await page.evaluate(() => window.__fcw.app.quitToMenu());
await page.waitForTimeout(700);
await page.click('[data-action="season"]');
await waitScreen('screen-season');
if (!(await page.locator('#season-league-tabs').count())) {
  await page.click('#btn-season-new');
  await page.waitForTimeout(500);
}
await page.click('#season-league-tabs .pill[data-league="sco"]');
await page.waitForTimeout(300);
await page.click('#season-grid .team-card[data-team="283"]');
await page.waitForTimeout(250);
await page.click('#btn-season-start');
await page.waitForTimeout(500);
for (let r = 0; r < 11; r++) {
  await page.click('#btn-season-play');
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__fcw.simulate(2.5));
  await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); });
  await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await page.evaluate(() => window.__fcw.simulate(0.2));
  await page.waitForTimeout(400);
  await page.click('#btn-rematch');
  await waitScreen('screen-season');
  await page.waitForTimeout(300);
}
await page.waitForTimeout(300);
await shot(page, out, '29-transfers.png');

// 20. trophies tab (v1.5)
await page.click('#btn-season-back');
await page.waitForTimeout(600);
await page.click('[data-action="stats"]');
await waitScreen('screen-stats');
await page.waitForTimeout(500);
await page.click('#stats-tabs .pill[data-tab="trophies"]');
await page.waitForTimeout(700);
await shot(page, out, '32-trophies.png');

// 21. trophy unlock on the result screen (v1.5)
await page.click('#btn-stats-back');
await page.waitForTimeout(600);
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#btn-kickoff');
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.simulate(2.5));
await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); });
await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
await page.evaluate(() => window.__fcw.simulate(0.2));
await page.waitForTimeout(700);
await shot(page, out, '33-trophy-unlock.png');
await page.click('#btn-result-menu');
await page.waitForTimeout(700);

// 22. online cup button on the cup screen (v1.5)
await page.click('[data-action="cup"]');
await waitScreen('screen-cup');
await page.waitForTimeout(500);
if (!(await page.locator('#btn-cup-online').count())) {
  await page.click('#btn-cup-start');
  await page.waitForTimeout(600);
}
await shot(page, out, '34-online-cup.png');
await page.click('#btn-cup-back');
await page.waitForTimeout(600);

// 23. fist pump celebration (v1.5)
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#btn-kickoff');
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.simulate(2.5));
await page.waitForTimeout(500);
await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.match.celebration = 'fistpump'; });
await page.evaluate(() => window.__fcw.simulate(1.1));
await page.waitForTimeout(300);
await page.evaluate(() => {
  const s = window.__fcw.match.goalScorer;
  const sx = Math.sign(s.x) || 1, sz = Math.sign(s.z) || 1;
  document.getElementById('center-overlay').innerHTML = '';
  window.__fcw.photo([s.x - sx * 3.2, 1.8, s.z - sz * 3.2], [s.x, 1.0, s.z]);
});
await page.waitForTimeout(800);
await shot(page, out, '35-fist-pump.png');
await page.evaluate(() => { window.__fcw.photo(null); window.__fcw.app.quitToMenu(); });
await page.waitForTimeout(900);

// 24. career club tab (v1.6)
await page.click('[data-action="season"]');
await waitScreen('screen-season');
await page.waitForTimeout(500);
await page.click('[data-stab="club"]');
await page.waitForTimeout(700);
await shot(page, out, '38-career-club.png');
await page.click('#btn-season-back');
await page.waitForTimeout(600);

// 25. ultimate team (v1.6)
await page.click('[data-action="ultimate"]');
await waitScreen('screen-ultimate');
await page.waitForTimeout(800);
await shot(page, out, '36-ultimate.png');
await page.click('[data-pack="silver"]');
await page.waitForTimeout(1200);
await shot(page, out, '37-pack-open.png');
await page.click('#btn-ut-reveal-ok');
await page.waitForTimeout(500);
await page.click('#btn-ut-back');
await page.waitForTimeout(600);

// 26. new player models closeup (v1.6)
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#btn-kickoff');
await page.waitForTimeout(700);
await page.evaluate(() => window.__fcw.simulate(2.6));
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.photo([-5.2, 1.9, 5.2], [0, 1.05, 0]));
await page.waitForTimeout(1800);
await shot(page, out, '40-models.png');
await page.evaluate(() => window.__fcw.photo(null));
await page.waitForTimeout(500);

// 27. goal replay (v1.6)
await page.evaluate(() => window.__fcw.simulate(1.2));
await page.evaluate(() => window.__fcw.forceGoal(1));
await page.evaluate(() => window.__fcw.simulate(2.6));
await page.waitForFunction(() => window.__fcw.replay && window.__fcw.replay.active === true, null, { timeout: 15000 });
await page.waitForTimeout(1000);
await shot(page, out, '39-replay.png');

// 28. world cup (v1.7)
await page.evaluate(() => { window.__fcw.photo(null); window.__fcw.app.quitToMenu(); });
await page.waitForTimeout(900);
await page.click('[data-action="cup"]');
await waitScreen('screen-cup');
await page.waitForTimeout(500);
await page.click('#cup-tabs [data-ctab="world"]');
await page.waitForTimeout(600);
await page.click('#world-grid .team-card[data-nation="57"]');
await page.waitForTimeout(400);
await shot(page, out, '41-world-cup.png');
await page.click('#btn-world-start');
await page.waitForTimeout(600);
await shot(page, out, '42-world-run.png');
await page.click('#btn-world-play');
await page.waitForTimeout(900);
await page.evaluate(() => window.__fcw.simulate(2.6));
await page.waitForTimeout(600);
await shot(page, out, '43-world-match.png');
await page.evaluate(() => window.__fcw.app.quitToMenu());
await page.waitForTimeout(900);

// 29. ultimate team: rare pack, chemistry style and SBC (v1.7)
await page.click('[data-action="ultimate"]');
await waitScreen('screen-ultimate');
await page.waitForTimeout(700);
await page.evaluate(() => { const f = window.__fcw; f.app.ultimate = { ...f.app.ultimate, coins: 5000 }; f.utOpenPack('rare'); });
await page.waitForTimeout(1500);
await shot(page, out, '44-rare-pack.png');
await page.click('#btn-ut-reveal-ok');
await page.waitForTimeout(600);
await page.click('#ut-styles [data-style="attack"]');
await page.waitForTimeout(500);
await page.click('[data-sbc="club"]');
await page.waitForFunction(() => {
  const el = document.getElementById('ut-reveal');
  const t = el && el.querySelector('.ut-reveal-title');
  return t && t.textContent.includes('COINS');
}, null, { timeout: 8000 });
await page.waitForTimeout(1500);
await shot(page, out, '45-sbc.png');
await page.click('#btn-ut-reveal-ok');
await page.waitForTimeout(500);
await page.click('#btn-ut-back');
await page.waitForTimeout(700);

// 30. elite league and champions cup (v1.7)
await page.evaluate(() => window.__fcw.abandonSeason());
await page.waitForTimeout(400);
await page.click('[data-action="season"]');
await waitScreen('screen-season');
await page.waitForTimeout(500);
await page.click('#season-league-tabs .pill[data-league="sco"]');
await page.waitForTimeout(500);
await shot(page, out, '46-real-league.png');
await page.click('#season-grid .team-card[data-team="283"]');
await page.waitForTimeout(300);
await page.click('#btn-season-start');
await page.waitForTimeout(600);
await page.evaluate(() => {
  const f = window.__fcw;
  const s = f.season;
  s.champions = { club: s.club, round: 0, winners: [s.club, 282, 284, 285, 286, 287, 288, 289], alive: true, champion: false, history: [] };
  f.app.season = s;
  f.app.openSeason();
});
await page.waitForTimeout(800);
await shot(page, out, '47-champions.png');
await page.click('#btn-season-back');
await page.waitForTimeout(700);

// 31. slide tackle pose (v1.7)
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#btn-kickoff');
await page.waitForTimeout(700);
await page.evaluate(() => window.__fcw.simulate(2.6));
await page.waitForTimeout(500);
await page.evaluate(() => {
  const f = window.__fcw;
  const m = f.match;
  const p = m.teams[0].players[4];
  const d = m.teams[1].players[2];
  p.x = 0; p.z = 0; p.yaw = 0; p.vx = 0; p.vz = 0; p.state = 'idle'; p.stateTime = 0;
  m.teams[0].active = 4;
  m.carrier = p; m.ball.x = 0; m.ball.z = 0.6; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
  d.x = 0.9; d.z = 1.7; d.yaw = Math.PI; d.vx = 0; d.vz = 0; d.state = 'tackle'; d.stateTime = 0.16; window.__tackleHold = setInterval(() => { d.stateTime = 0.16; }, 5);
  for (const o of m.teams[1].players) { if (o !== d) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; } }
  for (const o of m.teams[0].players) { if (o !== p) { o.x = -18; o.z = 28; o.vx = 0; o.vz = 0; } }
  f.photo([-4.6, 1.3, 3.5], [0.45, 0.5, 0.85]);
});
await page.waitForTimeout(700);
await shot(page, out, '49-tackle.png');
await page.evaluate(() => { window.__fcw.photo(null); window.__fcw.app.quitToMenu(); });
await page.waitForTimeout(900);

// 32. real clubs picker (v1.9)
await page.click('[data-action="solo"]');
await page.waitForTimeout(600);
await page.click('#league-tabs .pill[data-league="esp"]');
await page.waitForTimeout(500);
await shot(page, out, '50-real-clubs.png');
await page.click('#btn-select-back');
await page.waitForTimeout(600);

// 33. all nations picker (v1.9)
await page.click('[data-action="cup"]');
await waitScreen('screen-cup');
await page.waitForTimeout(500);
await page.click('#cup-tabs [data-ctab="world"]');
await page.waitForTimeout(600);
await page.evaluate(() => window.__fcw.abandonWorld());
await page.waitForTimeout(600);
await page.click('#world-conf-tabs .pill[data-conf="UEFA"]');
await page.waitForTimeout(500);
await shot(page, out, '51-world-nations.png');
await page.click('#btn-cup-back');
await page.waitForTimeout(600);

// 34. snow stadium (v1.8)
await page.click('[data-action="solo"]');
await page.waitForTimeout(500);
await page.click('#theme-row .pill[data-theme="snow"]');
await page.waitForTimeout(400);
await page.click('#btn-kickoff');
await page.waitForTimeout(700);
await page.evaluate(() => window.__fcw.simulate(2.5));
await page.waitForTimeout(700);
await shot(page, out, '52-snow.png');

// 35. referee (v1.8)
await page.evaluate(() => {
  const f = window.__fcw;
  const r = f.referee;
  if (r) f.photo([r.x - 3.0, 1.6, r.z - 3.0], [r.x, 0.9, r.z]);
});
await page.waitForTimeout(900);
await shot(page, out, '53-referee.png');
await page.evaluate(() => { window.__fcw.photo(null); window.__fcw.app.quitToMenu(); });
await page.waitForTimeout(900);

// 36. ultimate team: EVOLVE and walkout (v1.8)
await page.click('[data-action="ultimate"]');
await waitScreen('screen-ultimate');
await page.waitForTimeout(700);
await page.click('[data-uttab="club"]');
await page.waitForTimeout(600);
await shot(page, out, '54-evolve.png');
await page.click('[data-uttab="packs"]');
await page.waitForTimeout(400);
await page.evaluate(() => { const f = window.__fcw; f.app.ultimate = { ...f.app.ultimate, coins: 5000 }; f.utOpenPack('icon'); });
await page.waitForTimeout(1600);
await shot(page, out, '55-walkout.png');
await page.click('#btn-ut-reveal-ok');
await page.waitForTimeout(500);
await page.click('#btn-ut-back');
await page.waitForTimeout(700);

// 37. daily challenge on the menu (v1.8)
await shot(page, out, '56-daily.png');

console.log('errors:', errors.length ? errors : 'none');
await browser.close();
await srv.close();
