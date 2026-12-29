// End to end tests in a headless browser: solo, gameplay, season, themes, skills, practice, trophies, cup, gamepad, local 2P, touch, ultimate, career, replay, online, quick match, craft, onetwo, agent.
// Run: node tests/e2e.mjs   (online part needs: wrangler dev --port 8787)
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer, launchBrowser, newGamePage } from './helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ONLINE_URL = process.env.ONLINE_URL || 'http://127.0.0.1:8787';
const ONLY = process.env.ONLY || '';
const results = [];
let failed = 0;

async function step(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push(`PASS  ${name} (${Date.now() - t0}ms)`);
    console.log(`PASS  ${name}`);
  } catch (e) {
    failed++;
    results.push(`FAIL  ${name}: ${e.message}`);
    console.log(`FAIL  ${name}: ${e.message}`);
  }
}

const PAD_INIT = () => {
  window.__mockPad = {
    id: 'Xbox Wireless Controller (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  };
  window.__padConnected = false;
  Object.defineProperty(navigator, 'getGamepads', {
    configurable: true,
    value: () => (window.__padConnected ? [window.__mockPad] : [null, null, null, null]),
  });
  window.__pad = {
    connect(id) {
      window.__mockPad.id = id || window.__mockPad.id;
      window.__mockPad.connected = true;
      window.__padConnected = true;
      window.dispatchEvent(new Event('gamepadconnected'));
    },
    set(buttons, axes) {
      if (buttons) buttons.forEach((v, i) => { window.__mockPad.buttons[i] = { pressed: !!v, value: v ? 1 : 0 }; });
      if (axes) window.__mockPad.axes = axes;
    },
    disconnect() {
      window.__padConnected = false;
      window.dispatchEvent(new Event('gamepaddisconnected'));
    },
  };
};

const snap = (page) => page.evaluate(() => window.__fcw.snapshot());
const sim = (page, seconds) => page.evaluate((s) => window.__fcw.simulate(s), seconds);

const srv = await startServer(path.join(root, 'dist'));
const FAST = '/?fast=1';

// ============================================================
// 1. SOLO MATCH: menu -> select -> kickoff -> play -> goal -> half time -> full time -> rematch
// ============================================================
if (!ONLY || ONLY === 'solo') await step('solo: menu, team select, kickoff, play, goal, half time, full time, rematch', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  assert.equal(await page.locator('#screen-menu').isVisible(), true, 'menu visible');
  assert.ok((await page.locator('.menu-btn').count()) >= 6, 'menu buttons');

  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#screen-select').isVisible(), true, 'select visible');
  assert.equal(await page.locator('#grid-home .team-card').count(), 20, 'twenty clubs in the Premier League');
  await page.click('#league-tabs .pill[data-league="esp"]');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#grid-home .team-card').count(), 20, 'twenty clubs in La Liga');
  assert.equal(await page.locator('#grid-home .team-card').first().getAttribute('data-team'), '20', 'La Liga starts at club 20');
  await page.click('#league-tabs .pill[data-league="eng"]');
  await page.waitForTimeout(200);
  // search for Bournemouth and pick Legend
  await page.fill('#club-search', 'bournemouth');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#grid-home .team-card').count(), 1, 'search finds one club');
  await page.click('#grid-home .team-card[data-team="2"]');
  await page.waitForTimeout(150);
  await page.click('#diff-row .pill[data-diff="legend"]');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#tactic-row .pill').count(), 4, 'four tactics in the picker');
  assert.equal(await page.locator('#tactic-row .pill.sel').getAttribute('data-tactic'), 'balanced', 'balanced is the default tactic');
  await page.click('#tactic-row .pill[data-tactic="press"]');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#tactic-row .pill.sel').getAttribute('data-tactic'), 'press', 'press tactic selected');
  assert.ok((await page.locator('#tactic-blurb').textContent()).includes('stamina'), 'tactic blurb explains the cost');
  await page.click('#len-row .pill[data-len="2"]');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#grid-home .team-card.sel').getAttribute('data-team'), '2');
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#hud').isVisible(), true, 'hud visible');
  assert.equal(await page.locator('#sb-name-home').textContent(), 'BOU');
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('LEGEND'));
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('HIGH PRESS'), 'hud shows the tactic');

  // fast forward past kickoff
  await sim(page, 2.5);
  let s = await snap(page);
  assert.equal(s.phase, 'play', 'phase play');
  assert.equal(s.carrier, 4, 'human forward has the ball');

  // keyboard: move right (D)
  const z0 = s.players[0][4].z;
  await page.keyboard.down('KeyD');
  await page.waitForFunction((z) => { const p = window.__fcw.snapshot(); return p.players[0][p.active[0]].z > z + 0.4 || p.players[0][4].z > z + 0.4; }, z0, { timeout: 8000 }).catch(() => {});
  await page.keyboard.up('KeyD');
  s = await snap(page);
  assert.ok(s.players[0][s.active[0]].z > z0 + 0.4 || s.players[0][4].z > z0 + 0.4, `player moved right with D (${z0.toFixed(2)} -> ${s.players[0][s.active[0]].z.toFixed(2)})`);

  // keyboard: shoot with K (hold then release)
  await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[m.teams[0].active];
    p.state = 'idle'; p.stateTime = 0;
    m.carrier = p;
    m.ball.x = p.x; m.ball.z = p.z + 0.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
    for (const o of m.teams[1].players) { o.x = 0; o.z = -26; o.tackleCd = 5; }
  });
  await page.keyboard.down('KeyK');
  await page.waitForFunction(() => { const m = window.__fcw.match; const p = m.teams[0].players[m.teams[0].active]; return p.charging && p.charge > 0.2; }, null, { timeout: 5000 }).catch(() => {});
  const charging = await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[m.teams[0].active];
    return { charging: p.charging, charge: p.charge, power: document.getElementById('pc-power').style.width };
  });
  assert.equal(charging.charging, true, 'K starts charging');
  assert.ok(charging.charge > 0.2, 'charge grows');
  await page.keyboard.up('KeyK');
  await page.waitForFunction(() => window.__fcw.snapshot().stats[0].shots >= 1, null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(150);
  s = await snap(page);
  assert.equal(s.carrier, -1, 'ball left the player after release');
  assert.ok(s.stats[0].shots >= 1, 'shot counted');

  // goal + scoreboard + banner
  await page.evaluate(() => window.__fcw.forceGoal(1));
  await page.waitForFunction(() => document.getElementById('sb-score-home').textContent === '1', null, { timeout: 8000 }).catch(() => {});
  assert.equal(await page.locator('#sb-score-home').textContent(), '1', 'scoreboard shows 1');
  assert.ok((await page.locator('#center-overlay').textContent()).includes('GOAL'), 'goal banner');
  await sim(page, 3.8);
  s = await snap(page);
  assert.equal(s.phase, 'kickoff', 'kickoff after goal');
  await sim(page, 2.5);

  // half time
  await page.evaluate(() => { window.__fcw.match.time = window.__fcw.match.totalSeconds / 2 - 0.05; });
  await sim(page, 0.2);
  s = await snap(page);
  assert.equal(s.phase, 'halftime', 'half time');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#btn-second-half').isVisible(), true, 'second half button');
  await page.click('#btn-second-half');
  await page.waitForTimeout(300);
  await sim(page, 2.5);
  s = await snap(page);
  assert.equal(s.phase, 'play', 'second half playing');
  assert.equal(s.half, 2, 'second half');

  // full time
  await page.evaluate(() => { window.__fcw.match.time = window.__fcw.match.totalSeconds - 0.05; });
  await sim(page, 0.2);
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#screen-result').isVisible(), true, 'result modal');
  assert.equal(await page.locator('#res-score-home').textContent(), '1');
  assert.ok((await page.locator('#result-note').textContent()).length > 3, 'result note');

  // rematch
  await page.click('#btn-rematch');
  await page.waitForTimeout(500);
  s = await snap(page);
  assert.equal(s.phase, 'kickoff', 'rematch starts at kickoff');
  assert.deepEqual(s.score, [0, 0], 'score reset');
  assert.equal(await page.locator('#screen-result').isVisible(), false, 'result closed');

  // pause / resume
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#screen-pause').isVisible(), true, 'pause modal');
  await page.click('#btn-resume');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#screen-pause').isVisible(), false, 'resumed');

  // career recorded the match
  await page.click('#btn-pause');
  await page.waitForTimeout(200);
  await page.click('#btn-quit');
  await page.waitForTimeout(300);
  await page.click('[data-action="stats"]');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#screen-stats').isVisible(), true, 'career screen');
  const career = await page.evaluate(() => window.__fcw.career);
  assert.ok(career.matches >= 1, 'career recorded the match');
  assert.ok(career.goalsFor >= 1, 'career recorded goals');
  assert.ok(career.topScorer.goals >= 1, 'top scorer recorded');
  assert.equal(await page.locator('.stat-card').count(), 6, 'six stat cards');

  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 1a. GAMEPLAY: stamina bar, cross, foul and free kick, stats rows
// ============================================================
if (!ONLY || ONLY === 'gameplay') await step('gameplay: sprint stamina, cross, foul and free kick, new stats rows', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(400);
  await sim(page, 2.5);
  let s = await snap(page);
  assert.equal(s.phase, 'play', 'play phase');
  assert.equal(s.carrier, 4, 'striker has the ball');

  // stamina bar is full at kickoff and the tackle hint says CROSS while carrying
  assert.equal(await page.locator('#pc-stamina').count(), 1, 'stamina bar exists');
  assert.equal(await page.locator('#hints .hint-tackle .hint-label').textContent(), 'CROSS', 'hint says CROSS with the ball');

  // sprint with SHIFT + D drains stamina
  await page.evaluate(() => {
    const m = window.__fcw.match;
    for (const o of m.teams[1].players) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; o.tackleCd = 5; }
  });
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => window.__fcw.input.kb1.sprint === true && window.__fcw.input.kb1.moveX === 1, null, { timeout: 6000 });
  const kb = await page.evaluate(() => ({ sprint: window.__fcw.input.kb1.sprint, moveX: window.__fcw.input.kb1.moveX }));
  await page.keyboard.up('KeyD');
  await page.keyboard.up('ShiftLeft');
  assert.equal(kb.sprint, true, 'SHIFT maps to sprint');
  assert.equal(kb.moveX, 1, 'D maps to right');
  await page.evaluate(() => window.__fcw.simulate(2.0, [{ moveX: 1, moveY: 0, sprint: true }, null]));
  await page.waitForTimeout(300);
  s = await snap(page);
  const st = s.players[0][s.active[0]].stamina;
  assert.ok(st < 0.85, `sprint drains stamina (${st})`);
  const barW = await page.evaluate(() => document.getElementById('pc-stamina').style.width);
  assert.ok(parseInt(barW, 10) < 100, `stamina bar shrinks (${barW})`);

  // cross with X while carrying
  await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[4];
    m.teams[0].active = 4;
    p.x = 12; p.z = 6; p.yaw = 0.4; p.state = 'idle'; p.stateTime = 0; p.vx = 0; p.vz = 0;
    m.carrier = p;
    m.ball.x = 12; m.ball.z = 6.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
    const gk = m.teams[1].players[0];
    gk.x = 0; gk.z = 32;
    for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; } }
  });
  await page.keyboard.down('KeyX');
  await page.waitForTimeout(120);
  await page.keyboard.up('KeyX');
  await page.waitForFunction(() => window.__fcw.match.carrier === null, null, { timeout: 5000 });
  s = await snap(page);
  assert.equal(s.carrier, -1, 'ball leaves the foot on cross');
  assert.ok(s.crossTarget, 'cross target set');
  assert.equal(s.stats[0].crosses, 1, 'cross counted');
  assert.equal(s.active[0], 4, 'striker selected after cross');
  assert.ok(s.ball.y > 0.5, `ball is in the air (${s.ball.y})`);
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#hints .hint-tackle .hint-label').textContent(), 'SLIDE', 'hint says SLIDE without the ball');

  // late slide is a foul and gives a free kick
  await page.evaluate(() => {
    const m = window.__fcw.match;
    m.kickoffGrace = 0;
    m.crossTarget = null; m.crossTimer = 0;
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
  await page.waitForTimeout(140);
  await page.keyboard.up('KeyX');
  await page.waitForFunction(() => window.__fcw.match.freekick, null, { timeout: 5000 });
  s = await snap(page);
  assert.ok(s.freekick, 'free kick given');
  assert.equal(s.freekick.team, 1, 'free kick for the fouled team');
  assert.equal(s.stats[0].fouls, 1, 'foul counted');
  assert.ok((await page.locator('#center-overlay').textContent()).includes('FOUL'), 'foul banner');
  await sim(page, 1.3);
  await page.waitForTimeout(200);
  s = await snap(page);
  assert.equal(s.freekick, null, 'free kick taken');
  assert.ok(s.carrier >= 5, 'fouled team has the ball');

  // stats rows at full time
  await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await sim(page, 0.2);
  await page.waitForTimeout(400);
  const statsText = await page.locator('#result-stats').textContent();
  assert.ok(statsText.includes('CROSSES'), 'stats show crosses');
  assert.ok(statsText.includes('FOULS'), 'stats show fouls');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 1a2. SEASON: league table, rounds, promotion, next season
// ============================================================
if (!ONLY || ONLY === 'season') await step('season: start in the Scottish Premiership with Celtic, win the table, keep the story', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="season"]');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#screen-season').isVisible(), true, 'season screen');
  await page.click('#season-league-tabs .pill[data-league="sco"]');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#season-grid .team-card').count(), 12, 'twelve clubs in the Premiership');
  await page.click('#season-grid .team-card[data-team="283"]');
  await page.waitForTimeout(150);
  await page.click('#btn-season-start');
  await page.waitForTimeout(300);
  let s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.division, 'sco');
  assert.equal(s.club, 283);
  assert.equal(s.table.length, 12);
  assert.equal(await page.locator('.tbl-row').count(), 13, 'header + twelve clubs');
  assert.equal(await page.locator('.tbl-row.me').count(), 1, 'your club is highlighted');

  const winRound = async (goals) => {
    await page.click('#btn-season-play');
    await page.waitForTimeout(400);
    await sim(page, 2.5);
    await page.evaluate((n) => { for (let i = 0; i < n; i++) window.__fcw.forceGoal(1); }, goals);
    await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
    await sim(page, 0.2);
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#screen-result').isVisible(), true, 'round result');
  };
  await winRound(3);
  assert.ok((await page.locator('#result-title').textContent()).includes('ROUND 1'), 'round 1 done title');
  const growthNote = await page.locator('#result-note').textContent();
  assert.ok(growthNote.includes('is now'), 'result shows player growth');
  await page.click('#btn-rematch');
  await page.waitForTimeout(400);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.round, 1);
  assert.equal(s.table.find((r) => r.club === 283).pts, 3, 'three points for the win');
  assert.equal(s.table.reduce((n, r) => n + r.played, 0), 12, 'other matches simulated');
  assert.equal(s.squad.length, 5, 'squad has five players');
  assert.ok(s.squad.every((p) => p.apps === 1), 'every player has one match');
  assert.equal(s.squad[4].goals, 3, 'striker scored three goals');
  assert.equal(await page.locator('.squad-row').count(), 5, 'squad rows on screen');

  for (let r = 0; r < 10; r++) {
    await winRound(4);
    await page.click('#btn-rematch');
    await page.waitForTimeout(400);
  }
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.done, true, 'season done');
  assert.equal(s.outcome, 'champion');
  assert.equal(s.position, 0);
  assert.equal(s.nextDivision, 'sco');
  assert.equal(s.titles, 1);
  const bodyText = await page.locator('#season-body').textContent();
  assert.ok(bodyText.includes('CHAMPIONS'), 'champions panel');
  assert.ok(bodyText.includes('Premiership'), 'league name in the note');
  assert.equal(s.window, true, 'transfer window is open');
  assert.equal(s.market.length, 4, 'four transfer targets');
  assert.ok(s.budget > 120, 'prize money added to the budget');
  assert.equal(await page.locator('[data-sign]').count(), 4, 'sign buttons on screen');
  const offer = s.market.find((o) => o.price <= s.budget);
  const budgetBefore = s.budget;
  await page.click(`[data-sign="${offer.id}"]`);
  await page.waitForTimeout(300);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.budget, budgetBefore - offer.price, 'budget goes down after signing');
  assert.equal(s.transfers.length, 1, 'transfer recorded');
  assert.ok(s.squad.some((p) => p.name === offer.name), 'new player is in the squad');
  const signedName = offer.name;

  await page.click('#btn-season-next');
  await page.waitForTimeout(400);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.division, 'sco');
  assert.equal(s.seasonNo, 2);
  assert.equal(s.done, false);
  assert.equal(s.teams.length, 12);
  assert.ok(s.squad.some((p) => p.name === signedName), 'squad carries to the next season');
  assert.equal(s.budget, budgetBefore - offer.price, 'budget carries to the next season');
  const career = await page.evaluate(() => window.__fcw.career);
  assert.ok(career.titles >= 1, 'career title counted');
  assert.ok(career.matches >= 11, 'eleven season matches recorded');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fcw_season_v1')));
  assert.equal(saved.division, 'sco');
  assert.equal(saved.seasonNo, 2);
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 1a3. THEMES: day and rain stadiums, celebration styles
// ============================================================
if (!ONLY || ONLY === 'themes') await step('themes: day and rain stadiums, knee slide celebration', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#theme-row .pill').count(), 5, 'five stadium themes');
  await page.click('#theme-row .pill[data-theme="day"]');
  await page.waitForTimeout(250);
  assert.equal(await page.evaluate(() => window.__fcw.theme), 'day', 'preview switches to day');
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  let s = await snap(page);
  assert.equal(s.theme, 'day', 'match uses the day stadium');
  await sim(page, 2.5);
  await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.match.celebration = 'slide'; });
  await page.waitForTimeout(300);
  s = await snap(page);
  assert.equal(s.phase, 'goal');
  assert.equal(s.celebration, 'slide');
  await sim(page, 1.6);
  s = await snap(page);
  assert.equal(s.players[0][4].state, 'knees', 'striker slides on his knees');
  await sim(page, 2.4);
  await page.evaluate(() => window.__fcw.app.quitToMenu());
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__fcw.theme), 'night', 'menu goes back to night');
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  await page.click('#theme-row .pill[data-theme="rain"]');
  await page.waitForTimeout(250);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  s = await snap(page);
  assert.equal(s.theme, 'rain', 'match uses the rain stadium');
  await page.evaluate(() => window.__fcw.app.quitToMenu());
  await page.waitForTimeout(500);
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  await page.click('#theme-row .pill[data-theme="snow"]');
  await page.waitForTimeout(250);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  s = await snap(page);
  assert.equal(s.theme, 'snow', 'match uses the snow stadium');
  assert.equal(await page.evaluate(() => window.__fcw.stadium.snowOn()), true, 'snow is falling');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});


// ============================================================
// 1a4. SKILLS: stepover, filtered pass and volley
// ============================================================
if (!ONLY || ONLY === 'skills') await step('skills: stepover beats a defender, filtered pass, volley', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  await sim(page, 2.5);
  await page.waitForTimeout(700);
  const hintText = await page.locator('#hints').textContent();
  assert.ok(hintText.includes('SKILL'), 'hint bar shows SKILL');

  // stepover
  await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[4];
    m.teams[0].active = 4; m.carrier = p; p.x = 0; p.z = 0; p.vx = 0; p.vz = 0; p.state = 'idle'; p.skillCd = 0;
    m.ball.x = 0; m.ball.z = 0.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
    const o = m.teams[1].players[2]; o.x = 0.5; o.z = 1.2; o.vx = 0; o.vz = 0; o.state = 'idle';
  });
  await page.keyboard.down('KeyC');
  await page.waitForTimeout(140);
  await page.keyboard.up('KeyC');
  await page.waitForFunction(() => window.__fcw.snapshot().stats[0].skills >= 1, null, { timeout: 8000 });
  let s = await snap(page);
  assert.equal(s.stats[0].skills, 1, 'stepover counted');
  assert.equal(s.players[1][2].state, 'stunned', 'defender is beaten');

  // volley
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const m = window.__fcw.match;
    m.phase = 'play'; m.phaseTime = 0;
    const p = m.teams[0].players[4];
    m.carrier = null; p.x = 0; p.z = 24; p.vx = 0; p.vz = 0; p.state = 'idle'; p.kickCd = 0;
    m.ball.x = 0.3; m.ball.z = 24.6; m.ball.y = 1.2; m.ball.vx = 0; m.ball.vy = 1.5; m.ball.vz = 2;
    m.teams[1].players[0].x = 2; m.teams[1].players[0].z = -32.5;
    for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; } }
  });
  await page.keyboard.down('KeyK');
  await page.waitForTimeout(120);
  await page.keyboard.up('KeyK');
  await page.waitForFunction(() => window.__fcw.snapshot().stats[0].volleys >= 1, null, { timeout: 8000 });
  s = await snap(page);
  assert.equal(s.stats[0].volleys, 1, 'volley counted');
  assert.ok(Math.abs(s.ball.vz) > 12, 'ball flies at goal');

  // filtered pass
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const m = window.__fcw.match;
    m.phase = 'play'; m.phaseTime = 0; m.carrier = null;
    const p = m.teams[0].players[3];
    p.x = 0; p.z = 0; p.vx = 0; p.vz = 0; p.state = 'idle';
    const f = m.teams[0].players[4]; f.x = 0; f.z = 12; f.vx = 0; f.vz = 0;
    m.teams[0].players[1].x = -10; m.teams[0].players[1].z = 0; m.teams[0].players[2].x = 10; m.teams[0].players[2].z = 0;
    for (const o of m.teams[1].players) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; }
    m.carrier = p; m.teams[0].active = 3; m.ball.x = 0; m.ball.z = 0.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
  });
  await page.keyboard.down('KeyL');
  await page.waitForTimeout(120);
  await page.keyboard.up('KeyL');
  await page.waitForFunction(() => window.__fcw.snapshot().stats[0].through >= 1, null, { timeout: 8000 });
  s = await snap(page);
  assert.equal(s.stats[0].through, 1, 'filtered pass counted');
  assert.ok(Math.hypot(s.ball.vx, s.ball.vz) > 18, 'filtered pass is fast');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 1a5. PRACTICE: penalty shootout and free kick practice
// ============================================================
if (!ONLY || ONLY === 'practice') await step('practice: penalty shootout to a winner, free kick practice resets', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="practice"]');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#screen-practice').isVisible(), true, 'practice screen visible');
  assert.equal(await page.locator('#btn-penalty-start').count(), 1, 'penalty button');
  assert.equal(await page.locator('#btn-freekick-start').count(), 1, 'free kick button');
  assert.equal(await page.locator('.skill-row').count(), 3, 'three skill tips');

  await page.click('#btn-penalty-start');
  await page.waitForTimeout(500);
  let s = await snap(page);
  assert.equal(s.mode, 'penalty', 'penalty mode');
  assert.ok(s.pen, 'shootout state');
  assert.equal(s.pen.turn, 0, 'player kicks first');
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('PENALTIES'), 'hud shows penalties');
  await page.keyboard.down('KeyK');
  await page.waitForFunction(() => window.__fcw.match.pen && window.__fcw.match.pen.charging === true, null, { timeout: 8000 });
  await page.waitForTimeout(350);
  await page.keyboard.up('KeyK');
  await page.waitForFunction(() => window.__fcw.snapshot().pen.kicks[0].length >= 1, null, { timeout: 40000 });
  s = await snap(page);
  assert.ok(['goal', 'save', 'miss'].includes(s.pen.kicks[0][0]), 'first kick has a result');
  await page.waitForFunction(() => window.__fcw.snapshot().pen.kicks[1].length >= 1, null, { timeout: 40000 });
  s = await snap(page);
  assert.ok(['goal', 'save', 'miss'].includes(s.pen.kicks[1][0]), 'rival kick has a result');

  // finish the shootout with simulated kicks
  await page.evaluate(() => {
    const f = window.__fcw;
    let guard = 0;
    while (!f.snapshot().pen.done && guard++ < 90) {
      const pen = f.snapshot().pen;
      if (pen.phase === 'ready' && pen.turn === 0) {
        f.simulate(0.05, [{ moveX: 0.7, moveY: 0, shoot: true, shootHeld: true }, null]);
        f.simulate(0.45, [{ moveX: 0.7, moveY: 0, shootHeld: true }, null]);
        f.simulate(0.05, [{ moveX: 0.7, moveY: 0, shootReleased: true }, null]);
      } else {
        f.simulate(0.5);
      }
    }
    f.simulate(2.5);
  });
  await page.waitForFunction(() => !document.getElementById('screen-result').classList.contains('hidden'), null, { timeout: 15000 });
  const title = await page.locator('#result-title').textContent();
  assert.ok(title === 'YOU WIN!' || title === 'YOU LOSE!', 'shootout result title');
  assert.equal(await page.locator('#btn-rematch').textContent(), 'NEW SHOOTOUT', 'new shootout button');
  await page.click('#btn-rematch');
  await page.waitForTimeout(500);
  s = await snap(page);
  assert.equal(s.pen.kicks[0].length, 0, 'new shootout starts fresh');
  assert.equal(s.pen.score[0], 0, 'score reset');

  // free kicks
  await page.evaluate(() => window.__fcw.app.quitToMenu());
  await page.waitForTimeout(500);
  await page.click('[data-action="practice"]');
  await page.waitForTimeout(300);
  await page.click('#btn-freekick-start');
  await page.waitForTimeout(600);
  s = await snap(page);
  assert.equal(s.mode, 'freekick', 'free kick mode');
  assert.ok(s.fk, 'free kick state');
  assert.equal(s.fk.shots, 0, 'no shots yet');
  const wall = await page.evaluate(() => {
    const m = window.__fcw.match;
    return [1, 2, 3].map((i) => {
      const p = m.teams[1].players[i];
      return Math.hypot(p.x - m.ball.x, p.z - m.ball.z);
    });
  });
  for (const d of wall) assert.ok(d > 8.5 && d < 9.8, 'wall is about 9 m from the ball');
  await page.keyboard.down('KeyK');
  await page.waitForFunction(() => window.__fcw.match.fk && window.__fcw.match.teams[0].players[4].charging === true, null, { timeout: 8000 });
  await page.waitForTimeout(350);
  await page.keyboard.up('KeyK');
  await page.waitForFunction(() => window.__fcw.snapshot().fk.shots >= 1, null, { timeout: 30000 });
  s = await snap(page);
  assert.ok(['goal', 'save', 'miss'].includes(s.fk.result), 'free kick has a result');
  await page.waitForFunction(() => { const f = window.__fcw.snapshot().fk; return f.shots === 1 && f.phase === 'ready'; }, null, { timeout: 30000 });
  s = await snap(page);
  assert.equal(s.fk.phase, 'ready', 'next free kick is ready');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 1a2. TROPHIES: career tabs, first win unlocks the gold ball, pick the ball
// ============================================================
if (!ONLY || ONLY === 'trophies') await step('trophies: career tabs, first win unlocks the gold ball, pick the ball', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  assert.ok((await page.locator('#menu-career').textContent()).includes('LV 1'), 'menu shows level 1');
  await page.click('[data-action="stats"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#stats-tabs .pill').count(), 2, 'career and trophies tabs');
  assert.equal(await page.locator('.stat-card').count(), 6, 'career cards');
  await page.click('#stats-tabs .pill[data-tab="trophies"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.trophy-card').count(), 20, 'twenty trophies');
  assert.equal(await page.locator('.trophy-card.done').count(), 0, 'no trophies at the start');
  assert.equal(await page.locator('.ball-card').count(), 4, 'four balls');
  assert.equal(await page.locator('.ball-card.locked').count(), 3, 'three balls locked at the start');
  assert.equal(await page.locator('.ball-card.sel').getAttribute('data-ball'), 'classic', 'classic ball selected');
  await page.click('#btn-stats-back');
  await page.waitForTimeout(300);
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(400);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  await sim(page, 2.5);
  await page.evaluate(() => window.__fcw.forceGoal(1));
  await sim(page, 0.4);
  await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await sim(page, 0.2);
  await page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  const trText = await page.locator('#result-trophies').textContent();
  assert.ok(trText.includes('FIRST KICK'), 'first kick trophy on the result');
  assert.ok(trText.includes('FIRST WIN'), 'first win trophy on the result');
  assert.ok(trText.includes('GOLD BALL'), 'gold ball reward on the result');
  assert.ok(trText.includes('XP'), 'xp on the result');
  const star = await page.locator('#result-star').textContent();
  assert.ok(star.includes('STAR PLAYER'), 'star player on the result');
  const prof = await page.evaluate(() => window.__fcw.profile);
  assert.ok(prof.xp > 0, 'xp saved');
  assert.ok(prof.balls.includes('gold'), 'gold ball unlocked');
  assert.ok(prof.claimed.includes('first_win'), 'first win claimed');
  await page.click('#btn-result-menu');
  await page.waitForTimeout(400);
  assert.ok((await page.locator('#menu-career').textContent()).includes('LV 1'), 'menu shows the level');
  await page.click('[data-action="stats"]');
  await page.waitForTimeout(400);
  await page.click('#stats-tabs .pill[data-tab="trophies"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.trophy-card.done').count(), 2, 'two trophies unlocked');
  assert.equal(await page.locator('.ball-card.locked').count(), 2, 'two balls still locked');
  await page.click('.ball-card[data-ball="gold"]');
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.__fcw.ballSkin), 'gold', 'gold ball on the pitch');
  assert.equal(await page.evaluate(() => window.__fcw.profile.ball), 'gold', 'gold ball saved');
  assert.equal(await page.locator('.ball-card.sel').getAttribute('data-ball'), 'gold', 'gold ball selected');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__fcw.profile.ball), 'gold', 'ball choice saved in the browser');
  assert.equal(await page.evaluate(() => window.__fcw.ballSkin), 'gold', 'gold ball after reload');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 1b. CUP RUN + CAREER: start cup, win three rounds, champion, stats saved
// ============================================================
if (!ONLY || ONLY === 'cup') await step('cup run: start cup, win three rounds, champion, career stats saved', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="cup"]');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#screen-cup').isVisible(), true, 'cup screen visible');
  assert.equal(await page.locator('#cup-grid .team-card').count(), 20, 'twenty clubs in the cup picker');
  await page.click('#cup-league-tabs .pill[data-league="sco"]');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#cup-grid .team-card').count(), 12, 'twelve clubs in the Scottish picker');
  assert.equal(await page.locator('#cup-grid .team-card.sel').getAttribute('data-team'), '282', 'first Scottish club picked');
  await page.click('#cup-grid .team-card[data-team="283"]');
  await page.waitForTimeout(150);
  await page.click('#cup-len-row .pill[data-len="2"]');
  await page.waitForTimeout(150);
  await page.click('#btn-cup-start');
  await page.waitForTimeout(300);
  assert.ok((await page.locator('#cup-step').textContent()).includes('QUARTER FINAL'), 'cup starts at quarter final');
  assert.equal(await page.locator('#btn-cup-play').count(), 1, 'play button');
  for (let round = 0; round < 3; round++) {
    await page.click('#btn-cup-play');
    await page.waitForTimeout(500);
    const s = await snap(page);
    assert.equal(s.mode, 'cup', 'cup match mode');
    assert.ok((await page.locator('#hud-mode-text').textContent()).includes('CUP'), 'hud shows cup');
    await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; m.teams[0].score = 2; m.teams[1].score = 0; });
    await sim(page, 0.2);
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#screen-result').isVisible(), true, 'cup result modal');
    const title = await page.locator('#result-title').textContent();
    if (round < 2) {
      assert.equal(title, 'THROUGH!', 'through to next round');
      assert.equal(await page.locator('#btn-rematch').textContent(), 'CONTINUE', 'continue button');
    } else {
      assert.equal(title, 'CHAMPIONS!', 'cup champion');
      assert.equal(await page.locator('#btn-rematch').textContent(), 'LIFT THE CUP', 'lift the cup button');
    }
    await page.click('#btn-rematch');
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#screen-cup').isVisible(), true, 'back on cup screen');
  }
  assert.ok((await page.locator('#cup-step').textContent()).includes('CHAMPIONS'), 'cup screen shows champions');
  assert.equal(await page.locator('#hud').isVisible(), false, 'hud hidden on cup screen');
  await page.click('#btn-cup-back');
  await page.waitForTimeout(300);
  await page.click('[data-action="stats"]');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#screen-stats').isVisible(), true, 'stats screen visible');
  assert.equal(await page.locator('.stat-card').count(), 6, 'six stat cards');
  assert.equal(await page.locator('.recent-row').count(), 3, 'three recent matches');
  const career = await page.evaluate(() => window.__fcw.career);
  assert.equal(career.matches, 3, 'three matches recorded');
  assert.equal(career.wins, 3, 'three wins');
  assert.equal(career.cups, 1, 'one cup');
  assert.equal(career.cupRuns, 1, 'one cup run');
  assert.equal(career.clubs.celtic.played, 3, 'celtic played three');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({ matches: window.__fcw.career.matches, cup: window.__fcw.cup && window.__fcw.cup.champion }));
  assert.equal(after.matches, 3, 'career saved in the browser');
  assert.equal(after.cup, true, 'cup saved in the browser');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 2. GAMEPAD: virtual Xbox pad + PlayStation pad glyphs
// ============================================================
if (!ONLY || ONLY === 'gamepad') await step('gamepad: stick moves, A pass, B shoot hold, X slide, Y through, LB/RB switch, Start pause', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.evaluate(PAD_INIT);
  await page.evaluate(() => window.__pad.connect('Xbox Wireless Controller (STANDARD GAMEPAD)'));
  await page.waitForFunction(() => document.getElementById('pad-pill-text').textContent.includes('Xbox'), null, { timeout: 10000 });
  assert.ok((await page.locator('#pad-pill-text').textContent()).includes('Xbox'), 'menu shows Xbox pad');

  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(400);
  await sim(page, 2.5);

  // move the stick right: active player should move +Z
  let s = await snap(page);
  const p0 = s.players[0][s.active[0]];
  await page.evaluate(() => window.__pad.set(null, [1, 0, 0, 0]));
  await page.waitForFunction(([i, z]) => window.__fcw.snapshot().players[0][i].z > z + 0.4, [s.active[0], p0.z], { timeout: 6000 }).catch(() => {});
  await page.evaluate(() => window.__pad.set(null, [0, 0, 0, 0]));
  s = await snap(page);
  const p1 = s.players[0][s.active[0]];
  assert.ok(p1.z > p0.z + 0.4, `stick right moved player (${p0.z.toFixed(2)} -> ${p1.z.toFixed(2)})`);
  // hints switched to gamepad glyphs
  const hints = await page.locator('#hints').textContent();
  assert.ok(hints.includes('L-STICK') && hints.includes('A') && hints.includes('B'), 'gamepad hints shown');

  // A = pass
  await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[m.teams[0].active];
    p.state = 'idle'; p.stateTime = 0;
    m.carrier = p; m.ball.x = p.x; m.ball.z = p.z + 0.5; m.ball.vx = 0; m.ball.vz = 0;
    for (const o of m.teams[1].players) { o.x = 0; o.z = -26; o.tackleCd = 5; }
  });
  const passesBefore = (await snap(page)).stats[0].passes;
  await page.evaluate(() => window.__pad.set([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForFunction((n) => window.__fcw.snapshot().stats[0].passes > n, passesBefore, { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => window.__pad.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForTimeout(250);
  s = await snap(page);
  assert.ok(s.stats[0].passes > passesBefore, 'A button passed the ball');

  // B = shoot (hold, then release)
  await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[m.teams[0].active];
    p.state = 'idle'; p.stateTime = 0;
    m.carrier = p; m.ball.x = p.x; m.ball.z = p.z + 0.5; m.ball.vx = 0; m.ball.vz = 0;
  });
  const shotsBefore = (await snap(page)).stats[0].shots;
  await page.evaluate(() => window.__pad.set([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForFunction(() => { const m = window.__fcw.match; const p = m.teams[0].players[m.teams[0].active]; return p.charging && p.charge > 0.2; }, null, { timeout: 4000 }).catch(() => {});
  const ch = await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[m.teams[0].active];
    return { charging: p.charging, charge: p.charge };
  });
  assert.equal(ch.charging, true, 'B starts charging');
  assert.ok(ch.charge > 0.2, 'B charge grows while held');
  await page.evaluate(() => window.__pad.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForFunction((n) => window.__fcw.snapshot().stats[0].shots > n, shotsBefore, { timeout: 4000 }).catch(() => {});
  s = await snap(page);
  assert.ok(s.stats[0].shots > shotsBefore, 'B release shot the ball');

  // X = slide tackle (when not carrying)
  await page.evaluate(() => {
    const m = window.__fcw.match;
    m.carrier = null;
    const p = m.teams[0].players[m.teams[0].active];
    p.state = 'idle'; p.stateTime = 0; p.tackleCd = 0;
  });
  await page.evaluate(() => window.__pad.set([0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForFunction(() => {
    const m = window.__fcw.match;
    return m.teams[0].players[m.teams[0].active].state === 'slide';
  }, null, { timeout: 4000 }).catch(() => {});
  const slideState = await page.evaluate(() => {
    const m = window.__fcw.match;
    return m.teams[0].players[m.teams[0].active].state;
  });
  await page.evaluate(() => window.__pad.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  assert.equal(slideState, 'slide', 'X button slides');

  // Y = through ball
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[m.teams[0].active];
    p.state = 'idle'; p.stateTime = 0;
    m.carrier = p; m.ball.x = p.x; m.ball.z = p.z + 0.5; m.ball.vx = 0; m.ball.vz = 0;
  });
  const passes2 = (await snap(page)).stats[0].passes;
  await page.evaluate(() => window.__pad.set([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForFunction((n) => window.__fcw.snapshot().stats[0].passes > n, passes2, { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => window.__pad.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForTimeout(200);
  s = await snap(page);
  assert.ok(s.stats[0].passes > passes2, 'Y button played a through ball');

  // LB / RB = switch player
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const m = window.__fcw.match;
    m.phase = 'play'; m.phaseTime = 0;
    m.carrier = null;
    m.teams[0].switchLock = 0; m.teams[0].switchCd = 0;
    m.teams[0].players[1].x = 0; m.teams[0].players[1].z = 0.5;
    m.teams[0].players[2].x = 0; m.teams[0].players[2].z = 5;
    m.teams[0].players[3].x = 0; m.teams[0].players[3].z = 9;
    m.teams[0].players[4].x = 0; m.teams[0].players[4].z = 14;
    m.ball.x = 20; m.ball.z = 0; m.ball.vx = 0; m.ball.vz = 0;
    m.teams[0].active = 1;
  });
  const act0 = (await snap(page)).active[0];
  await page.evaluate(() => window.__pad.set([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForFunction((a) => window.__fcw.snapshot().active[0] !== a, act0, { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => window.__pad.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForTimeout(150);
  const act1 = (await snap(page)).active[0];
  assert.notEqual(act1, act0, 'RB switched the active player');

  // Start = pause
  await page.evaluate(() => window.__pad.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForFunction(() => { const el = document.getElementById('screen-pause'); return el && !el.classList.contains('hidden'); }, null, { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => window.__pad.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#screen-pause').isVisible(), true, 'Start button paused the match');
  await page.click('#btn-resume');
  await page.waitForTimeout(200);

  // PlayStation pad: glyphs change to shapes
  await page.evaluate(() => { window.__pad.disconnect(); });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__pad.connect('DualSense Wireless Controller'));
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__pad.set(null, [0.9, 0, 0, 0]));
  await page.waitForFunction(() => {
    const el = document.getElementById('hints');
    return el && el.textContent.includes('✕');
  }, null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => window.__pad.set(null, [0, 0, 0, 0]));
  const psHints = await page.locator('#hints').textContent();
  assert.ok(psHints.includes('✕') && psHints.includes('○') && psHints.includes('△') && psHints.includes('□'), `PS glyphs shown: ${psHints.slice(0, 80)}`);
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 3. LOCAL 2P: keyboard P1 + gamepad P2
// ============================================================
if (!ONLY || ONLY === 'local') await step('local 2P: P1 keyboard and P2 gamepad both control their teams', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.evaluate(PAD_INIT);
  await page.evaluate(() => window.__pad.connect('Xbox Wireless Controller (STANDARD GAMEPAD)'));
  await page.waitForTimeout(300);
  await page.click('[data-action="local"]');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#select-body .team-grid').count(), 2, 'two team grids');
  // P1 picks Solaris (3), P2 picks Emerald (5)
  await page.click('.team-grid[data-who="1"] .team-card[data-team="3"]');
  await page.waitForTimeout(200);
  await page.click('.team-grid[data-who="2"] .team-card[data-team="5"]');
  await page.waitForTimeout(200);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(400);
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('LOCAL 2P'));
  await sim(page, 2.5);
  let s = await snap(page);
  assert.equal(s.phase, 'play');
  assert.equal(s.carrier, 4, 'P1 kicks off');

  // P1 moves with keyboard (D)
  const p1z0 = s.players[0][4].z;
  await page.keyboard.down('KeyD');
  await page.waitForFunction((z) => { const p = window.__fcw.snapshot(); return p.players[0][p.active[0]].z > z + 0.4; }, p1z0, { timeout: 8000 }).catch(() => {});
  await page.keyboard.up('KeyD');
  s = await snap(page);
  assert.ok(s.players[0][s.active[0]].z > p1z0 + 0.4, 'P1 moved with keyboard');

  // P2 moves with gamepad stick (left = -Z)
  const p2z0 = s.players[1][s.active[1]].z;
  await page.evaluate(() => window.__pad.set(null, [-1, 0, 0, 0]));
  await page.waitForFunction((z) => { const p = window.__fcw.snapshot(); return p.players[1][p.active[1]].z < z - 0.4; }, p2z0, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => window.__pad.set(null, [0, 0, 0, 0]));
  s = await snap(page);
  assert.ok(s.players[1][s.active[1]].z < p2z0 - 0.4, `P2 moved with gamepad (${p2z0.toFixed(2)} -> ${s.players[1][s.active[1]].z.toFixed(2)})`);

  // hints show both players
  const hints = await page.locator('#hints').textContent();
  assert.ok(hints.includes('P1') && hints.includes('P2'), 'hints for both players');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 4. TOUCH: joystick + buttons
// ============================================================
if (!ONLY || ONLY === 'touch') await step('touch: joystick moves and buttons pass/shoot', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900, touch: true, mobile: true, viewport: { width: 900, height: 500 } });
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(300);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#touch-ui').isVisible(), true, 'touch controls visible');
  assert.equal(await page.locator('.t-run').count(), 1, 'touch has a RUN button');
  await page.locator('.t-run').dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch' });
  assert.equal(await page.evaluate(() => !!window.__fcw.input.touch.held.sprint), true, 'RUN button holds sprint');
  await page.locator('.t-run').dispatchEvent('pointerup', { pointerId: 7, pointerType: 'touch' });
  assert.equal(await page.evaluate(() => !!window.__fcw.input.touch.held.sprint), false, 'RUN button releases sprint');
  await sim(page, 2.5);
  let s = await snap(page);
  const z0 = s.players[0][s.active[0]].z;

  // drag the stick to the right with pointer events
  const box = await page.locator('.stick-base').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 45, cy, { steps: 4 });
  await page.waitForFunction((z) => { const p = window.__fcw.snapshot(); return p.players[0][p.active[0]].z > z + 0.4; }, z0, { timeout: 8000 }).catch(() => {});
  await page.mouse.up();
  s = await snap(page);
  assert.ok(s.players[0][s.active[0]].z > z0 + 0.4, `touch stick moved player (${z0.toFixed(2)} -> ${s.players[0][s.active[0]].z.toFixed(2)})`);

  // shoot button: hold then release
  await page.evaluate(() => {
    const m = window.__fcw.match;
    const p = m.teams[0].players[m.teams[0].active];
    p.state = 'idle'; p.stateTime = 0;
    m.carrier = p; m.ball.x = p.x; m.ball.z = p.z + 0.5; m.ball.vx = 0; m.ball.vz = 0;
    for (const o of m.teams[1].players) { o.x = 0; o.z = -26; o.tackleCd = 5; }
  });
  const shots0 = (await snap(page)).stats[0].shots;
  const sb = await page.locator('.t-shoot').boundingBox();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(450);
  await page.mouse.up();
  await page.waitForTimeout(350);
  s = await snap(page);
  assert.ok(s.stats[0].shots > shots0, 'touch shoot button shot the ball');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});


// ============================================================
// 1.6.0: ULTIMATE TEAM, CAREER CLUB TAB, GOAL REPLAY
// ============================================================
if (!ONLY || ONLY === 'ultimate') await step('ultimate team: open a pack, build the squad, play a match, earn coins', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  assert.ok((await page.locator('#screen-menu .title').textContent()).replace(/\s+/g, ' ').includes('WRAITH'), 'new game name on the menu');
  await page.click('[data-action="ultimate"]');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#screen-ultimate').isVisible(), true, 'ultimate screen visible');
  assert.equal(await page.locator('.ut-slot').count(), 5, 'five squad slots');
  assert.ok((await page.locator('#ut-step').textContent()).includes('COINS 500'), 'starts with 500 coins');
  assert.equal(await page.locator('.ut-card.gold').count(), 5, 'starter squad is all gold');
  // open a bronze pack
  await page.click('[data-pack="bronze"]');
  await page.waitForSelector('#ut-reveal', { state: 'visible', timeout: 6000 });
  assert.equal(await page.locator('.ut-reveal-item').count(), 3, 'three cards in the pack');
  await page.click('#btn-ut-reveal-ok');
  await page.waitForTimeout(300);
  let ut = await page.evaluate(() => window.__fcw.ultimate);
  assert.equal(ut.coins, 400, 'pack costs 100 coins');
  assert.equal(ut.cards.length, 8, 'three new cards in the club');
  assert.equal(ut.packs, 1, 'pack counter');
  // pick a new card for its slot
  const pick = await page.evaluate(() => {
    const st = window.__fcw.ultimate;
    const id = st.cards.find((c) => !st.squad.includes(c));
    window.__fcw.utPick(id);
    return id;
  });
  await page.waitForTimeout(300);
  ut = await page.evaluate(() => window.__fcw.ultimate);
  assert.ok(ut.squad.includes(pick), 'new card went into the squad');
  // sell a spare card
  const coinsBefore = ut.coins;
  const spare = ut.cards.find((c) => !ut.squad.includes(c));
  await page.evaluate((id) => window.__fcw.utSell(id), spare);
  await page.waitForTimeout(200);
  ut = await page.evaluate(() => window.__fcw.ultimate);
  assert.ok(ut.coins > coinsBefore, 'selling a card gives coins');
  // auto fill and play a match
  await page.evaluate(() => window.__fcw.utAuto());
  await page.waitForTimeout(200);
  await page.click('#btn-ut-play');
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__fcw.app.matchMode), 'ut', 'ultimate match started');
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('ULTIMATE'), 'hud shows ultimate team');
  await sim(page, 2.5);
  await page.evaluate(() => window.__fcw.forceGoal(1));
  await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await page.evaluate(() => window.__fcw.simulate(0.2));
  await page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  assert.equal(await page.locator('#result-kicker').textContent(), 'ULTIMATE TEAM', 'result kicker');
  assert.ok((await page.locator('#result-note').textContent()).includes('coins'), 'result shows coins');
  const after = await page.evaluate(() => ({ ut: window.__fcw.ultimate, career: window.__fcw.career.stats }));
  assert.ok(after.ut.coins > ut.coins, 'win gives coins');
  assert.equal(after.ut.wins, 1, 'win counted');
  assert.equal(after.career.utWins, 1, 'career counts ultimate wins');
  assert.equal(after.career.packs, 1, 'career counts packs');
  await page.click('#btn-rematch');
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__fcw.app.state), 'ultimate', 'back to ultimate team');
  // saved in the browser
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  const saved = await page.evaluate(() => window.__fcw.ultimate);
  assert.equal(saved.coins, after.ut.coins, 'coins saved');
  assert.equal(saved.wins, 1, 'wins saved');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

if (!ONLY || ONLY === 'career') await step('career mode: club tab, training, contracts, academy, season end, history', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="season"]');
  await page.waitForTimeout(400);
  await page.click('#season-league-tabs .pill[data-league="sco"]');
  await page.waitForTimeout(200);
  await page.click('#season-grid .team-card[data-team="283"]');
  await page.waitForTimeout(150);
  await page.click('#btn-season-start');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#season-tabs').isVisible(), true, 'career tabs visible');
  assert.equal(await page.locator('.obj-row').count(), 3, 'three board objectives');
  // club tab
  await page.click('[data-stab="club"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.club-grid').isVisible(), true, 'club tab visible');
  assert.equal(await page.locator('.train-btn').count(), 4, 'four training focuses');
  assert.equal(await page.locator('.acad-row').count(), 2, 'two academy kids');
  // training
  const r0 = await page.evaluate(() => window.__fcw.season.squad[4].rating);
  await page.click('[data-train="attack"]');
  await page.waitForTimeout(300);
  let s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.trained, 'attack', 'training focus saved');
  assert.ok(s.squad[4].rating > r0, 'forward grew with attack training');
  assert.equal(await page.locator('.train-btn:disabled').count(), 4, 'training locked for the round');
  // renew a contract
  const budget0 = s.budget;
  await page.click('[data-renew="0"]');
  await page.waitForTimeout(300);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.squad[0].contract, 3, 'contract renewed');
  assert.ok(s.budget < budget0, 'renewal costs money');
  // promote an academy kid
  const prName = s.academy[0].name;
  await page.click('[data-promote]');
  await page.waitForTimeout(300);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.academy.length, 1, 'one kid left in the academy');
  assert.ok(s.squad.some((p) => p.name === prName), 'kid joined the squad');
  // play the season: win every round
  for (let i = 0; i < 11; i++) {
    await page.evaluate(() => window.__fcw.startSeasonMatch());
    await page.waitForTimeout(500);
    await sim(page, 2.5);
    await page.evaluate(() => window.__fcw.forceGoal(1));
    await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
    await page.evaluate(() => window.__fcw.simulate(0.2));
    await page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
    await page.click('#btn-rematch');
    await page.waitForTimeout(500);
  }
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.done, true, 'season finished');
  assert.equal(s.history.length, 1, 'history has one season');
  assert.ok(s.awards && s.awards.goldenBoot, 'awards saved');
  assert.ok(s.offers.length >= 1, 'clubs sent offers');
  assert.ok(s.market && s.market.length > 0, 'transfer window open');
  await page.waitForTimeout(300);
  assert.ok((await page.locator('#season-step').textContent()).includes('SEASON OVER'), 'season over header');
  // accept an offer from the league tab
  const offersBefore = s.offers.length;
  await page.click('[data-accept]');
  await page.waitForTimeout(300);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.offers.length, offersBefore - 1, 'offer accepted');
  // history in the club tab
  await page.click('[data-stab="club"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.hist-row').count(), 1, 'history row shown');
  assert.ok((await page.locator('.hist-row').textContent()).includes('CHAMPIONS'), 'champion in history');
  // next season keeps the story
  await page.click('[data-stab="league"]');
  await page.waitForTimeout(300);
  await page.click('#btn-season-next');
  await page.waitForTimeout(400);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.seasonNo, 2, 'season two');
  assert.equal(s.history.length, 1, 'history kept');
  assert.equal(s.done, false, 'new season running');
  // club upgrades (v1.8)
  await page.click('[data-stab="club"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.upg-row').count(), 3, 'three club upgrades');
  const b0 = s.budget;
  await page.click('[data-upgrade="stadium"]');
  await page.waitForTimeout(300);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.upgrades.stadium, 1, 'stadium upgraded');
  assert.equal(s.budget, b0 - 80, 'upgrade costs 80');
  assert.equal(await page.locator('.upg-dots i.on').count(), 1, 'one level dot lit');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

if (!ONLY || ONLY === 'replay') await step('replay: goal shows the replay badge and a second camera, then kickoff', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.evaluate(() => window.__fcw.startMatch({ mode: 'solo' }));
  await page.waitForTimeout(500);
  await sim(page, 2.5);
  await sim(page, 1.2);
  const buf = await page.evaluate(() => window.__fcw.match.replayBuf.length);
  assert.ok(buf > 30, 'replay buffer fills during play');
  await page.evaluate(() => window.__fcw.forceGoal(1));
  await sim(page, 1.6);
  await page.waitForFunction(() => window.__fcw.replay && window.__fcw.replay.active === true, null, { timeout: 15000 });
  assert.equal(await page.evaluate(() => document.getElementById('replay-badge').classList.contains('show')), true, 'replay badge visible');
  assert.ok((await page.locator('#replay-badge').textContent()).includes('REPLAY'), 'badge text');
  assert.equal(await page.evaluate(() => window.__fcw.match.phase), 'goal', 'still in goal phase');
  await sim(page, 1.9);
  await page.waitForFunction(() => window.__fcw.replay === null, null, { timeout: 15000 });
  assert.equal(await page.evaluate(() => document.getElementById('replay-badge').classList.contains('show')), false, 'badge hidden after the replay');
  await page.waitForFunction(() => window.__fcw.match.phase === 'kickoff', null, { timeout: 8000 });
  assert.equal(await page.evaluate(() => window.__fcw.replay), null, 'replay cleared on kickoff');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

if (!ONLY || ONLY === 'daily') await step('daily challenge: win a match and open a pack to claim the rewards', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  assert.equal(await page.locator('#daily-card').count(), 1, 'daily card on the menu');
  const d0 = await page.evaluate(() => window.__fcw.daily);
  assert.ok(d0 && d0.date && d0.id, 'daily challenge loaded');
  assert.ok((await page.locator('#daily-text').textContent()).length > 3, 'daily text shown');
  await page.evaluate(() => {
    const f = window.__fcw;
    f.app.daily = { date: f.daily.date, id: 'win', progress: 0, done: false };
    localStorage.setItem('fcw_daily_v1', JSON.stringify(f.app.daily));
  });
  const coins0 = await page.evaluate(() => window.__fcw.ultimate.coins);
  const xp0 = await page.evaluate(() => window.__fcw.profile.xp);
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(300);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  await sim(page, 2.5);
  await page.evaluate(() => window.__fcw.forceGoal(1));
  await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await page.evaluate(() => window.__fcw.simulate(0.2));
  await page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  const d1 = await page.evaluate(() => window.__fcw.daily);
  assert.equal(d1.done, true, 'daily done after the win');
  assert.equal(d1.progress, 1);
  assert.equal(await page.evaluate(() => window.__fcw.ultimate.coins), coins0 + 150, 'daily gives 150 coins');
  assert.ok((await page.evaluate(() => window.__fcw.profile.xp)) >= xp0 + 40, 'daily gives 40 XP');
  await page.click('#btn-result-menu');
  await page.waitForTimeout(600);
  assert.equal(await page.locator('#daily-card.done').count(), 1, 'menu card shows done');
  assert.ok((await page.locator('#daily-prog').textContent()).includes('DONE'), 'done text');
  await page.click('[data-action="ultimate"]');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const f = window.__fcw;
    f.app.daily = { date: f.daily.date, id: 'pack', progress: 0, done: false };
    f.app.ultimate = { ...f.app.ultimate, coins: 500 };
    f.utOpenPack('bronze');
  });
  await page.waitForSelector('#ut-reveal', { state: 'visible', timeout: 6000 });
  const d2 = await page.evaluate(() => window.__fcw.daily);
  assert.equal(d2.done, true, 'pack challenge done');
  assert.equal(await page.evaluate(() => window.__fcw.ultimate.coins), 500 - 100 + 100, 'pack challenge gives 100 coins');
  await page.click('#btn-ut-reveal-ok');
  await page.waitForTimeout(300);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  const saved = await page.evaluate(() => window.__fcw.daily);
  assert.equal(saved.done, true, 'daily saved after reload');
  assert.equal(saved.id, 'pack');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 5. ONLINE 1v1: room code, lobby, match sync, guest input, goal sync, rematch
// ============================================================
if (!ONLY || ONLY === 'world') await step('world cup: pick a nation, win the quarter final, saved after reload', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="cup"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#cup-tabs [data-ctab="world"]').count(), 1, 'world cup tab');
  await page.click('#cup-tabs [data-ctab="world"]');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#world-grid .team-card').count(), 10, 'ten South American nations');
  assert.ok((await page.locator('#cup-title').textContent()).includes('WORLD CUP'), 'title says world cup');
  await page.click('#world-conf-tabs .pill[data-conf="UEFA"]');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#world-grid .team-card').count(), 57, 'fifty seven UEFA nations');
  await page.click('#world-conf-tabs .pill[data-conf="CONMEBOL"]');
  await page.waitForTimeout(200);
  await page.click('#world-grid .team-card[data-nation="57"]');
  await page.waitForTimeout(250);
  await page.click('#btn-world-start');
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.cup-row').count(), 3, 'three rounds');
  assert.ok((await page.locator('#cup-step').textContent()).includes('QUARTER FINAL'), 'quarter final next');
  await page.click('#btn-world-play');
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__fcw.app.matchMode), 'world', 'world match started');
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('WORLD CUP'), 'hud shows world cup');
  await sim(page, 2.5);
  await page.evaluate(() => window.__fcw.forceGoal(1));
  await page.evaluate(() => window.__fcw.forceGoal(1));
  await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await page.evaluate(() => window.__fcw.simulate(0.2));
  await page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  assert.equal(await page.locator('#result-kicker').textContent(), 'WORLD CUP', 'result kicker');
  assert.ok((await page.locator('#result-title').textContent()).includes('THROUGH'), 'through to the semi final');
  await page.click('#btn-rematch');
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__fcw.app.state), 'cup', 'back to the cup screen');
  assert.ok((await page.locator('#cup-step').textContent()).includes('SEMI FINAL'), 'semi final next');
  assert.equal(await page.evaluate(() => window.__fcw.world.round), 1, 'world round 1');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  const w = await page.evaluate(() => window.__fcw.world);
  assert.equal(w.nation, 57, 'nation saved');
  assert.equal(w.round, 1, 'round saved');
  assert.equal(w.history.length, 1, 'history saved');
  assert.equal(await page.evaluate(() => window.__fcw.career.stats.worldWins), 1, 'career counts world wins');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

if (!ONLY || ONLY === 'champions') await step('champions cup: win the Scottish league, qualify, play the quarter final', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="season"]');
  await page.waitForTimeout(500);
  await page.click('#season-league-tabs .pill[data-league="sco"]');
  await page.waitForTimeout(300);
  await page.click('#season-grid .team-card[data-team="283"]');
  await page.waitForTimeout(250);
  await page.click('#btn-season-start');
  await page.waitForTimeout(500);
  for (let r = 0; r < 11; r++) {
    await page.click('#btn-season-play');
    await page.waitForTimeout(500);
    await sim(page, 2.5);
    await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); });
    await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
    await page.evaluate(() => window.__fcw.simulate(0.2));
    await page.waitForTimeout(400);
    await page.click('#btn-rematch');
    await page.waitForFunction(() => { const el = document.getElementById('screen-season'); return el && !el.classList.contains('hidden'); }, null, { timeout: 8000 });
    await page.waitForTimeout(300);
  }
  let s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.done, true, 'season done');
  assert.equal(s.outcome, 'champion', 'scottish champion');
  assert.equal(s.championsQualified, true, 'qualified for the Champions Cup');
  await page.click('#btn-season-next');
  await page.waitForTimeout(600);
  s = await page.evaluate(() => window.__fcw.season);
  assert.ok(s.champions, 'Champions Cup created');
  assert.equal(await page.locator('.ch-panel').count(), 1, 'champions panel shown');
  await page.click('#btn-ch-play');
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(() => window.__fcw.app.matchMode), 'champions', 'champions match started');
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('CHAMPIONS'), 'hud shows champions cup');
  await sim(page, 2.5);
  await page.evaluate(() => { window.__fcw.forceGoal(1); window.__fcw.forceGoal(1); });
  await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await page.evaluate(() => window.__fcw.simulate(0.2));
  await page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  assert.equal(await page.locator('#result-kicker').textContent(), 'CHAMPIONS CUP', 'result kicker');
  await page.click('#btn-rematch');
  await page.waitForTimeout(600);
  s = await page.evaluate(() => window.__fcw.season);
  assert.equal(s.champions.round, 1, 'semi final next');
  assert.equal(s.champions.history.length, 1, 'champions history saved');
  assert.equal(await page.evaluate(() => window.__fcw.career.stats.championsWins), 1, 'career counts champions wins');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

if (!ONLY || ONLY === 'utdeep') await step('ultimate team: rare pack, chemistry styles and SBC challenges', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
  await page.click('[data-action="ultimate"]');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.ut-pack').count(), 5, 'five packs');
  assert.equal(await page.locator('.ut-sbc').count(), 5, 'five challenges');
  assert.equal(await page.locator('#ut-styles .pill').count(), 4, 'four chemistry styles');
  await page.evaluate(() => { const f = window.__fcw; f.app.ultimate = { ...f.app.ultimate, coins: 3000 }; f.utOpenPack('rare'); });
  await page.waitForSelector('#ut-reveal', { state: 'visible', timeout: 6000 });
  assert.equal(await page.locator('.ut-reveal-item').count(), 4, 'four cards in the rare pack');
  const rare = await page.evaluate(() => window.__fcw.ultimate);
  assert.ok(rare.cards.length >= 8, 'rare cards in the club');
  assert.equal(rare.packs, 1, 'pack counted');
  await page.click('#btn-ut-reveal-ok');
  await page.waitForTimeout(300);
  await page.click('[data-uttab="club"]');
  await page.waitForTimeout(400);
  const coins0 = (await page.evaluate(() => window.__fcw.ultimate)).coins;
  const evoId = await page.locator('[data-evolve]').first().getAttribute('data-evolve');
  await page.locator('[data-evolve]').first().click();
  await page.waitForTimeout(300);
  const evo = await page.evaluate(() => window.__fcw.ultimate);
  assert.equal(evo.boosts[evoId], 1, 'card evolved');
  assert.equal(evo.coins, coins0 - 150, 'evolve costs 150 coins');
  assert.ok(await page.locator('.ut-boost').count() >= 1, 'boost badge shown');
  await page.click('[data-uttab="packs"]');
  await page.waitForTimeout(400);
  await page.click('#ut-styles [data-style="attack"]');
  await page.waitForTimeout(300);
  let ut = await page.evaluate(() => window.__fcw.ultimate);
  assert.equal(ut.chemStyle, 'attack', 'style saved');
  const coinsBefore = ut.coins;
  await page.click('[data-sbc="club"]');
  await page.waitForSelector('#ut-reveal', { state: 'visible', timeout: 6000 });
  assert.ok((await page.locator('.ut-reveal-title').textContent()).includes('COINS'), 'SBC reward shown');
  await page.click('#btn-ut-reveal-ok');
  await page.waitForTimeout(300);
  ut = await page.evaluate(() => window.__fcw.ultimate);
  assert.equal(ut.sbcs, 1, 'SBC counted');
  assert.equal(ut.coins, coinsBefore + 400, 'SBC gives 400 coins');
  assert.equal(await page.evaluate(() => window.__fcw.career.stats.sbcs), 1, 'career counts SBCs');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  const saved = await page.evaluate(() => window.__fcw.ultimate);
  assert.equal(saved.chemStyle, 'attack', 'style saved after reload');
  assert.equal(saved.sbcs, 1, 'SBC saved after reload');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

if (!ONLY || ONLY === 'online') await step('online 1v1: create room, join by link, start, sync state, guest input, goal, rematch', async () => {
  const hb = await launchBrowser();
  const gb = await launchBrowser();
  try {
  const host = await newGamePage(hb, ONLINE_URL + FAST, { settle: 900 });
  const guest = await newGamePage(gb, ONLINE_URL + FAST, { settle: 600 });
  await host.page.click('[data-action="online"]');
  await host.page.waitForTimeout(300);
  await host.page.click('#btn-create-room');
  await host.page.waitForFunction(() => !!document.getElementById('room-code'), null, { timeout: 15000 });
  const code = (await host.page.locator('#room-code').textContent()).trim();
  assert.match(code, /^[A-Z0-9]{4}$/, 'room code looks right');

  // guest opens the link with ?room=CODE
  await guest.page.goto(`${ONLINE_URL}/?room=${code}&fast=1`, { waitUntil: 'load' });
  await guest.page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  await guest.page.waitForTimeout(600);
  assert.equal(await guest.page.locator('#join-code').inputValue(), code, 'code filled from link');
  await guest.page.click('#btn-join-room');
  await guest.page.waitForFunction(() => !!document.getElementById('guest-picks'), null, { timeout: 15000 });
  await host.page.waitForFunction(() => !document.getElementById('btn-online-start').disabled, null, { timeout: 15000 });

  // host picks Arsenal (0), guest picks Aston Villa (1)
  await host.page.click('#host-picks .pick-crest[data-hostpick="0"]');
  await host.page.waitForTimeout(300);
  await guest.page.click('#guest-picks .pick-crest[data-guestpick="1"]');
  await guest.page.waitForTimeout(500);
  // host sees the guest pick
  assert.ok((await host.page.locator('#guest-pick-label').textContent()).includes('Aston Villa'), 'host sees guest club');

  await host.page.click('#btn-online-start');
  await host.page.waitForTimeout(800);
  await guest.page.waitForTimeout(800);
  let hs = await snap(host.page);
  let gs = await snap(guest.page);
  assert.equal(hs.state, 'match', 'host in match');
  assert.equal(gs.state, 'match', 'guest in match');
  assert.equal(hs.role, 'host');
  assert.equal(gs.role, 'guest');

  // host fast forwards past kickoff and sends state
  await sim(host.page, 2.5);
  await guest.page.waitForFunction(() => { const s = window.__fcw.snapshot(); return s.phase === 'play' && s.carrier === 4; }, null, { timeout: 8000 });
  gs = await snap(guest.page);
  assert.equal(gs.phase, 'play', `guest sees play phase (got ${gs.phase})`);
  assert.equal(gs.carrier, 4, 'guest sees the kickoff taker');

  // guest input reaches the host: hold stick right on the guest page
  await host.page.evaluate(() => { window.__fcw.match.teams[1].switchLock = 10; });
  hs = await snap(host.page);
  const gIdx = hs.active[1];
  const gz0 = hs.players[1][gIdx].z;
  await guest.page.keyboard.down('KeyD');
  await host.page.waitForFunction(() => window.__fcw.app.net.guestInput.moveX > 0.5, null, { timeout: 10000 });
  await host.page.waitForFunction(([i, z]) => window.__fcw.snapshot().players[1][i].z > z + 0.3, [gIdx, gz0], { timeout: 12000 });
  await guest.page.keyboard.up('KeyD');
  hs = await snap(host.page);
  assert.ok(hs.players[1][gIdx].z > gz0 + 0.3, `guest input moved team 1 on host (${gz0.toFixed(2)} -> ${hs.players[1][gIdx].z.toFixed(2)})`);

  // host scores: guest sees the score and the goal banner
  await host.page.evaluate(() => window.__fcw.forceGoal(1));
  await guest.page.waitForFunction(() => window.__fcw.snapshot().score[0] === 1, null, { timeout: 8000 });
  gs = await snap(guest.page);
  assert.deepEqual(gs.score, [1, 0], 'guest sees the goal');
  assert.equal(await guest.page.locator('#sb-score-home').textContent(), '1', 'guest scoreboard updated');

  // host reaches full time: guest sees the result
  await host.page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await sim(host.page, 0.2);
  await host.page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  assert.equal(await host.page.locator('#screen-result').isVisible(), true, 'host result modal');
  await guest.page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  assert.equal(await guest.page.locator('#screen-result').isVisible(), true, 'guest result modal');
  assert.equal(await guest.page.locator('#btn-rematch').isDisabled(), false, 'guest can ask for a rematch');

  // guest asks for rematch: host starts it right away
  await guest.page.click('#btn-rematch');
  await host.page.waitForFunction(() => window.__fcw.snapshot().phase === 'kickoff', null, { timeout: 8000 });
  await guest.page.waitForFunction(() => { const s = window.__fcw.snapshot(); return s.phase === 'kickoff' && s.score[0] === 0 && s.score[1] === 0; }, null, { timeout: 8000 });
  hs = await snap(host.page);
  gs = await snap(guest.page);
  assert.equal(hs.phase, 'kickoff', 'host rematch kickoff');
  assert.equal(gs.phase, 'kickoff', 'guest rematch kickoff');
  assert.deepEqual(gs.score, [0, 0], 'guest score reset');

  // guest connection drops: it reconnects by itself and the host keeps the match
  await guest.page.evaluate(() => {
    const net = window.__fcw.app.net;
    net.__reconnected = false;
    net.on('reconnected', () => { net.__reconnected = true; });
    net.ws.close();
  });
  await guest.page.waitForFunction(() => window.__fcw.app.net.__reconnected === true, null, { timeout: 12000 });
  await host.page.waitForFunction(() => window.__fcw.app.net.peer === true, null, { timeout: 10000 });
  await host.page.waitForTimeout(3400);
  assert.equal(await host.page.locator('#screen-result').isVisible(), false, 'host did not drop the match');
  hs = await snap(host.page);
  assert.equal(hs.state, 'match', 'host still in match');
  await sim(host.page, 2.5);
  await guest.page.waitForFunction(() => window.__fcw.snapshot().phase === 'play', null, { timeout: 8000 });
  gs = await snap(guest.page);
  assert.equal(gs.phase, 'play', 'guest gets state again after reconnect');

  // guest leaves for real: host sees opponent left after a short wait
  await guest.ctx.close();
  await host.page.waitForFunction(() => { const el = document.getElementById('result-title'); return el && el.textContent.includes('OPPONENT LEFT') && !document.getElementById('screen-result').classList.contains('hidden'); }, null, { timeout: 10000 });
  assert.equal(await host.page.locator('#screen-result').isVisible(), true, 'host sees opponent left');
  assert.ok((await host.page.locator('#result-title').textContent()).includes('OPPONENT LEFT'), 'opponent left title');
  assert.deepEqual(host.errors, [], 'no host page errors');
  assert.deepEqual(guest.errors, [], 'no guest page errors');
  await host.ctx.close();
  } finally { await hb.close(); await gb.close(); }
});

// ============================================================
// 7. QUICK MATCH + LEADERBOARD: two players get matched, play, result goes on the board
// ============================================================
if (!ONLY || ONLY === 'quick') await step('quick match: two players get matched, play, result goes on the leaderboard', async () => {
  const hb = await launchBrowser();
  const gb = await launchBrowser();
  try {
  const host = await newGamePage(hb, ONLINE_URL + FAST, { settle: 900 });
  const guest = await newGamePage(gb, ONLINE_URL + FAST, { settle: 600 });
  await host.page.click('[data-action="online"]');
  await guest.page.click('[data-action="online"]');
  await host.page.waitForTimeout(400);
  await guest.page.waitForTimeout(400);
  assert.equal(await host.page.locator('#btn-quick').isVisible(), true, 'quick match button');
  assert.equal(await host.page.locator('.lb-list').count(), 1, 'leaderboard panel');
  await host.page.fill('#player-name', 'TESTHOST');
  await guest.page.fill('#player-name', 'TESTGUEST');
  await host.page.waitForTimeout(200);
  await guest.page.waitForTimeout(200);
  await host.page.click('#btn-quick');
  await host.page.waitForFunction(() => document.getElementById('online-status').textContent.includes('SEARCHING'), null, { timeout: 8000 });
  await guest.page.click('#btn-quick');
  await host.page.waitForFunction(() => !!document.getElementById('room-code') || !!document.getElementById('guest-picks'), null, { timeout: 15000 });
  await guest.page.waitForFunction(() => !!document.getElementById('room-code') || !!document.getElementById('guest-picks'), null, { timeout: 15000 });
  const hostIsHost = await host.page.evaluate(() => !!document.getElementById('room-code'));
  const hostPage = hostIsHost ? host.page : guest.page;
  const guestPage = hostIsHost ? guest.page : host.page;
  await hostPage.waitForFunction(() => { const b = document.getElementById('btn-online-start'); return b && !b.disabled; }, null, { timeout: 15000 });
  await hostPage.click('#host-picks .pick-crest[data-hostpick="0"]');
  await hostPage.waitForTimeout(300);
  await guestPage.click('#guest-picks .pick-crest[data-guestpick="1"]');
  await hostPage.waitForTimeout(500);
  await hostPage.click('#btn-online-start');
  await hostPage.waitForTimeout(800);
  await guestPage.waitForTimeout(800);
  const hs = await hostPage.evaluate(() => window.__fcw.snapshot());
  const gs = await guestPage.evaluate(() => window.__fcw.snapshot());
  assert.equal(hs.state, 'match', 'host in match');
  assert.equal(gs.state, 'match', 'guest in match');
  await hostPage.evaluate(() => window.__fcw.forceGoal(1));
  await hostPage.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await hostPage.evaluate(() => window.__fcw.simulate(0.2));
  await hostPage.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  await guestPage.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  await hostPage.waitForTimeout(1500);
  const board = await hostPage.evaluate(() => fetch('/api/leaderboard').then((r) => r.json()));
  assert.ok(Array.isArray(board), 'leaderboard list');
  const winnerName = hostIsHost ? 'TESTHOST' : 'TESTGUEST';
  const entry = board.find((e) => e.name === winnerName);
  assert.ok(entry && entry.wins >= 1, `winner on the board (${board.map((e) => e.name).join(',')})`);
  assert.deepEqual(host.errors, [], 'no host errors');
  assert.deepEqual(guest.errors, [], 'no guest errors');
  await host.ctx.close();
  await guest.ctx.close();
  } finally { await hb.close(); await gb.close(); }
});

if (!ONLY || ONLY === 'coop') await step('online 2v2 co-op: host and guest play on the same team vs the computer', async () => {
  const hb = await launchBrowser();
  const gb = await launchBrowser();
  try {
  const host = await newGamePage(hb, ONLINE_URL + FAST, { settle: 900 });
  const guest = await newGamePage(gb, ONLINE_URL + FAST, { settle: 600 });
  await host.page.click('[data-action="online"]');
  await host.page.waitForTimeout(400);
  await host.page.click('#btn-create-room');
  await host.page.waitForFunction(() => { const el = document.getElementById('room-code'); return el && el.textContent.length === 4; }, null, { timeout: 10000 });
  const code = await host.page.locator('#room-code').textContent();
  await guest.page.goto(`${ONLINE_URL}/?room=${code}&fast=1`, { waitUntil: 'load' });
  await guest.page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  await guest.page.waitForTimeout(600);
  assert.equal(await guest.page.locator('#join-code').inputValue(), code, 'code filled from link');
  await guest.page.click('#btn-join-room');
  await guest.page.waitForFunction(() => !!document.getElementById('guest-picks'), null, { timeout: 15000 });
  await host.page.waitForFunction(() => document.getElementById('btn-online-start') && !document.getElementById('btn-online-start').disabled, null, { timeout: 15000 });
  await host.page.click('#online-mode .pill[data-mode="coop"]');
  await host.page.waitForTimeout(500);
  await host.page.click('#btn-online-start');
  await host.page.waitForFunction(() => window.__fcw.app.state === 'match' && window.__fcw.app.matchMode === 'online', null, { timeout: 10000 });
  await guest.page.waitForFunction(() => window.__fcw.app.state === 'match' && window.__fcw.app.matchMode === 'online', null, { timeout: 10000 });
  assert.equal(await host.page.evaluate(() => window.__fcw.app.onlineConfig.coop), true, 'host is in co-op');
  assert.equal(await guest.page.evaluate(() => window.__fcw.app.onlineConfig.coop), true, 'guest is in co-op');
  assert.equal(await guest.page.evaluate(() => window.__fcw.app.localTeam), 0, 'guest plays for team 0');
  assert.ok((await host.page.locator('#hud-mode-text').textContent()).includes('CO-OP'), 'hud shows co-op');
  await host.page.evaluate(() => window.__fcw.simulate(2.6));
  await host.page.waitForTimeout(400);
  const before = await host.page.evaluate(() => { const m = window.__fcw.match; return { partner: m.partnerIdx, x: m.teams[0].players[m.partnerIdx].x, z: m.teams[0].players[m.partnerIdx].z }; });
  await guest.page.keyboard.down('KeyD');
  await guest.page.waitForTimeout(900);
  await guest.page.keyboard.up('KeyD');
  await host.page.waitForTimeout(600);
  const after = await host.page.evaluate(() => { const m = window.__fcw.match; return { partner: m.partnerIdx, x: m.teams[0].players[m.partnerIdx].x, z: m.teams[0].players[m.partnerIdx].z }; });
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 0.3, 'guest input moves the partner player');
  await guest.page.waitForFunction(() => window.__fcw.match.partnerIdx >= 1, null, { timeout: 8000 });
  assert.deepEqual(host.errors, [], 'no host errors');
  assert.deepEqual(guest.errors, [], 'no guest errors');
  await host.ctx.close();
  await guest.ctx.close();
  } finally { await hb.close(); await gb.close(); }
});

if (!ONLY || ONLY === 'onlinecup') await step('online cup: two players meet by quick match and both advance their own cup', async () => {
  const hb = await launchBrowser();
  const gb = await launchBrowser();
  try {
  const host = await newGamePage(hb, ONLINE_URL + FAST, { settle: 900 });
  const guest = await newGamePage(gb, ONLINE_URL + FAST, { settle: 600 });
  await host.page.click('[data-action="cup"]');
  await host.page.waitForTimeout(300);
  await host.page.click('#btn-cup-start');
  await host.page.waitForTimeout(400);
  await guest.page.click('[data-action="cup"]');
  await guest.page.waitForTimeout(300);
  await guest.page.click('#cup-grid .team-card[data-team="1"]');
  await guest.page.waitForTimeout(200);
  await guest.page.click('#btn-cup-start');
  await guest.page.waitForTimeout(400);
  assert.equal(await host.page.evaluate(() => window.__fcw.cup.club), 0, 'host cup club');
  assert.equal(await guest.page.evaluate(() => window.__fcw.cup.club), 1, 'guest cup club');
  await host.page.click('#btn-cup-online');
  await host.page.waitForFunction(() => document.getElementById('online-status').textContent.includes('CUP SEARCH'), null, { timeout: 8000 });
  assert.equal(await host.page.locator('.cup-banner').count(), 1, 'online cup banner');
  await guest.page.click('#btn-cup-back');
  await guest.page.waitForTimeout(300);
  await guest.page.click('[data-action="online"]');
  await guest.page.waitForTimeout(400);
  await guest.page.fill('#player-name', 'GUESTCUP');
  await guest.page.waitForTimeout(200);
  await guest.page.click('#btn-quick');
  await host.page.waitForFunction(() => !!document.getElementById('room-code') || !!document.getElementById('guest-picks'), null, { timeout: 15000 });
  await guest.page.waitForFunction(() => !!document.getElementById('room-code') || !!document.getElementById('guest-picks'), null, { timeout: 15000 });
  const hostIsHost = await host.page.evaluate(() => !!document.getElementById('room-code'));
  assert.equal(hostIsHost, true, 'the cup player who searched first is the host');
  const hostPage = host.page;
  const guestPage = guest.page;
  await hostPage.waitForFunction(() => { const b = document.getElementById('btn-online-start'); return b && !b.disabled; }, null, { timeout: 15000 });
  await hostPage.waitForTimeout(700);
  assert.ok(await hostPage.locator('.cup-note').count() >= 1, 'host sees the cup note');
  assert.ok(await guestPage.locator('.cup-note').count() >= 1, 'guest sees the cup note');
  const lobby = await hostPage.evaluate(() => window.__fcw.app.onlineUI.lobby);
  assert.equal(lobby.cup, true, 'lobby is a cup match');
  assert.deepEqual([lobby.hostTeam, lobby.guestTeam].sort(), [0, 1], 'both cup clubs in the lobby');
  await hostPage.click('#btn-online-start');
  await hostPage.waitForTimeout(900);
  await guestPage.waitForTimeout(900);
  const hs = await hostPage.evaluate(() => ({ state: window.__fcw.snapshot().state, cupOnline: window.__fcw.cupOnline }));
  const gs = await guestPage.evaluate(() => ({ state: window.__fcw.snapshot().state, cupOnline: window.__fcw.cupOnline }));
  assert.equal(hs.state, 'match', 'host in match');
  assert.equal(gs.state, 'match', 'guest in match');
  assert.equal(hs.cupOnline, true, 'host cup match');
  assert.equal(gs.cupOnline, true, 'guest cup match');
  await hostPage.evaluate(() => window.__fcw.forceGoal(1));
  await hostPage.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await hostPage.evaluate(() => window.__fcw.simulate(0.2));
  await hostPage.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  await guestPage.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  await hostPage.waitForTimeout(500);
  assert.equal(await hostPage.locator('#result-kicker').textContent(), 'ONLINE CUP', 'host result kicker');
  assert.equal(await guestPage.locator('#result-kicker').textContent(), 'ONLINE CUP', 'guest result kicker');
  assert.equal(await hostPage.locator('#result-title').textContent(), 'THROUGH!', 'host goes through');
  assert.equal(await guestPage.locator('#result-title').textContent(), 'KNOCKED OUT', 'guest is out');
  const hc = await hostPage.evaluate(() => ({ round: window.__fcw.cup.round, hist: window.__fcw.cup.history.length, alive: window.__fcw.cup.alive }));
  const gc = await guestPage.evaluate(() => ({ round: window.__fcw.cup.round, hist: window.__fcw.cup.history.length, alive: window.__fcw.cup.alive }));
  assert.equal(hc.round, 1, 'host cup moves to the semi final');
  assert.equal(hc.hist, 1, 'host cup has one result');
  assert.equal(hc.alive, true, 'host still in the cup');
  assert.equal(gc.hist, 1, 'guest cup has one result');
  assert.equal(gc.alive, false, 'guest is out of the cup');
  const hc2 = await hostPage.evaluate(() => window.__fcw.career);
  assert.equal(hc2.stats.onlineCupWins, 1, 'online cup win counted');
  await hostPage.click('#btn-rematch');
  await hostPage.waitForTimeout(700);
  assert.equal(await hostPage.evaluate(() => window.__fcw.app.state), 'cup', 'host back on the cup screen');
  assert.ok((await hostPage.locator('#cup-step').textContent()).includes('SEMI FINAL'), 'host cup shows the semi final');
  await guestPage.waitForTimeout(600);
  assert.equal(await guestPage.locator('#screen-result').isVisible(), true, 'guest result stays on screen');
  await guestPage.click('#btn-rematch');
  await guestPage.waitForTimeout(600);
  assert.equal(await guestPage.evaluate(() => window.__fcw.app.state), 'cup', 'guest back on the cup screen');
  assert.ok((await guestPage.locator('#cup-step').textContent()).includes('KNOCKED OUT'), 'guest cup shows knocked out');
  assert.deepEqual(host.errors, [], 'no host errors');
  assert.deepEqual(guest.errors, [], 'no guest errors');
  await host.ctx.close();
  await guest.ctx.close();
  } finally { await hb.close(); await gb.close(); }
});

// ============================================================
// 1.11.0: FINESSE SHOT, PAUSE TACTICS, SOUND MIXER, QUALITY MODES
// ============================================================
if (!ONLY || ONLY === 'craft') await step('craft: finesse shot, pause tactics, sound mixer, quality modes', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });

  // controls list the finesse shot
  await page.click('[data-action="controls"]');
  await page.waitForTimeout(200);
  const controls = await page.locator('#controls-grid').textContent();
  assert.ok(controls.includes('Finesse shot'), 'controls explain the finesse shot');
  await page.click('#btn-controls-close');
  await page.waitForTimeout(150);

  // sound mixer: open, change, reset, saved
  assert.equal(await page.locator('#btn-mixer-menu').isVisible(), true, 'mixer chip on the menu');
  await page.click('#btn-mixer-menu');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#screen-audio').isVisible(), true, 'mixer opens');
  await page.evaluate(() => {
    const el = document.getElementById('vol-music');
    el.value = '40';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert.equal(await page.evaluate(() => window.__fcw.audio.volumes.music), 40, 'music slider changes the volume');
  assert.equal(await page.locator('#vol-music-val').textContent(), '40', 'slider shows the value');
  const savedMix = await page.evaluate(() => JSON.parse(localStorage.getItem('fcw_audio_v1') || '{}'));
  assert.equal(savedMix.music, 40, 'mixer is saved in the browser');
  await page.click('#btn-audio-reset');
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => window.__fcw.audio.volumes.music), 100, 'reset puts all channels back to 100');
  await page.evaluate(() => {
    const el = document.getElementById('vol-crowd');
    el.value = '55';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('#btn-audio-close');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#screen-audio').isVisible(), false, 'mixer closes');

  // quality chip cycles low -> auto -> high -> low in fast mode and saves the pick
  assert.equal(await page.evaluate(() => window.__fcw.app.quality), 'low', 'fast mode starts on low quality');
  assert.equal(await page.locator('#btn-quality-menu').textContent(), 'QUALITY: LOW');
  await page.click('#btn-quality-menu');
  assert.equal(await page.locator('#btn-quality-menu').textContent(), 'QUALITY: AUTO');
  await page.click('#btn-quality-menu');
  assert.equal(await page.locator('#btn-quality-menu').textContent(), 'QUALITY: HIGH');
  assert.equal(await page.evaluate(() => localStorage.getItem('fcw_quality_v1')), 'high', 'quality is saved');
  await page.click('#btn-quality-menu');
  assert.equal(await page.locator('#btn-quality-menu').textContent(), 'QUALITY: LOW');

  // reload: the saved mixer volume comes back
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__fcwReady === true, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.__fcw.audio.volumes.crowd), 55, 'crowd volume is restored after reload');

  // solo match: pause, change tactic, resume, HUD shows the new plan
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  await page.click('#tactic-row .pill[data-tactic="press"]');
  await page.waitForTimeout(150);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(500);
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('HIGH PRESS'), 'hud shows the plan before the pause');
  await sim(page, 2.5);
  await page.click('#btn-pause');
  await page.waitForTimeout(250);
  assert.equal(await page.locator('#screen-pause').isVisible(), true, 'pause modal opens');
  assert.equal(await page.locator('#pause-tactic-row .pill').count(), 4, 'four tactics in the pause modal');
  assert.equal(await page.locator('#pause-tactic-row .pill.sel').getAttribute('data-tactic'), 'press', 'current plan is selected');
  await page.click('#pause-tactic-row .pill[data-tactic="counter"]');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#pause-tactic-row .pill.sel').getAttribute('data-tactic'), 'counter', 'new plan is selected');
  assert.ok((await page.locator('#pause-tactic-blurb').textContent()).includes('deep'), 'blurb explains the new plan');
  assert.equal(await page.evaluate(() => window.__fcw.match.tactics[0]), 'counter', 'match tactic changed');
  assert.equal(await page.evaluate(() => window.__fcw.app.selection.tactic), 'counter', 'selection keeps the new plan');
  await page.click('#btn-resume');
  await page.waitForTimeout(200);
  assert.ok((await page.locator('#hud-mode-text').textContent()).includes('COUNTER'), 'hud shows the new plan after the pause');

  // finesse shot: hold sprint, charge shoot, release
  await page.evaluate(() => {
    const m = window.__fcw.match;
    m.phase = 'play'; m.phaseTime = 0;
    const p = m.teams[0].players[4];
    p.state = 'idle'; p.stateTime = 0; p.charging = false; p.charge = 0;
    p.x = 2; p.z = 18; p.vx = 0; p.vz = 0;
    m.teams[0].active = 4;
    m.carrier = p; m.ball.x = 2; m.ball.z = 18.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0; m.ball.spin = 0;
    const gk = m.teams[1].players[0];
    gk.x = 1.5; gk.z = -32.9;
    for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 0; o.z = -26; o.tackleCd = 5; } }
  });
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyK');
  await page.waitForFunction(() => { const m = window.__fcw.match; const p = m.teams[0].players[4]; return p.charging && p.charge > 0.2; }, null, { timeout: 8000 }).catch(() => {});
  await page.keyboard.up('KeyK');
  await page.waitForFunction(() => window.__fcw.match.lastShotKind === 'finesse', null, { timeout: 8000 }).catch(() => {});
  await page.keyboard.up('ShiftLeft');
  const fin = await page.evaluate(() => {
    const m = window.__fcw.match;
    return { kind: m.lastShotKind, finesse: m.teams[0].stats.finesse, spin: m.ball.spin, vx: m.ball.vx, vz: m.ball.vz };
  });
  assert.equal(fin.kind, 'finesse', 'sprint plus shoot is a finesse shot');
  assert.equal(fin.finesse, 1, 'finesse shot counted in the stats');
  assert.ok(Math.abs(fin.spin) > 0.8, `finesse shot has curl (${fin.spin})`);
  assert.ok(Math.hypot(fin.vx, fin.vz) < 24, 'finesse shot is slower than a power shot');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 1.12.0: ONE-TWO, ASSISTS, MISS REACTION
// ============================================================
if (!ONLY || ONLY === 'onetwo') await step('onetwo: give and go, assist on the goal banner, star player, miss reaction', async () => {
  const browser = await launchBrowser();
  try {
  const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });

  // controls explain the one-two
  await page.click('[data-action="controls"]');
  await page.waitForTimeout(200);
  const controls = await page.locator('#controls-grid').textContent();
  assert.ok(controls.includes('One-two (sprint + pass)'), 'controls explain the one-two');
  assert.ok(controls.includes('one-two'), 'touch note explains the one-two');
  await page.click('#btn-controls-close');
  await page.waitForTimeout(150);

  // solo match: hold sprint and press pass to start a one-two
  await page.click('[data-action="solo"]');
  await page.waitForTimeout(250);
  await page.click('#btn-kickoff');
  await page.waitForTimeout(400);
  await sim(page, 2.5);
  await page.evaluate(() => {
    const m = window.__fcw.match;
    m.phase = 'play'; m.phaseTime = 0; m.kickoffGrace = 0;
    const t = m.teams[0];
    const p = t.players[3];
    const mate = t.players[4];
    for (const o of m.teams[1].players) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; o.tackleCd = 5; o.decisionT = 5; }
    p.x = 0; p.z = 0; p.vx = 0; p.vz = 0; p.state = 'idle'; p.stateTime = 0; p.charging = false;
    mate.x = 0; mate.z = 7; mate.vx = 0; mate.vz = 0; mate.state = 'idle'; mate.stateTime = 0;
    t.active = 3;
    m.carrier = p; m.ball.x = 0; m.ball.z = 0.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0;
  });
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => !!window.__fcw.match.oneTwo, null, { timeout: 6000 }).catch(() => {});
  await page.keyboard.up('Space');
  await page.keyboard.up('ShiftLeft');
  const ot = await page.evaluate(() => {
    const m = window.__fcw.match;
    const t = m.teams[0];
    return { oneTwo: m.oneTwo ? m.oneTwo.player.idx : -1, stat: t.stats.oneTwos, active: t.active };
  });
  assert.equal(ot.oneTwo, 3, 'sprint plus pass starts a one-two');
  assert.equal(ot.stat, 1, 'one-two counted in the stats');
  assert.equal(ot.active, 4, 'control moves to the receiver');

  // the passer runs forward after the give
  await page.waitForFunction(() => window.__fcw.match.teams[0].players[3].z > 0.8, null, { timeout: 6000 }).catch(() => {});
  const run = await page.evaluate(() => {
    const m = window.__fcw.match;
    return { z: m.teams[0].players[3].z, stat: m.teams[0].stats.oneTwos };
  });
  assert.ok(run.z > 0.8, `the passer runs forward after the give (${run.z})`);
  assert.equal(run.stat, 1, 'one-two stays counted');

  // the receiver has the ball and presses pass: the return pass looks for the runner
  await page.evaluate(() => {
    const m = window.__fcw.match;
    const t = m.teams[0];
    const mate = t.players[4];
    const runner = t.players[3];
    mate.x = 0; mate.z = 10; mate.vx = 0; mate.vz = 0; mate.state = 'idle'; mate.stateTime = 0;
    runner.x = 0; runner.z = 16; runner.vx = 0; runner.vz = 0; runner.state = 'idle'; runner.stateTime = 0;
    t.active = 4;
    m.carrier = mate; m.lastTouch = mate;
    m.ball.x = 0; m.ball.z = 10.4; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0; m.ball.spin = 0;
    m.oneTwo = { player: runner, team: 0, t: 2.5 };
  });
  await page.keyboard.press('Space');
  await page.waitForFunction(() => { const m = window.__fcw.match; return m.lastPass && m.lastPass.to && m.lastPass.to.idx === 3; }, null, { timeout: 6000 }).catch(() => {});
  const back = await page.evaluate(() => {
    const m = window.__fcw.match;
    return { target: m.passTarget ? m.passTarget.idx : -1, lastTo: m.lastPass && m.lastPass.to ? m.lastPass.to.idx : -1, active: m.teams[0].active };
  });
  assert.equal(back.target, 3, 'the return pass looks for the runner');
  assert.equal(back.lastTo, 3, 'the return pass goes to the runner');
  assert.equal(back.active, 3, 'control moves to the runner');

  // wide shot: the crowd reacts and the commentary says it went wide
  await page.evaluate(() => {
    const m = window.__fcw.match;
    m.phase = 'play'; m.phaseTime = 0; m.freekick = null; m.kickoffGrace = 0; m.oneTwo = null; m.lastPass = null;
    const t = m.teams[0];
    const p = t.players[4];
    const gk = m.teams[1].players[0];
    gk.x = 0; gk.z = -33.2; gk.state = 'idle'; gk.gkHold = 0;
    for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 20; o.z = -20; o.vx = 0; o.vz = 0; o.tackleCd = 5; o.decisionT = 5; } }
    p.x = 0; p.z = 4; p.vx = 0; p.vz = 0; p.state = 'idle'; p.stateTime = 0;
    t.active = 4;
    m.carrier = p; m.ball.x = 0; m.ball.z = 4.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0; m.ball.spin = 0;
    m.rng = () => 1;
    m.shoot(p, 1, { human: true, aimY: 1 });
  });
  await sim(page, 1.6);
  await page.waitForTimeout(150);
  const miss = await page.evaluate(() => {
    const m = window.__fcw.match;
    return { phase: m.phase, score: m.teams[0].score, shots: m.teams[0].stats.shots, comm: document.getElementById('commentary-text').textContent };
  });
  assert.equal(miss.phase, 'play', 'no goal on the wide shot');
  assert.equal(miss.score, 0, 'score stays 0');
  assert.ok(miss.shots >= 1, 'wide shot counted');
  assert.ok(/Wide|Off target|Just past/.test(miss.comm), `commentary calls the miss (${miss.comm})`);

  // pass then goal: the goal banner shows the assist and the result star is set
  const goalInfo = await page.evaluate(() => {
    const m = window.__fcw.match;
    m.phase = 'play'; m.phaseTime = 0; m.freekick = null; m.kickoffGrace = 0; m.oneTwo = null; m.lastPass = null; m.shotInFlight = null;
    m.rng = () => 0.5;
    const t = m.teams[0];
    const passer = t.players[3];
    const scorer = t.players[4];
    const gk = m.teams[1].players[0];
    gk.x = 2.8; gk.z = -33.2; gk.state = 'idle'; gk.gkHold = 0;
    for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; o.tackleCd = 5; o.decisionT = 5; } }
    passer.x = 0; passer.z = 14; passer.vx = 0; passer.vz = 0; passer.state = 'idle'; passer.stateTime = 0;
    scorer.x = 0; scorer.z = 21; scorer.vx = 0; scorer.vz = 0; scorer.state = 'idle'; scorer.stateTime = 0;
    t.active = 3;
    m.carrier = passer; m.ball.x = 0; m.ball.z = 14.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0; m.ball.spin = 0;
    m.pass(passer, { target: { mate: scorer, x: 0, z: 21 } });
    m.carrier = scorer; m.ball.x = 0; m.ball.z = 21.5; m.ball.y = 0.18; m.ball.vx = 0; m.ball.vz = 0; m.ball.spin = 0;
    m.shoot(scorer, 1, { human: true, aimY: -0.6, curve: 0 });
    window.__fcw.simulate(1.2);
    const log = m.goalLog[m.goalLog.length - 1] || null;
    return { phase: m.phase, score: m.teams[0].score, log, banner: document.getElementById('center-overlay').textContent, stats: { ...t.stats } };
  });
  assert.equal(goalInfo.phase, 'goal', 'goal phase after the shot');
  assert.equal(goalInfo.score, 1, 'goal counted');
  assert.ok(goalInfo.log && goalInfo.log.assistName, 'goal log keeps the assist');
  assert.equal(goalInfo.stats.assists, 1, 'assist counted in the stats');
  assert.ok(goalInfo.banner.includes('ASSIST'), `goal banner shows the assist (${goalInfo.banner})`);

  // full time: result shows the new stat rows and the star player
  await page.evaluate(() => { const m = window.__fcw.match; m.phase = 'play'; m.half = 2; m.time = m.totalSeconds - 0.05; });
  await sim(page, 0.2);
  await page.waitForSelector('#screen-result', { state: 'visible', timeout: 8000 });
  const statsText = await page.locator('#result-stats').textContent();
  assert.ok(statsText.includes('ASSISTS'), 'result stats show assists');
  assert.ok(statsText.includes('ONE-TWOS'), 'result stats show one-twos');
  const star = await page.locator('#result-star').textContent();
  assert.ok(star.includes('STAR PLAYER'), 'result shows the star player');
  assert.ok(star.includes('GOAL'), 'star player shows the goals');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  } finally { await browser.close(); }
});

// ============================================================
// 1.13.0: REPO AGENT LINE ON THE MENU
// ============================================================
if (!ONLY || ONLY === 'agent') await step('agent: menu shows the repo agent line in light paper style', async () => {
  const browser = await launchBrowser();
  try {
    const { ctx, page, errors } = await newGamePage(browser, srv.url + FAST, { settle: 900 });
    assert.equal(await page.locator('#screen-menu').isVisible(), true, 'menu visible');
    assert.equal(await page.locator('#agent-line').isVisible(), true, 'agent line visible');
    assert.equal((await page.locator('.agent-badge').textContent()).trim(), 'REPO AGENT');
    const line = (await page.locator('#agent-line-text').textContent()).trim();
    assert.match(line, /^agent: .+ · hit rate \d+% \(\d+\/\d+\) · \d+ blocked$/, `agent line format (${line})`);
    const style = await page.locator('#agent-line').evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, color: s.color, badgeBg: getComputedStyle(el.querySelector('.agent-badge')).backgroundColor };
    });
    const bg = style.bg.match(/\d+/g).map(Number);
    assert.ok((bg[0] + bg[1] + bg[2]) / 3 > 180, `light paper background (${style.bg})`);
    const fg = style.color.match(/\d+/g).map(Number);
    assert.ok((fg[0] + fg[1] + fg[2]) / 3 < 80, `dark ink text (${style.color})`);
    const badge = style.badgeBg.match(/\d+/g).map(Number);
    assert.ok((badge[0] + badge[1] + badge[2]) / 3 < 60, `dark badge (${style.badgeBg})`);
    assert.deepEqual(errors, [], 'no page errors');
    await ctx.close();
  } finally {
    await browser.close();
  }
});

await srv.close();
console.log('\n==== SUMMARY ====');
for (const r of results) console.log(r);
console.log(failed === 0 ? 'ALL E2E TESTS PASSED' : `${failed} E2E TEST(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
