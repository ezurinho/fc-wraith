// Unit tests for physics, match rules, AI and input mapping. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { PITCH, PHYS, CLUBS, DIFFICULTY, LENGTHS, FORMATION, LEAGUES, VERSION, GAME_NAME, THEMES, TACTICS, TACTIC_IDS, tacticById } from '../src/config.js';
import { createBall, stepBall } from '../src/physics.js';
import { Match, normalizeTactic, starPlayer } from '../src/match.js';
import { InputManager, padKind, GLYPHS, emptyState, clearEdges, padPollDelay, PAD_POLL_MS, PAD_IDLE_MS } from '../src/input.js';
import { makeRng, formatClock, pointSegment, angleDiff } from '../src/utils.js';
import { newCup, finishRound, playerOpponent, roundName, cupPath, aiWinner, aiScore, shootout } from '../src/cup.js';
import { emptyCareer, recordMatch, recordCupStart, loadCareer, saveCareer, scorersFromLog, volleyGoalsFromLog, recordTransfer, recordPenaltyWin, recordFreeKick, recordSbc, CAREER_KEY, onlineRank, ONLINE_RANKS } from '../src/career.js';
import { emptyProfile, loadProfile, saveProfile, xpForLevel, levelInfo, addXp, matchXp, trophyList, checkTrophies, setBall, TROPHIES, BALLS, PROFILE_KEY } from '../src/achievements.js';
import { newSeason, finishSeasonRound, playerFixture, startNextSeason, sortTable, saveSeason, loadSeason, seasonTeams, seasonSign, seasonSell, seasonBoost, seasonTrain, seasonRenew, seasonPromote, seasonAcceptOffer, seasonRejectOffer, finishChampionsRound, makeChampions, championsPath, championsOpponent, DIVISIONS, SEASON_KEY, UPGRADES, MAX_UPGRADE, upgradeLevel, upgradeCost, buyUpgrade } from '../src/season.js';
import { allCards, newUltimate, loadUltimate, saveUltimate, openPack, setSquadSlot, autoFill, teamRating, chemistry, utBoost, recordUtMatch, sellCard, PACKS, CHEM_STYLES, SBCS, sbcProgress, completeSbc, setChemStyle, getCard, SELL_PRICE, EVOLVE_COSTS, MAX_EVOLVE, cardRating, boostedCard, evolveCost, evolveCard, ownedCards, squadCards } from '../src/ultimate.js';
import { DAILY_LIST, DAILY_KEY, dayKey, dailyById, dailyForDay, newDaily, loadDaily, saveDaily, dailyEvent } from '../src/daily.js';
import { NATIONS, newWorld, finishWorldRound, worldPath, worldOpponent, worldRoundName, saveWorld, loadWorld, WORLD_KEY } from '../src/world.js';
import { newSquad, growSquad, squadRating, makeMarket, signPlayer, sellPlayer, playerValue, prizeMoney, BASE_BUDGET } from '../src/squad.js';
import { crestSvg } from '../src/crests.js';
import { CONFEDERATIONS } from '../src/nations.js';
import { GameAudio, clampVolume, normalizeVolumes, busGain, MIX_KEYS, MIX_DEFAULTS, MIX_BASE, GOAL_JINGLE } from '../src/audio.js';
import { QUALITY_MODES, normalizeQuality, nextQuality, qualityLabel, QualityGuard } from '../src/perf.js';
import { newShootout, penaltyDecided, penaltyKickNumber, pickFreeKickSpot, newFreeKickPractice, freeKickResult } from '../src/practice.js';
import worker, { SECURITY_HEADERS, withSecurityHeaders } from '../worker/index.js';

const DT = 1 / 60;

function run(match, seconds, inputs = [null, null], onStep = null) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    match.step(DT, inputs);
    if (onStep) onStep(match, i);
  }
}

test('config: real clubs, leagues, difficulty and lengths are complete', () => {
  assert.ok(CLUBS.length >= 300, 'all real clubs');
  const ids = new Set(CLUBS.map((c) => c.id));
  assert.equal(ids.size, CLUBS.length, 'club ids are unique');
  for (const c of CLUBS) {
    assert.match(c.colors.primary, /^#[0-9a-f]{6}$/i);
    assert.equal(c.players.length, 5);
    assert.equal(new Set(c.players).size, 5, 'five different players');
    assert.ok(c.rating.att > 50 && c.rating.def > 50);
    assert.ok(LEAGUES.some((l) => l.id === c.league), 'club has a league');
  }
  assert.ok(LEAGUES.length >= 16, 'real leagues');
  for (const l of LEAGUES) {
    const n = CLUBS.filter((c) => c.league === l.id).length;
    assert.ok(n >= 12 && n % 2 === 0, 'even league size for a full season');
  }
  assert.ok(CLUBS.some((c) => c.name === 'Real Madrid'));
  assert.ok(CLUBS.some((c) => c.name === 'Manchester City'));
  assert.ok(CLUBS.some((c) => c.name === 'Boca Juniors'));
  assert.ok(CLUBS.some((c) => c.name === 'Bayern Munich'));
  assert.ok(CLUBS.some((c) => c.name === 'Al-Hilal'));
  assert.deepEqual(Object.keys(DIFFICULTY), ['rookie', 'pro', 'legend']);
  assert.equal(LENGTHS.length, 3);
  assert.equal(FORMATION.length, 5);
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
});

test('utils: clock, segment distance, angle diff', () => {
  assert.equal(formatClock(125), '2:05');
  assert.equal(formatClock(0), '0:00');
  const seg = pointSegment(0, 5, -10, 0, 10, 0);
  assert.equal(seg.d, 5);
  assert.ok(Math.abs(angleDiff(3.1, -3.1)) < 0.1);
});

test('physics: ball falls, bounces and settles', () => {
  const b = createBall();
  b.y = 3;
  let bounced = false;
  for (let i = 0; i < 300; i++) {
    const ev = stepBall(b, DT);
    if (ev.bounce) bounced = true;
  }
  assert.ok(bounced, 'ball should bounce');
  assert.ok(b.y >= PITCH.ballR - 0.001);
  assert.ok(Math.abs(b.vy) < 0.5);
});

test('physics: rolling ball slows down and stops', () => {
  const b = createBall();
  b.vx = 8;
  for (let i = 0; i < 600; i++) stepBall(b, DT);
  assert.ok(Math.hypot(b.vx, b.vz) < 0.2);
});

test('physics: side boards bounce the ball back', () => {
  const b = createBall();
  b.x = 21; b.vx = 12;
  let wall = false;
  for (let i = 0; i < 60; i++) {
    const ev = stepBall(b, DT);
    if (ev.wall) wall = true;
  }
  assert.ok(wall);
  assert.ok(b.x <= PITCH.wallX - PITCH.wallT / 2 - PITCH.ballR + 0.001);
  assert.ok(b.vx < 0);
});

test('physics: goal inside the mouth, no goal outside', () => {
  const b = createBall();
  b.z = 33; b.vz = 10; b.y = 0.2;
  let goal = 0;
  for (let i = 0; i < 30; i++) {
    const ev = stepBall(b, DT);
    if (ev.goal) goal = ev.goal;
  }
  assert.equal(goal, 1);
  assert.equal(b.inNet, true);
  assert.ok(b.z <= PITCH.halfL + PITCH.goalD);

  const b2 = createBall();
  b2.x = 5; b2.z = 33; b2.vz = 10; b2.y = 0.2;
  let goal2 = 0;
  for (let i = 0; i < 60; i++) {
    const ev = stepBall(b2, DT);
    if (ev.goal) goal2 = ev.goal;
  }
  assert.equal(goal2, 0);
  assert.equal(b2.inNet, false);
  assert.ok(b2.z <= PITCH.wallZ);
});

test('physics: post and crossbar hit', () => {
  const b = createBall();
  b.x = PITCH.goalW / 2; b.z = 33; b.vz = 10; b.y = 0.5;
  let post = false;
  for (let i = 0; i < 30; i++) {
    const ev = stepBall(b, DT);
    if (ev.post) post = true;
  }
  assert.ok(post, 'post should be hit');

  const b2 = createBall();
  b2.x = 0; b2.z = 33; b2.vz = 10; b2.y = PITCH.goalH;
  let bar = false;
  for (let i = 0; i < 30; i++) {
    const ev = stepBall(b2, DT);
    if (ev.post) bar = true;
  }
  assert.ok(bar, 'crossbar should be hit');
});

test('physics: spin curves the ball', () => {
  const a = createBall();
  a.z = 0; a.vz = 20; a.y = 0.5;
  const c = createBall();
  c.z = 0; c.vz = 20; c.y = 0.5; c.spin = 1.5;
  for (let i = 0; i < 30; i++) { stepBall(a, DT); stepBall(c, DT); }
  assert.ok(Math.abs(c.x - a.x) > 0.2, 'spin should move the ball sideways');
});

test('match: kickoff countdown then play with the ball at the center', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(7) });
  assert.equal(m.phase, 'kickoff');
  run(m, 2.0);
  assert.equal(m.phase, 'kickoff');
  run(m, 0.5);
  assert.equal(m.phase, 'play');
  assert.ok(m.carrier, 'a player should have the ball');
  assert.equal(m.carrier.team, 0);
  assert.ok(Math.hypot(m.ball.x, m.ball.z) < 1.5);
});

test('match: human moves, passes, shoots and slides', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(11) });
  run(m, 2.5);
  const active = m.teams[0].players[m.teams[0].active];
  const z0 = active.z;
  const move = { ...emptyState('keyboard'), moveX: 1, moveY: 0 };
  run(m, 0.8, [move, null]);
  assert.ok(active.z > z0 + 2, 'player should move to the right');

  // shoot: hold then release (make sure the active player has the ball and no rival is close)
  for (const o of m.teams[1].players) { o.x = 0; o.z = -24; o.vx = 0; o.vz = 0; o.tackleCd = 5; }
  const shooter = m.teams[0].players[m.teams[0].active];
  shooter.state = 'idle'; shooter.stateTime = 0;
  m.carrier = shooter;
  m.ball.x = shooter.x; m.ball.z = shooter.z + 0.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  const hold = { ...emptyState('keyboard'), shoot: true, shootHeld: true };
  m.step(DT, [hold, null]);
  assert.ok(shooter.charging, 'charging should start');
  run(m, 0.4, [{ ...emptyState('keyboard'), shootHeld: true }, null]);
  assert.ok(shooter.charge > 0.4);
  const rel = { ...emptyState('keyboard'), shootReleased: true };
  m.step(DT, [rel, null]);
  assert.equal(m.carrier, null, 'ball is loose after the shot');
  assert.ok(Math.hypot(m.ball.vx, m.ball.vz) > 15, 'shot should be fast');
  assert.ok(m.teams[0].stats.shots >= 1);

  // pass: give the ball back and press pass
  run(m, 1.0);
  m.carrier = m.teams[0].players[3];
  m.carrier.x = 0; m.carrier.z = 0; m.ball.x = 0; m.ball.z = 0.5; m.ball.vx = 0; m.ball.vz = 0;
  m.teams[0].active = 3;
  const pass = { ...emptyState('keyboard'), pass: true };
  m.step(DT, [pass, null]);
  assert.ok(m.teams[0].stats.passes >= 1, 'pass counted');
  assert.notEqual(m.carrier, m.teams[0].players[3]);

  // slide tackle when not carrying
  run(m, 0.6);
  m.carrier = null;
  m.teams[0].active = 4;
  const p = m.teams[0].players[4];
  p.state = 'idle'; p.tackleCd = 0;
  const slide = { ...emptyState('keyboard'), tackle: true, moveX: 1 };
  m.step(DT, [slide, null]);
  assert.equal(p.state, 'slide');
});

test('match: a clean shot scores, then kickoff for the other team', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(3) });
  run(m, 2.5);
  const shooter = m.teams[0].players[4];
  const gk = m.teams[1].players[0];
  // put the shooter in front of the goal, keeper out of the way
  shooter.x = 0; shooter.z = 24; shooter.yaw = 0;
  m.ball.x = 0; m.ball.z = 24.6; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  m.carrier = shooter;
  gk.x = 2.8; gk.z = -33.2;
  m.shoot(shooter, 1, { human: true, aimY: -0.6, curve: 0 });
  let goalEv = null;
  for (let i = 0; i < 120 && !goalEv; i++) {
    m.step(DT, [null, null]);
    goalEv = m.events.find((e) => e.type === 'goal') || null;
  }
  assert.ok(goalEv, 'goal event should fire');
  assert.equal(m.teams[0].score, 1);
  assert.equal(m.phase, 'goal');
  run(m, 3.8);
  assert.equal(m.phase, 'kickoff');
  assert.equal(m.kickoffTeam, 1, 'conceding team kicks off');
});

test('match: half time swaps sides, full time ends the match', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 120, humanTeams: [true, false], rng: makeRng(5) });
  run(m, 2.5);
  m.time = 59.9;
  run(m, 0.2);
  assert.equal(m.phase, 'halftime');
  const dir0 = m.teams[0].attackDir;
  m.startSecondHalf();
  assert.equal(m.half, 2);
  assert.equal(m.teams[0].attackDir, -dir0);
  assert.equal(m.phase, 'kickoff');
  run(m, 2.5);
  m.time = 119.9;
  run(m, 0.2);
  assert.equal(m.phase, 'fulltime');
});

test('match: AI vs AI plays a full match without breaking', () => {
  const m = new Match({ home: 2, away: 4, difficulty: 'pro', seconds: 240, humanTeams: [false, false], rng: makeRng(42) });
  let guard = 0;
  while (m.phase !== 'fulltime' && guard < 40000) {
    m.step(DT, [null, null]);
    if (m.phase === 'halftime') m.startSecondHalf();
    guard++;
    if (guard % 300 === 0) {
      for (const t of m.teams) {
        for (const p of t.players) {
          assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z), 'player position is finite');
          assert.ok(Math.abs(p.x) <= PITCH.wallX && Math.abs(p.z) <= PITCH.halfL + 0.01, 'player stays on the pitch');
        }
      }
      assert.ok(Number.isFinite(m.ball.x) && Number.isFinite(m.ball.y) && Number.isFinite(m.ball.z));
      assert.ok(Math.abs(m.ball.x) <= PITCH.wallX + 0.1);
      assert.ok(Math.abs(m.ball.z) <= PITCH.halfL + PITCH.goalD + 0.1);
    }
  }
  assert.equal(m.phase, 'fulltime');
  const totalShots = m.teams[0].stats.shots + m.teams[1].stats.shots;
  const totalPasses = m.teams[0].stats.passes + m.teams[1].stats.passes;
  assert.ok(totalShots > 0, 'AI should shoot');
  assert.ok(totalPasses > 0, 'AI should pass');
  const poss = m.possession();
  assert.equal(poss[0] + poss[1], 100);
});

test('match: pass target follows the stick direction', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(9) });
  run(m, 2.5);
  const passer = m.teams[0].players[3];
  passer.x = 0; passer.z = 0;
  const mates = m.teams[0].players;
  mates[1].x = -8; mates[1].z = 0; mates[1].vx = 0; mates[1].vz = 0;
  mates[2].x = 8; mates[2].z = 0; mates[2].vx = 0; mates[2].vz = 0;
  mates[4].x = 0; mates[4].z = 10; mates[4].vx = 0; mates[4].vz = 0;
  const right = m.findPassTarget(passer, m.teams[0], { dirX: 1, dirZ: 0 });
  assert.equal(right.mate.idx, 2, 'stick right picks the +Z mate');
  const left = m.findPassTarget(passer, m.teams[0], { dirX: -1, dirZ: 0 });
  assert.equal(left.mate.idx, 1, 'stick left picks the -Z mate');
  const up = m.findPassTarget(passer, m.teams[0], { dirX: 0, dirZ: 1 });
  assert.equal(up.mate.idx, 4, 'stick up picks the +X mate');
});

test('match: snapshot round trip keeps the state', () => {
  const a = new Match({ home: 1, away: 3, difficulty: 'legend', seconds: 240, humanTeams: [true, false], rng: makeRng(21) });
  run(a, 2.5);
  run(a, 3.0, [{ ...emptyState('keyboard'), moveX: 1, moveY: 0.4 }, null]);
  const snap = a.getSnapshot();
  const b = new Match({ home: 1, away: 3, difficulty: 'legend', seconds: 240, humanTeams: [true, true], rng: makeRng(22) });
  b.applySnapshot(snap);
  assert.ok(Math.abs(b.time - a.time) < 0.02);
  assert.equal(b.phase, a.phase);
  assert.deepEqual(b.teams.map((t) => t.score), a.teams.map((t) => t.score));
  assert.ok(Math.abs(b.ball.x - a.ball.x) < 0.02);
  assert.ok(Math.abs(b.ball.z - a.ball.z) < 0.02);
  for (let i = 0; i < 5; i++) {
    assert.ok(Math.abs(b.teams[0].players[i].x - a.teams[0].players[i].x) < 0.02);
    assert.ok(Math.abs(b.teams[1].players[i].z - a.teams[1].players[i].z) < 0.02);
  }
  assert.equal(b.carrier ? b.carrier.id : -1, a.carrier ? a.carrier.id : -1);
});

test('match: keeper saves a shot straight at him', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(31) });
  run(m, 2.5);
  const gk = m.teams[1].players[0];
  gk.x = 0; gk.z = -33.0;
  m.ball.x = 0; m.ball.z = -20; m.ball.y = 0.4; m.ball.vx = 0; m.ball.vz = -18; m.ball.vy = 0.5; m.ball.spin = 0;
  m.carrier = null;
  let saved = false;
  for (let i = 0; i < 90; i++) {
    m.step(DT, [null, null]);
    if (m.events.some((e) => e.type === 'save')) saved = true;
  }
  assert.ok(saved, 'keeper should save');
  assert.ok(m.teams[1].stats.saves >= 1);
  assert.equal(m.teams[0].score, 0);
});

test('input: gamepad kind and glyphs', () => {
  assert.equal(padKind('DualSense Wireless Controller'), 'ps');
  assert.equal(padKind('Sony PLAYSTATION(R)3 Controller'), 'ps');
  assert.equal(padKind('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox');
  assert.equal(padKind('Standard Gamepad'), 'xbox');
  for (const k of ['keyboard', 'keyboard2', 'xbox', 'ps', 'touch']) {
    for (const key of ['pass', 'shoot', 'through', 'tackle', 'switch', 'sprint', 'pause', 'move']) {
      assert.ok(GLYPHS[k][key], `${k}.${key} glyph exists`);
    }
  }
});

test('input: gamepad buttons map to the right actions (FIFA style)', () => {
  const mgr = new InputManager();
  const mkPad = (id, pressed = {}, axes = [0, 0]) => ({
    id, index: 0, connected: true, axes,
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!pressed[i], value: pressed[i] ? 1 : 0 })),
  });
  const origNav = globalThis.navigator;
  let pad = mkPad('Xbox Wireless Controller', {}, [0, 0]);
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });
  try {
    mgr.poll();
    assert.equal(mgr.padStates[0].padKind, 'xbox');
    assert.equal(mgr.padStates[0].moveX, 0);

    // left stick right + up
    pad = mkPad('Xbox Wireless Controller', {}, [1, -1]);
    mgr.poll();
    assert.ok(mgr.padStates[0].moveX > 0.9);
    assert.ok(mgr.padStates[0].moveY > 0.9);

    // A = pass edge
    pad = mkPad('Xbox Wireless Controller', { 0: true });
    mgr.poll();
    assert.equal(mgr.padStates[0].pass, true);
    mgr.poll();
    assert.equal(mgr.padStates[0].pass, false, 'pass is edge triggered');

    // B = shoot hold then release
    pad = mkPad('Xbox Wireless Controller', { 1: true });
    mgr.poll();
    assert.equal(mgr.padStates[0].shoot, true);
    assert.equal(mgr.padStates[0].shootHeld, true);
    mgr.poll();
    assert.equal(mgr.padStates[0].shoot, false);
    assert.equal(mgr.padStates[0].shootHeld, true);
    pad = mkPad('Xbox Wireless Controller', {});
    mgr.poll();
    assert.equal(mgr.padStates[0].shootReleased, true);

    // X = tackle, Y = through, LB/RB = switch, RT = sprint, Start = pause
    pad = mkPad('Xbox Wireless Controller', { 2: true, 3: true, 4: true, 7: true, 9: true });
    mgr.poll();
    const s = mgr.padStates[0];
    assert.equal(s.tackle, true);
    assert.equal(s.through, true);
    assert.equal(s.switch, true);
    assert.equal(s.switchPrev, true);
    assert.equal(s.sprint, true);
    assert.equal(s.pause, true);

    // PlayStation pad reports ps glyphs
    pad = mkPad('DualSense Wireless Controller', { 0: true });
    mgr.poll();
    assert.equal(mgr.padStates[0].padKind, 'ps');
    assert.equal(mgr.padGlyphKind(0), 'ps');
    assert.equal(GLYPHS[mgr.padGlyphKind(0)].pass, '✕');
    assert.equal(GLYPHS[mgr.padGlyphKind(0)].shoot, '○');
  } finally {
    Object.defineProperty(globalThis, 'navigator', { value: origNav, configurable: true });
  }
});

test('input: clearEdges keeps held state but drops one-shot presses', () => {
  const s = { ...emptyState('keyboard'), moveX: 1, pass: true, shoot: true, shootHeld: true, shootReleased: true, tackle: true, through: true, switch: true, sprint: true };
  const c = clearEdges(s);
  assert.equal(c.moveX, 1);
  assert.equal(c.shootHeld, true);
  assert.equal(c.sprint, true);
  assert.equal(c.pass, false);
  assert.equal(c.shoot, false);
  assert.equal(c.shootReleased, false);
  assert.equal(c.tackle, false);
  assert.equal(c.through, false);
  assert.equal(c.switch, false);
});

// ---------- cup run ----------
test('cup: new cup has 8 clubs, you first, 7 different rivals', () => {
  const rng = makeRng(7);
  const cup = newCup(3, rng);
  assert.equal(cup.club, 3);
  assert.equal(cup.winners.length, 8);
  assert.equal(cup.winners[0], 3);
  assert.equal(new Set(cup.winners).size, 8);
  assert.equal(cup.round, 0);
  assert.equal(cup.alive, true);
  assert.equal(cup.champion, false);
  assert.equal(roundName(cup), 'QUARTER FINAL');
  assert.notEqual(playerOpponent(cup), 3);
});

test('cup: win moves to the next round, lose knocks you out', () => {
  const rng = makeRng(11);
  const cup = newCup(0, rng);
  const opp = playerOpponent(cup);
  const win = finishRound(cup, 2, 1, rng);
  assert.equal(win.outcome, 'win');
  assert.equal(win.cup.round, 1);
  assert.equal(win.cup.alive, true);
  assert.equal(win.cup.winners.length, 4);
  assert.equal(win.cup.winners[0], 0);
  assert.equal(win.cup.history.length, 1);
  assert.equal(win.cup.history[0].opp, opp);
  assert.equal(win.cup.history[0].won, true);
  assert.equal(roundName(win.cup), 'SEMI FINAL');
  const lose = finishRound(win.cup, 0, 3, rng);
  assert.equal(lose.outcome, 'lose');
  assert.equal(lose.cup.alive, false);
  assert.equal(lose.cup.champion, false);
  assert.equal(lose.cup.history.length, 2);
});

test('cup: three wins win the cup', () => {
  const rng = makeRng(21);
  let cup = newCup(5, rng);
  let res = finishRound(cup, 1, 0, rng);
  assert.equal(res.outcome, 'win');
  res = finishRound(res.cup, 3, 2, rng);
  assert.equal(res.outcome, 'win');
  assert.equal(res.cup.round, 2);
  assert.equal(roundName(res.cup), 'FINAL');
  res = finishRound(res.cup, 2, 0, rng);
  assert.equal(res.outcome, 'champion');
  assert.equal(res.cup.champion, true);
  assert.equal(res.cup.alive, true);
  assert.equal(res.cup.history.length, 3);
  assert.ok(res.cup.history.every((h) => h.won));
});

test('cup: a draw goes to penalties and still gives one winner', () => {
  const rng = makeRng(33);
  const cup = newCup(2, rng);
  const res = finishRound(cup, 1, 1, rng);
  assert.equal(res.pens, true);
  assert.ok(res.outcome === 'pens-win' || res.outcome === 'pens-lose');
  assert.equal(res.cup.history[0].pens, true);
  assert.equal(res.cup.alive, res.outcome === 'pens-win');
});

test('cup: path shows done, next and empty rounds', () => {
  const rng = makeRng(5);
  const cup = newCup(1, rng);
  let rows = cupPath(cup);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].next, true);
  assert.equal(rows[1].next, false);
  const win = finishRound(cup, 2, 0, rng);
  rows = cupPath(win.cup);
  assert.equal(rows[0].done, true);
  assert.equal(rows[0].won, true);
  assert.equal(rows[0].gf, 2);
  assert.equal(rows[1].next, true);
});

test('cup: AI matches always return one of the two clubs', () => {
  const rng = makeRng(9);
  for (let i = 0; i < 40; i++) {
    const w = aiWinner(0, 7, rng);
    assert.ok(w === 0 || w === 7);
    const [a, b] = aiScore(0, 7, rng);
    assert.ok(a >= 0 && b >= 0 && a < 12 && b < 12);
    assert.equal(typeof shootout(0, 7, rng), 'boolean');
  }
});

// ---------- career stats ----------
function fakeStorage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}

test('career: record a match updates record, goals, best win and top scorer', () => {
  const P0 = CLUBS[0].players;
  const P1 = CLUBS[1].players;
  let c = emptyCareer();
  c = recordMatch(c, { mode: 'solo', clubIdx: 0, oppIdx: 1, gf: 3, ga: 1, scorers: [{ name: P0[4], goals: 2 }, { name: P0[3], goals: 1 }] });
  assert.equal(c.matches, 1);
  assert.equal(c.wins, 1);
  assert.equal(c.goalsFor, 3);
  assert.equal(c.goalsAgainst, 1);
  assert.equal(c.bestWin, 2);
  assert.equal(c.bestWinText, `${CLUBS[0].short} 3-1 ${CLUBS[1].short}`);
  assert.equal(c.topScorer.name, P0[4]);
  assert.equal(c.topScorer.goals, 2);
  assert.equal(c.clubs[CLUBS[0].id].played, 1);
  assert.equal(c.clubs[CLUBS[0].id].wins, 1);
  assert.equal(c.recent.length, 1);
  c = recordMatch(c, { mode: 'solo', clubIdx: 0, oppIdx: 2, gf: 0, ga: 0, scorers: [] });
  assert.equal(c.draws, 1);
  assert.equal(c.cleanSheets, 1);
  assert.equal(c.bestWin, 2);
  c = recordMatch(c, { mode: 'solo', clubIdx: 0, oppIdx: 3, gf: 1, ga: 4, scorers: [{ name: P0[4], goals: 1 }] });
  assert.equal(c.losses, 1);
  assert.equal(c.topScorer.goals, 3);
  assert.equal(c.recent.length, 3);
  assert.equal(c.recent[0].opp, 3);
});

test('career: cups, cup runs, save and load', () => {
  const st = fakeStorage();
  let c = loadCareer(st);
  assert.equal(c.matches, 0);
  c = recordCupStart(c);
  assert.equal(c.cupRuns, 1);
  const scorer = CLUBS[4].players[4];
  c = recordMatch(c, { mode: 'cup', clubIdx: 4, oppIdx: 5, gf: 2, ga: 1, scorers: [{ name: scorer, goals: 2 }], cup: 'champion' });
  assert.equal(c.cups, 1);
  saveCareer(c, st);
  const back = loadCareer(st);
  assert.equal(back.matches, 1);
  assert.equal(back.cups, 1);
  assert.equal(back.cupRuns, 1);
  assert.equal(back.topScorer.name, scorer);
  assert.equal(back.recent[0].cup, 'champion');
  assert.ok(st.getItem(CAREER_KEY));
  st.setItem(CAREER_KEY, 'not json');
  assert.equal(loadCareer(st).matches, 0);
});

test('career: scorers from the goal log', () => {
  const log = [
    { team: 0, name: 'Zed Vanta' }, { team: 1, name: 'Milo Crane' }, { team: 0, name: 'Zed Vanta' }, { team: 0, name: 'Juno Pike' },
  ];
  const s = scorersFromLog(log, 0);
  assert.deepEqual(s.sort((a, b) => b.goals - a.goals), [{ name: 'Zed Vanta', goals: 2 }, { name: 'Juno Pike', goals: 1 }]);
  assert.deepEqual(scorersFromLog(log, 1), [{ name: 'Milo Crane', goals: 1 }]);
});

test('match: goal log keeps scorer and minute', () => {
  const m = new Match({ home: 0, away: 1, seconds: 240, humanTeams: [false, false], rng: makeRng(3) });
  m.phase = 'play';
  m.time = 70;
  m.ball.z = PITCH.halfL + 0.5;
  m.ball.x = 0.5;
  m.lastTouch = m.teams[0].players[4];
  m.onGoal(1);
  assert.equal(m.goalLog.length, 1);
  assert.equal(m.goalLog[0].team, 0);
  assert.equal(m.goalLog[0].name, m.teams[0].players[4].name);
  assert.equal(m.goalLog[0].minute, 2);
});

test('match: sprint drains stamina and resting fills it back', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(51) });
  run(m, 2.5);
  const p = m.teams[0].players[4];
  m.teams[0].active = 4;
  m.carrier = p;
  p.x = 0; p.z = 0; p.vx = 0; p.vz = 0; p.stamina = 1;
  m.ball.x = 0; m.ball.z = 0.5; m.ball.vx = 0; m.ball.vz = 0;
  for (const o of m.teams[1].players) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; o.tackleCd = 5; }
  const sprint = { ...emptyState('keyboard'), moveX: 1, sprint: true };
  run(m, 2.0, [sprint, null]);
  assert.ok(p.stamina < 0.8, `stamina should drop (${p.stamina})`);
  assert.ok(p.sprinting, 'player is sprinting');
  const low = p.stamina;
  run(m, 2.0, [null, null]);
  assert.ok(p.stamina > low + 0.1, 'stamina recovers when resting');
  p.stamina = 0.02; p.sprinting = false;
  run(m, 0.2, [sprint, null]);
  assert.equal(p.sprinting, false, 'cannot sprint with empty stamina');
});

test('match: cross lifts the ball into the box and sends the striker to meet it', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(52) });
  run(m, 2.5);
  const p = m.teams[0].players[3];
  p.x = 12; p.z = 6; p.yaw = 0.4;
  m.carrier = p; m.teams[0].active = 3;
  m.ball.x = 12; m.ball.z = 6.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  const cross = { ...emptyState('keyboard'), tackle: true, moveX: 0.4 };
  m.step(DT, [cross, null]);
  assert.equal(m.carrier, null, 'ball leaves the foot');
  assert.ok(m.ball.vy > 2, 'cross is in the air');
  assert.ok(m.crossTarget, 'cross target set');
  assert.ok(m.crossTarget.z > 20, 'target is near the box');
  assert.equal(m.teams[0].stats.crosses, 1);
  assert.equal(m.teams[0].active, 4, 'striker is selected');
  assert.ok(m.events.some((e) => e.type === 'cross'));
});

test('match: a player heads a high ball toward goal', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [false, false], rng: makeRng(53) });
  run(m, 2.5);
  const p = m.teams[0].players[4];
  p.x = 0; p.z = 26; p.kickCd = 0; p.state = 'idle'; p.stateTime = 0;
  m.carrier = null;
  m.ball.x = 0.2; m.ball.z = 26.2; m.ball.y = 1.3; m.ball.vx = 0; m.ball.vy = 0.5; m.ball.vz = 8;
  m.teams[1].players[0].x = 3; m.teams[1].players[0].z = -33;
  m.updatePossession(DT);
  assert.ok(m.events.some((e) => e.type === 'header'), 'header event');
  assert.ok(m.ball.vz > 8, 'ball flies toward goal');
  assert.equal(m.lastTouch, p);
});

test('match: a late slide is a foul and gives a free kick', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(54) });
  run(m, 2.5);
  m.kickoffGrace = 0;
  const defender = m.teams[0].players[1];
  const carrier = m.teams[1].players[4];
  m.teams[0].active = 1;
  defender.x = 0; defender.z = 0; defender.vx = 0; defender.vz = 0; defender.state = 'idle'; defender.tackleCd = 0;
  carrier.x = 0; carrier.z = 0.7; carrier.vx = 0; carrier.vz = 0; carrier.state = 'idle'; carrier.decisionT = 5;
  m.carrier = carrier; m.lastTouch = carrier;
  m.ball.x = 0; m.ball.z = 2.4; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  for (const t of m.teams) for (const p of t.players) { if (p !== defender && p !== carrier) { p.x = 18; p.z = -28; p.vx = 0; p.vz = 0; } }
  const slide = { ...emptyState('keyboard'), tackle: true, moveX: 0, moveY: 1 };
  m.step(DT, [slide, null]);
  assert.ok(m.freekick, 'free kick is given');
  assert.equal(m.freekick.team, 1, 'foul against team 0, free kick for team 1');
  assert.equal(m.teams[0].stats.fouls, 1);
  assert.equal(m.carrier, null);
  assert.ok(m.events.some((e) => e.type === 'foul'));
  run(m, 1.3, [null, null]);
  assert.equal(m.freekick, null, 'free kick is taken');
  assert.ok(m.carrier && m.carrier.team === 1, 'fouled team gets the ball');
  assert.ok(m.kickoffGrace > 0, 'short grace for the taker');
});

test('match: keeper claims a high cross in the box', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [false, false], rng: makeRng(55) });
  run(m, 2.5);
  const gk = m.teams[1].players[0];
  gk.x = 0; gk.z = -32.5; gk.state = 'idle';
  m.teams[0].players[0].x = 15; m.teams[0].players[0].z = 20;
  m.carrier = null;
  m.ball.x = 0.3; m.ball.z = -32.2; m.ball.y = 1.6; m.ball.vx = 0; m.ball.vy = -1; m.ball.vz = -6;
  m.updatePossession(DT);
  assert.equal(m.carrier, gk, 'keeper has the ball');
  assert.ok(gk.gkHold <= 0.6, 'keeper holds it briefly then throws it out');
  assert.ok(m.events.some((e) => e.type === 'save'));
});

test('match: through ball goes into space ahead of the runner', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(58) });
  run(m, 2.5);
  const passer = m.teams[0].players[3];
  passer.x = 0; passer.z = 0; passer.yaw = 0;
  const fwd = m.teams[0].players[4];
  fwd.x = 0; fwd.z = 12; fwd.vx = 0; fwd.vz = 0;
  m.teams[0].players[1].x = -10; m.teams[0].players[1].z = 0;
  m.teams[0].players[2].x = 10; m.teams[0].players[2].z = 0;
  for (const o of m.teams[1].players) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; }
  m.carrier = passer; m.teams[0].active = 3;
  m.ball.x = 0; m.ball.z = 0.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  const through = { ...emptyState('keyboard'), through: true, moveX: 1 };
  m.step(DT, [through, null]);
  assert.equal(m.carrier, null);
  assert.ok(m.ball.vz > 10, 'ball moves forward');
  assert.equal(m.passTarget, fwd, 'targets the striker');
  assert.ok(m.ball.vy > 1, 'through ball is lifted a little');
});

test('match: stepover beats a close defender and stuns him', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(59) });
  run(m, 2.5);
  const p = m.teams[0].players[4];
  p.x = 0; p.z = 0; p.vx = 0; p.vz = 0; p.state = 'idle'; p.skillCd = 0;
  const o = m.teams[1].players[2];
  o.x = 0.6; o.z = 1.4; o.vx = 0; o.vz = 0; o.state = 'idle';
  for (const q of m.teams[1].players) { if (q !== o) { q.x = 18; q.z = -28; q.vx = 0; q.vz = 0; } }
  m.carrier = p; m.teams[0].active = 4;
  m.ball.x = 0; m.ball.z = 0.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  const skill = { ...emptyState('keyboard'), skill: true, moveX: 1, moveY: 0 };
  m.step(DT, [skill, null]);
  assert.equal(p.state, 'skill', 'stepover state');
  assert.ok(p.skillCd > 0.5, 'skill cooldown starts');
  assert.equal(o.state, 'stunned', 'nearby defender is beaten');
  assert.equal(m.teams[0].stats.skills, 1);
  assert.ok(m.events.some((e) => e.type === 'skill'));
  assert.ok(p.vx > 5, 'burst to the side');
  assert.equal(m.carrier, p, 'still has the ball');
  run(m, 0.5, [null, null]);
  assert.equal(p.state, 'idle', 'stepover ends quickly');
});

test('match: filtered pass goes through an open gap and is faster', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(60) });
  run(m, 2.5);
  const passer = m.teams[0].players[3];
  passer.x = 0; passer.z = 0; passer.yaw = 0;
  const fwd = m.teams[0].players[4];
  fwd.x = 0; fwd.z = 12; fwd.vx = 0; fwd.vz = 0;
  m.teams[0].players[1].x = -10; m.teams[0].players[1].z = 0;
  m.teams[0].players[2].x = 10; m.teams[0].players[2].z = 0;
  for (const o of m.teams[1].players) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; }
  m.carrier = passer; m.teams[0].active = 3;
  m.ball.x = 0; m.ball.z = 0.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  const through = { ...emptyState('keyboard'), through: true, moveX: 1 };
  m.step(DT, [through, null]);
  assert.equal(m.teams[0].stats.through, 1);
  assert.ok(Math.hypot(m.ball.vx, m.ball.vz) > 22, 'filtered pass is fast');
  assert.ok(m.events.some((e) => e.type === 'commentary' && /Filtered|Split|Threaded|What a ball/.test(e.text)), 'filtered commentary');
});

test('match: volley hits an airborne ball first time', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(61) });
  run(m, 2.5);
  const p = m.teams[0].players[4];
  p.x = 0; p.z = 24; p.vx = 0; p.vz = 0; p.state = 'idle'; p.kickCd = 0;
  m.teams[0].active = 4;
  m.carrier = null;
  m.ball.x = 0.3; m.ball.z = 24.6; m.ball.y = 1.2; m.ball.vx = 0; m.ball.vy = 1.5; m.ball.vz = 2;
  m.teams[1].players[0].x = 2; m.teams[1].players[0].z = -32.5;
  for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 18; o.z = -28; o.vx = 0; o.vz = 0; } }
  const shoot = { ...emptyState('keyboard'), shoot: true, shootHeld: true, moveX: 0, moveY: 0 };
  m.step(DT, [shoot, null]);
  assert.equal(p.state, 'volley', 'volley pose');
  assert.equal(m.teams[0].stats.volleys, 1);
  assert.ok(m.events.some((e) => e.type === 'volley'));
  assert.ok(m.ball.vz > 18, 'ball flies at goal');
  assert.equal(m.lastTouch, p);
});

test('match: snapshot keeps stamina and free kick state', () => {
  const a = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(56) });
  run(a, 2.5);
  a.teams[0].players[4].stamina = 0.42;
  a.freekick = { team: 1, x: 3, z: -5, t: 0.7, taker: a.teams[1].players[3] };
  const snap = a.getSnapshot();
  const b = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, true], rng: makeRng(57) });
  b.applySnapshot(snap);
  assert.ok(Math.abs(b.teams[0].players[4].stamina - 0.42) < 0.02);
  assert.ok(b.freekick, 'free kick restored');
  assert.equal(b.freekick.team, 1);
  assert.equal(b.freekick.taker.id, a.teams[1].players[3].id);
  assert.ok(Math.abs(b.freekick.t - 0.7) < 0.02);
});


test('practice: penalty shootout decides early, after five, and in sudden death', () => {
  const pen = newShootout();
  assert.equal(penaltyDecided(pen), -1);
  pen.kicks[0] = ['goal', 'goal', 'goal']; pen.kicks[1] = ['miss', 'miss', 'miss'];
  pen.score = [3, 0];
  assert.equal(penaltyDecided(pen), 0, 'player clinches after three');
  const pen2 = newShootout();
  pen2.kicks[0] = ['goal', 'goal', 'goal', 'goal', 'miss']; pen2.kicks[1] = ['goal', 'goal', 'goal', 'goal', 'goal'];
  pen2.score = [4, 5];
  assert.equal(penaltyDecided(pen2), 1, 'rival wins after five');
  const pen3 = newShootout();
  pen3.kicks[0] = ['goal', 'goal', 'goal', 'goal', 'goal', 'goal'];
  pen3.kicks[1] = ['goal', 'goal', 'goal', 'goal', 'goal', 'miss'];
  pen3.score = [6, 5];
  assert.equal(penaltyDecided(pen3), 0, 'sudden death');
  const pen4 = newShootout();
  pen4.kicks[0] = ['goal', 'goal', 'goal', 'goal', 'goal', 'goal'];
  pen4.kicks[1] = ['goal', 'goal', 'goal', 'goal', 'goal'];
  pen4.score = [6, 5];
  assert.equal(penaltyDecided(pen4), -1, 'rival still has a kick');
  assert.equal(penaltyKickNumber(pen4), 5);
});

test('practice: penalty shootout runs to a winner with player kicks and rival kicks', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, mode: 'penalty', humanTeams: [true, false], rng: makeRng(71) });
  assert.ok(m.pen, 'shootout state');
  assert.equal(m.pen.turn, 0);
  assert.equal(m.pen.phase, 'ready');
  let t = 0;
  let sawRival = false;
  while (t < 120 && !(m.pen.done && m.pen.sentDone)) {
    let inp = null;
    if (m.pen.phase === 'ready' && m.pen.turn === 0) {
      if (!m.pen.charging) inp = { ...emptyState('keyboard'), shoot: true, shootHeld: true, moveX: 0.7 };
      else if (m.pen.charge < 0.7) inp = { ...emptyState('keyboard'), shootHeld: true, moveX: 0.7 };
      else inp = { ...emptyState('keyboard'), shootReleased: true, moveX: 0.7 };
    }
    if (m.pen.turn === 1) sawRival = true;
    m.step(DT, [inp, null]);
    t += DT;
  }
  assert.ok(sawRival, 'rival takes kicks too');
  assert.equal(m.pen.done, true, 'shootout ends');
  assert.ok(m.pen.winner === 0 || m.pen.winner === 1, 'has a winner');
  assert.ok(Math.min(m.pen.kicks[0].length, m.pen.kicks[1].length) >= 3, 'at least three kicks each');
  assert.ok(m.pen.kicks[0].length >= m.pen.kicks[1].length, 'player kicks first');
  assert.equal(m.teams[0].score, m.pen.score[0]);
  assert.equal(m.teams[1].score, m.pen.score[1]);
  assert.ok(m.events.some((e) => e.type === 'pen-done') || m.pen.sentDone, 'done event');
});

test('practice: free kick practice sets a wall, shoots and resets to a new spot', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, mode: 'freekick', humanTeams: [true, false], rng: makeRng(72) });
  assert.ok(m.fk, 'free kick state');
  const spot = m.fk.spot;
  assert.ok(spot.z > 9 && spot.z < 17, 'spot is 18 to 24 m from goal');
  const wall = [m.teams[1].players[1], m.teams[1].players[2], m.teams[1].players[3]];
  for (const w of wall) {
    const d = Math.hypot(w.x - m.ball.x, w.z - m.ball.z);
    assert.ok(d > 8.5 && d < 9.8, `wall is about 9 m away (${d.toFixed(2)})`);
  }
  assert.equal(m.teams[0].active, 4, 'striker takes it');
  let t = 0;
  let shot = false;
  while (t < 8 && m.fk.shots === 0) {
    let inp = null;
    if (m.fk.phase === 'ready') {
      if (!shot) { inp = { ...emptyState('keyboard'), shoot: true, shootHeld: true, moveX: 0.5, moveY: 0.4 }; shot = true; }
      else if (m.teams[0].players[4].charge < 0.7) inp = { ...emptyState('keyboard'), shootHeld: true, moveX: 0.5, moveY: 0.4 };
      else inp = { ...emptyState('keyboard'), shootReleased: true, moveX: 0.5, moveY: 0.4 };
    }
    m.step(DT, [inp, null]);
    t += DT;
  }
  assert.equal(m.fk.shots, 1, 'one shot counted');
  assert.ok(['goal', 'save', 'miss'].includes(m.fk.result), 'has a result');
  run(m, 2.0, [null, null]);
  assert.equal(m.fk.phase, 'ready', 'next free kick is ready');
  assert.ok(m.fk.spot, 'new spot');
});

test('practice: free kick helpers pick a spot and count goals', () => {
  const spot = pickFreeKickSpot(makeRng(73));
  assert.ok(Math.abs(spot.x) <= 12);
  assert.ok(spot.z >= PITCH.halfL - 24 && spot.z <= PITCH.halfL - 18);
  const fk = newFreeKickPractice(makeRng(74));
  const after = freeKickResult(fk, 'goal');
  assert.equal(after.shots, 1);
  assert.equal(after.goals, 1);
  assert.equal(after.phase, 'result');
  assert.equal(freeKickResult(after, 'save').goals, 1);
});

test('season: every club in the league plays once per round', () => {
  const idx = CLUBS.findIndex((c) => c.id === 'celtic');
  const s = newSeason(idx, 'sco', makeRng(61));
  const n = CLUBS.filter((c) => c.league === 'sco').length;
  assert.equal(n, 12);
  assert.equal(s.teams.length, n);
  assert.equal(s.fixtures.length, n - 1);
  assert.ok(s.teams.includes(idx));
  for (const round of s.fixtures) {
    assert.equal(round.length, n / 2);
    const seen = new Set();
    for (const [a, b] of round) { seen.add(a); seen.add(b); }
    assert.equal(seen.size, n, 'every club plays once per round');
  }
  const pairs = new Set();
  for (const round of s.fixtures) for (const [a, b] of round) pairs.add([Math.min(a, b), Math.max(a, b)].join('-'));
  assert.equal(pairs.size, (n * (n - 1)) / 2, 'every pair meets once');
  assert.equal(s.table.length, n);
  assert.ok(playerFixture(s));
});

test('season: finishSeasonRound updates the table and simulates the other matches', () => {
  const idx = CLUBS.findIndex((c) => c.id === 'celtic');
  const s = newSeason(idx, 'sco', makeRng(62));
  const fx = playerFixture(s);
  const res = finishSeasonRound(s, 3, 1, makeRng(63));
  const row = res.season.table.find((r) => r.club === idx);
  assert.equal(row.played, 1);
  assert.equal(row.w, 1);
  assert.equal(row.pts, 3);
  assert.equal(row.gf, 3);
  assert.equal(row.ga, 1);
  const played = res.season.table.reduce((n, r) => n + r.played, 0);
  assert.equal(played, 12, 'all six matches counted');
  assert.equal(res.season.round, 1);
  assert.equal(res.season.results.length, 1);
  assert.equal(res.season.results[0].opp, fx.opp);
  assert.equal(sortTable(res.season.table).length, 12);
});

test('season: win the league, lift the trophy and qualify for the Champions Cup', () => {
  const idx = CLUBS.findIndex((c) => c.id === 'celtic');
  let s = newSeason(idx, 'sco', makeRng(64));
  assert.equal(s.division, 'sco');
  let res;
  const rounds = s.fixtures.length;
  for (let i = 0; i < rounds; i++) { res = finishSeasonRound(s, 4, 0, makeRng(65 + i)); s = res.season; }
  assert.equal(s.done, true);
  assert.equal(res.outcome, 'champion');
  assert.equal(s.position, 0);
  assert.equal(s.nextDivision, 'sco');
  assert.equal(s.titles, 1);
  assert.equal(s.championsQualified, true);
  const next = startNextSeason(s, makeRng(70));
  assert.equal(next.division, 'sco');
  assert.equal(next.seasonNo, 2);
  assert.equal(next.teams.length, rounds + 1);
  assert.ok(next.teams.includes(idx));
  assert.equal(next.titles, 1);
  assert.equal(next.history.length, 1);
  assert.ok(next.champions, 'Champions Cup starts next season');
});

test('season: bottom three loses board trust and stays in the league', () => {
  const idx = CLUBS.findIndex((c) => c.id === 'celtic');
  let s = newSeason(idx, 'sco', makeRng(71));
  let res;
  const rounds = s.fixtures.length;
  for (let i = 0; i < rounds; i++) { res = finishSeasonRound(s, 0, 5, makeRng(72 + i)); s = res.season; }
  assert.equal(s.done, true);
  assert.equal(res.outcome, 'bottom');
  assert.ok(s.position >= s.table.length - 3);
  assert.equal(s.nextDivision, 'sco');
  assert.equal(s.championsQualified, false);
  assert.ok(s.reputation < 40, 'board trust drops');
  const next = startNextSeason(s, makeRng(80));
  assert.equal(next.division, 'sco');
  assert.equal(next.teams.length, rounds + 1);
  assert.ok(next.teams.includes(idx));
});

test('season: seasonTeams returns every club in the league', () => {
  const idx = CLUBS.findIndex((c) => c.id === 'porto');
  const teams = seasonTeams(idx, 'por');
  assert.equal(teams.length, 18);
  assert.ok(teams.includes(idx));
  assert.equal(teams.filter((i) => CLUBS[i].league === 'por').length, 18);
});

test('season: save and load keeps the season', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  let s = newSeason(2, 'eng', makeRng(81));
  s = finishSeasonRound(s, 2, 1, makeRng(82)).season;
  saveSeason(s, storage);
  const loaded = loadSeason(storage);
  assert.equal(loaded.club, 2);
  assert.equal(loaded.round, 1);
  assert.equal(loaded.table.length, 20);
  saveSeason(null, storage);
  assert.equal(loadSeason(storage), null);
});

test('squad: new squad has five roles and ratings near the club level', () => {
  const sq = newSquad(0, makeRng(91));
  assert.equal(sq.length, 5);
  assert.deepEqual(sq.map((p) => p.role), ['GK', 'DEF', 'DEF', 'MID', 'FWD']);
  for (const p of sq) {
    assert.ok(p.rating >= 45 && p.rating <= 95);
    assert.ok(p.age >= 19 && p.age <= 32);
    assert.equal(p.apps, 0);
  }
  assert.ok(squadRating(sq) > 70);
});

test('squad: players grow after a match and scorers grow more', () => {
  const sq = newSquad(0, makeRng(92)).map((p, i) => ({ ...p, age: i === 4 ? 20 : 29, rating: 80 }));
  const res = growSquad(sq, { scorers: [{ name: sq[4].name, goals: 2 }], margin: 2 }, makeRng(93));
  assert.equal(res.squad[4].apps, 1);
  assert.equal(res.squad[4].goals, 2);
  assert.ok(res.squad[4].rating > 81, 'young scorer grows a lot');
  assert.ok(res.squad[0].rating >= 79.9 && res.squad[0].rating <= 81, 'older player grows little');
  assert.ok(res.gains.length >= 1);
});

test('squad: transfer market, signing and selling', () => {
  const sq = newSquad(0, makeRng(94));
  const market = makeMarket(sq, makeRng(95), 4);
  assert.equal(market.length, 4);
  for (const o of market) {
    assert.ok(o.price >= 8);
    assert.ok(['GK', 'DEF', 'MID', 'FWD'].includes(o.role));
    assert.ok(!sq.some((p) => p.name === o.name), 'no player from your squad');
  }
  const offer = { id: 0, name: 'Test Star', role: 'FWD', rating: 95, age: 22, price: 60 };
  const res = signPlayer(sq, offer, 100);
  assert.ok(res, 'signed');
  assert.equal(res.budget, 40);
  assert.equal(res.squad[4].name, 'Test Star');
  assert.equal(res.sold.role, 'FWD');
  assert.equal(signPlayer(sq, offer, 10), null, 'not enough money');
  const sold = sellPlayer(sq, 4, makeRng(96));
  assert.ok(sold.fee >= 5);
  assert.equal(sold.squad[4].role, 'FWD');
  assert.ok(sold.squad[4].age === 18);
  assert.ok(sold.squad[4].rating < sq[4].rating);
  assert.ok(playerValue({ rating: 85, age: 21 }) > playerValue({ rating: 85, age: 33 }));
  assert.ok(prizeMoney(0, 'champion') > prizeMoney(5, 'safe'));
});

test('season: squad grows each round and the transfer window opens at the end', () => {
  const idx = CLUBS.findIndex((c) => c.id === 'celtic');
  let s = newSeason(idx, 'sco', makeRng(97));
  assert.equal(s.squad.length, 5);
  assert.equal(s.budget, BASE_BUDGET);
  let res = finishSeasonRound(s, 3, 0, makeRng(98), { scorers: [{ name: s.squad[4].name, goals: 2 }] });
  s = res.season;
  assert.equal(s.squad[4].apps, 1);
  assert.equal(s.squad[4].goals, 2);
  assert.ok(res.growth.length >= 1, 'growth report');
  assert.equal(s.window, false);
  for (let i = 0; i < s.fixtures.length - 1; i++) { res = finishSeasonRound(s, 4, 0, makeRng(99 + i)); s = res.season; }
  assert.equal(s.done, true);
  assert.equal(s.window, true);
  assert.ok(s.budget > BASE_BUDGET, 'prize money added');
  assert.equal(s.market.length, 4);
  const before = s.budget;
  const offer = s.market.find((o) => o.price <= s.budget);
  const signed = seasonSign(s, offer.id);
  assert.ok(signed, 'signed a player');
  assert.equal(signed.budget, before - offer.price);
  assert.equal(signed.transfers.length, 1);
  assert.ok(signed.squad.some((p) => p.name === offer.name));
  const sold = seasonSell(signed, 4, makeRng(104));
  assert.ok(sold.budget > signed.budget);
  assert.equal(sold.transfers.length, 2);
  const next = startNextSeason(sold, makeRng(105));
  assert.equal(next.seasonNo, 2);
  assert.equal(next.squad.length, 5);
  assert.equal(next.budget, sold.budget);
  assert.equal(next.market, null);
  assert.equal(next.window, false);
  assert.ok(seasonBoost({ ...s, squad: s.squad.map((p) => ({ ...p, rating: 95 })) }) > 0, 'strong squad gives a boost');
});

test('season: old saved seasons get a squad and budget when loaded', () => {
  const store = { data: {}, getItem(k) { return this.data[k] || null; }, setItem(k, v) { this.data[k] = v; }, removeItem(k) { delete this.data[k]; } };
  const s = newSeason(0, 'eng', makeRng(106));
  delete s.squad; delete s.budget; delete s.transfers;
  store.setItem('fcw_season_v1', JSON.stringify(s));
  const loaded = loadSeason(store);
  assert.equal(loaded.squad.length, 5);
  assert.equal(loaded.budget, BASE_BUDGET);
  assert.deepEqual(loaded.transfers, []);
});

test('career: league title is counted', () => {
  const c = recordMatch(emptyCareer(), { mode: 'season', clubIdx: 0, oppIdx: 1, gf: 2, ga: 0, scorers: [], title: true, at: 1 });
  assert.equal(c.titles, 1);
  assert.equal(c.recent[0].mode, 'season');
  const c2 = recordMatch(c, { mode: 'season', clubIdx: 0, oppIdx: 2, gf: 1, ga: 0, scorers: [], at: 2 });
  assert.equal(c2.titles, 1);
});

test('match: goal celebrations pick a style and the knee slide pose', () => {
  const m = new Match({ home: 0, away: 1, seconds: 240, humanTeams: [false, false], rng: makeRng(83) });
  m.phase = 'play';
  m.time = 10;
  m.ball.z = PITCH.halfL + 0.5;
  m.ball.x = 0.5;
  m.lastTouch = m.teams[0].players[4];
  m.onGoal(1);
  assert.ok(['corner', 'slide', 'group', 'jump', 'fistpump', 'spin'].includes(m.celebration));
  m.celebration = 'slide';
  m.phaseTime = 0;
  for (let i = 0; i < 120; i++) m.step(DT, [null, null]);
  assert.equal(m.goalScorer.state, 'knees', 'striker slides on his knees');
});

test('match: new celebrations fist pump and spin', () => {
  const m = new Match({ home: 0, away: 1, seconds: 240, humanTeams: [false, false], rng: makeRng(7) });
  m.phase = 'play';
  m.ball.z = PITCH.halfL + 0.5; m.ball.x = 0.5;
  m.lastTouch = m.teams[0].players[4];
  m.onGoal(1);
  assert.ok(['corner', 'slide', 'group', 'jump', 'fistpump', 'spin'].includes(m.celebration));
  m.celebration = 'fistpump';
  m.phaseTime = 0;
  for (let i = 0; i < 90; i++) m.step(DT, [null, null]);
  assert.equal(m.goalScorer.state, 'fistpump');
  m.celebration = 'spin';
  m.phaseTime = 0;
  for (let i = 0; i < 90; i++) m.step(DT, [null, null]);
  assert.equal(m.goalScorer.state, 'spin');
});

test('match: volley goals are marked in the goal log', () => {
  const m = new Match({ home: 0, away: 1, seconds: 240, humanTeams: [false, false], rng: makeRng(5) });
  m.phase = 'play';
  const p = m.teams[0].players[4];
  m.ball.x = 0; m.ball.z = 20; m.ball.y = 1.2;
  m.volley(p, m.teams[0], { human: false });
  assert.equal(m.lastShotKind, 'volley');
  assert.equal(p.state, 'volley');
  m.ball.z = PITCH.halfL + 0.5; m.ball.x = 0.5; m.lastTouch = p;
  m.onGoal(1);
  const g = m.goalLog[m.goalLog.length - 1];
  assert.equal(g.kind, 'volley');
  assert.equal(g.name, p.name);
  assert.equal(m.lastShotKind, null);
});

test('match: header pose state and timer', () => {
  const m = new Match({ home: 0, away: 1, seconds: 240, humanTeams: [false, false], rng: makeRng(6) });
  m.phase = 'play';
  const p = m.teams[0].players[4];
  m.ball.x = p.x; m.ball.z = p.z + 0.6; m.ball.y = 1.3;
  m.header(p, m.teams[0]);
  assert.equal(p.state, 'header');
  assert.equal(m.lastShotKind, 'header');
  m.tickTimers(0.2);
  assert.equal(p.state, 'header');
  m.tickTimers(0.3);
  assert.equal(p.state, 'idle');
});

test('achievements: levels and xp', () => {
  assert.equal(xpForLevel(1), 0);
  assert.equal(xpForLevel(2), 100);
  assert.equal(xpForLevel(3), 300);
  assert.equal(levelInfo(0).level, 1);
  assert.equal(levelInfo(99).level, 1);
  assert.equal(levelInfo(100).level, 2);
  assert.equal(levelInfo(300).level, 3);
  assert.equal(levelInfo(100).pct, 0);
  assert.equal(levelInfo(200).pct, 50);
  const r = addXp(emptyProfile(), 120);
  assert.equal(r.profile.xp, 120);
  assert.equal(r.level, 2);
  assert.equal(r.leveledUp, true);
  const r2 = addXp(r.profile, 10);
  assert.equal(r2.leveledUp, false);
  assert.equal(r2.level, 2);
});

test('achievements: match xp', () => {
  assert.equal(matchXp({ gf: 0, ga: 0 }), 18);
  assert.equal(matchXp({ gf: 2, ga: 0 }), 34);
  assert.equal(matchXp({ gf: 1, ga: 2 }), 16);
  assert.equal(matchXp({ gf: 2, ga: 0, online: true }), 49);
  assert.equal(matchXp({ gf: 2, ga: 0, cup: 'champion' }), 94);
  assert.equal(matchXp({ gf: 2, ga: 0, title: true }), 94);
});

test('achievements: trophies track progress and award xp and balls once', () => {
  const prof = emptyProfile();
  const c0 = emptyCareer();
  const list0 = trophyList(c0, prof);
  assert.equal(list0.length, TROPHIES.length);
  assert.equal(list0.find((t) => t.id === 'first_win').done, false);
  assert.equal(BALLS.length, 4);
  const c1 = recordMatch(c0, { mode: 'solo', clubIdx: 0, oppIdx: 1, gf: 2, ga: 0, scorers: [{ name: 'Zed Vanta', goals: 2 }], at: 1 });
  const list1 = trophyList(c1, prof);
  assert.equal(list1.find((t) => t.id === 'first_match').done, true);
  assert.equal(list1.find((t) => t.id === 'first_win').done, true);
  assert.equal(list1.find((t) => t.id === 'goals_10').value, 2);
  const res = checkTrophies(c1, prof);
  assert.deepEqual(res.unlocked.map((t) => t.id).sort(), ['first_match', 'first_win']);
  assert.equal(res.profile.xp, 50);
  assert.ok(res.profile.balls.includes('gold'));
  assert.ok(!res.profile.balls.includes('neon'));
  const again = checkTrophies(c1, res.profile);
  assert.equal(again.unlocked.length, 0);
  assert.equal(again.profile.xp, 50);
  assert.equal(setBall(res.profile, 'gold').ball, 'gold');
  assert.equal(setBall(res.profile, 'neon').ball, 'classic');
});

test('achievements: profile save and load', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  const p = { xp: 250, ball: 'gold', balls: ['classic', 'gold'], claimed: ['first_match', 'first_win'] };
  saveProfile(p, storage);
  assert.deepEqual(loadProfile(storage), p);
  storage.setItem(PROFILE_KEY, '{bad json');
  assert.deepEqual(loadProfile(storage), emptyProfile());
  storage.setItem(PROFILE_KEY, JSON.stringify({ xp: -5, ball: 'neon', balls: ['gold'], claimed: 'x' }));
  const fixed = loadProfile(storage);
  assert.equal(fixed.xp, 0);
  assert.equal(fixed.ball, 'classic');
  assert.deepEqual(fixed.balls, ['classic', 'gold']);
  assert.deepEqual(fixed.claimed, []);
});

test('career: match stats, streaks, hat tricks and themes', () => {
  let c = emptyCareer();
  c = recordMatch(c, { mode: 'solo', clubIdx: 0, oppIdx: 1, gf: 3, ga: 0, scorers: [{ name: 'Zed Vanta', goals: 3 }], extra: { skills: 2, through: 1, volleys: 1, volleyGoals: 1, theme: 'night' }, at: 1 });
  assert.equal(c.stats.hatTricks, 1);
  assert.equal(c.stats.skills, 2);
  assert.equal(c.stats.through, 1);
  assert.equal(c.stats.volleys, 1);
  assert.equal(c.stats.volleyGoals, 1);
  assert.equal(c.stats.streak, 1);
  assert.equal(c.stats.bestStreak, 1);
  assert.equal(c.stats.themes.night, true);
  c = recordMatch(c, { mode: 'online', online: true, clubIdx: 0, oppIdx: 2, gf: 2, ga: 1, scorers: [{ name: 'Zed Vanta', goals: 2 }], extra: { theme: 'rain' }, at: 2 });
  assert.equal(c.stats.streak, 2);
  assert.equal(c.stats.bestStreak, 2);
  assert.equal(c.stats.onlineMatches, 1);
  assert.equal(c.stats.onlineWins, 1);
  assert.equal(c.stats.onlineCupWins, 0);
  c = recordMatch(c, { mode: 'cup', online: true, cupOnline: true, clubIdx: 0, oppIdx: 3, gf: 1, ga: 0, scorers: [], extra: { theme: 'day' }, at: 3 });
  assert.equal(c.stats.streak, 3);
  assert.equal(c.stats.onlineCupWins, 1);
  assert.equal(c.stats.onlineWins, 2);
  c = recordMatch(c, { mode: 'solo', clubIdx: 0, oppIdx: 1, gf: 0, ga: 1, scorers: [], at: 4 });
  assert.equal(c.stats.streak, 0);
  assert.equal(c.stats.bestStreak, 3);
});

test('career: old saves get the new stats block', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  storage.setItem(CAREER_KEY, JSON.stringify({ matches: 4, wins: 2, goalsFor: 7, goalsAgainst: 5, recent: [] }));
  const c = loadCareer(storage);
  assert.equal(c.matches, 4);
  assert.equal(c.stats.skills, 0);
  assert.equal(c.stats.bestStreak, 0);
  assert.deepEqual(c.stats.themes, {});
  const c2 = recordTransfer(c);
  assert.equal(c2.stats.transfers, 1);
  assert.equal(c.stats.transfers, 0);
  const c3 = recordPenaltyWin(c2);
  assert.equal(c3.stats.penaltyWins, 1);
  const c4 = recordFreeKick(c3, 'goal');
  assert.equal(c4.stats.freekickGoals, 1);
  assert.equal(c4.stats.freekickShots, 1);
  const c5 = recordFreeKick(c4, 'miss');
  assert.equal(c5.stats.freekickGoals, 1);
  assert.equal(c5.stats.freekickShots, 2);
});

test('career: volley goals from the goal log', () => {
  const log = [{ team: 0, name: 'A', kind: 'volley' }, { team: 0, name: 'B', kind: 'shot' }, { team: 1, name: 'C', kind: 'volley' }, { team: 0, name: 'A', kind: 'volley' }];
  assert.equal(volleyGoalsFromLog(log, 0), 2);
  assert.equal(volleyGoalsFromLog(log, 1), 1);
  assert.equal(volleyGoalsFromLog(null, 0), 0);
});

// ---------- 1.6.0: ultimate team, career mode, replays, spin move ----------
test('config: game name and version 1.23.0', () => {
  assert.equal(VERSION, '1.23.0');
  assert.equal(GAME_NAME, 'WRAITH FC');
});

test('ultimate: cards, packs, squad, chemistry and coins', () => {
  const cards = allCards();
  assert.equal(cards.length, CLUBS.length * 10 + 12, 'ten cards per club plus 12 icons');
  const roles = new Set(cards.map((c) => c.role));
  assert.deepEqual([...roles].sort(), ['DEF', 'FWD', 'GK', 'MID']);
  for (const c of cards) {
    assert.ok(c.rating >= 60 && c.rating <= 96);
    assert.equal(c.tier, c.icon ? 'icon' : c.rating >= 80 ? 'gold' : c.rating >= 70 ? 'silver' : 'bronze');
    assert.ok(c.pace > 30 && c.shoot > 30 && c.pass > 30 && c.def > 30 && c.phy > 30);
  }
  let st = newUltimate();
  assert.equal(st.coins, 500);
  assert.equal(st.squad.length, 5);
  assert.ok(teamRating(st) > 80);
  assert.equal(chemistry(st), 100, 'same club links give full chemistry');
  assert.ok(utBoost(st) > 0.03);
  const rng = makeRng(7);
  const res = openPack(st, 'bronze', rng);
  assert.ok(res);
  assert.equal(res.state.coins, 400);
  assert.equal(res.cards.length, 3);
  assert.equal(res.state.packs, 1);
  for (const c of res.cards) assert.ok(c.rating >= 60 && c.rating <= 73, 'bronze pack range');
  assert.equal(res.fresh.every((f) => f === true), true, 'new cards are fresh');
  st = res.state;
  assert.equal(openPack(st, 'gold', rng), null, 'not enough coins');
  const newCard = res.cards[0];
  const slot = ['GK', 'DEF', 'DEF', 'MID', 'FWD'].indexOf(newCard.role);
  const next = setSquadSlot(st, slot, newCard.id);
  assert.ok(next);
  assert.equal(next.squad[slot], newCard.id);
  assert.equal(setSquadSlot(st, slot === 0 ? 4 : 0, newCard.id), null, 'wrong role is rejected');
  const filled = autoFill(st);
  assert.equal(filled.squad.length, 5);
  assert.ok(teamRating(filled) >= teamRating(st));
  const spare = st.cards.find((id) => !st.squad.includes(id));
  const sold = sellCard(st, spare);
  assert.ok(sold);
  assert.ok(sold.coins > 0);
  assert.equal(sold.state.cards.includes(spare), false);
  assert.equal(sellCard(st, st.squad[0]), null, 'squad cards cannot be sold');
  const win = recordUtMatch(st, 3, 1);
  assert.equal(win.coins, 120);
  assert.equal(win.win, true);
  assert.equal(win.state.wins, 1);
  assert.equal(win.state.matches, 1);
  const draw = recordUtMatch(st, 1, 1);
  assert.equal(draw.win, false);
  assert.equal(draw.coins, 50);
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  saveUltimate(st, storage);
  const loaded = loadUltimate(storage);
  assert.equal(loaded.coins, st.coins);
  assert.deepEqual(loaded.squad, st.squad);
  assert.equal(loadUltimate({ getItem: () => null }).coins, 500);
});

test('career: training, contracts, academy, offers, money and history', () => {
  const rng = makeRng(11);
  let s = newSeason(0, 'eng', rng);
  assert.equal(s.objectives.length, 3);
  assert.equal(s.academy.length, 2);
  assert.equal(s.reputation, 40);
  assert.ok(s.squad.every((p) => p.contract >= 2 && p.wage > 0 && p.form === 60 && p.injury === 0));
  const before = s.squad.map((p) => p.rating);
  const t = seasonTrain(s, 'attack');
  assert.ok(t);
  assert.equal(t.trained, 'attack');
  assert.equal(seasonTrain(t, 'defense'), null, 'only one focus per round');
  assert.ok(t.squad[4].rating > before[4], 'the forward grows with attack training');
  s = t;
  const budget0 = s.budget;
  const r = seasonRenew(s, 0);
  assert.ok(r);
  assert.equal(r.squad[0].contract, 3);
  assert.ok(r.budget < budget0);
  s = r;
  const pr = s.academy[0];
  const p = seasonPromote(s, pr.id);
  assert.ok(p);
  assert.equal(p.academy.length, 1);
  assert.ok(p.squad.some((x) => x.name === pr.name));
  s = p;
  const startBudget = s.budget;
  let guard = 0;
  while (!s.done && guard++ < 30) {
    const res = finishSeasonRound(s, 2, 1, rng, { scorers: [{ name: s.squad[4].name, goals: 2 }] });
    s = res.season;
  }
  assert.equal(s.done, true);
  assert.equal(s.history.length, 1);
  assert.ok(s.awards && s.awards.goldenBoot && s.awards.mvp);
  assert.ok(s.finances.income > 0 && s.finances.wages > 0);
  assert.ok(s.budget > startBudget, 'prizes and rewards grow the budget');
  assert.ok(s.market && s.market.length > 0, 'transfer window opens');
  assert.ok(s.offers.length >= 1, 'clubs send offers');
  const offer = s.offers[0];
  const acc = seasonAcceptOffer(s, offer.id, rng);
  assert.ok(acc);
  assert.ok(acc.budget > s.budget);
  assert.equal(acc.offers.length, s.offers.length - 1);
  if (acc.offers.length) {
    const rej = seasonRejectOffer(acc, acc.offers[0].id);
    assert.ok(rej);
    assert.equal(rej.offers.length, acc.offers.length - 1);
  }
  const next = startNextSeason(s, rng);
  assert.equal(next.seasonNo, 2);
  assert.equal(next.history.length, 1);
  assert.equal(next.reputation, s.reputation);
  assert.equal(next.trained, null);
  assert.equal(next.offers.length, 0);
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  const old = {
    club: 0, division: 'eng', seasonNo: 1, round: 0, teams: [0, 1, 2, 3, 4, 5],
    fixtures: [[[0, 1], [2, 3], [4, 5]]],
    table: [0, 1, 2, 3, 4, 5].map((c) => ({ club: c, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 })),
    results: [], done: false, outcome: '', position: -1, nextDivision: 'eng', history: [],
    squad: newSquad(0, rng).map((p) => ({ name: p.name, role: p.role, rating: p.rating, age: p.age, goals: 0, apps: 0, growth: 0 })),
    budget: 100, market: null, window: false, transfers: [], growth: [],
  };
  storage.setItem(SEASON_KEY, JSON.stringify(old));
  const loaded = loadSeason(storage);
  assert.equal(loaded.objectives.length, 3);
  assert.equal(loaded.academy.length, 2);
  assert.equal(loaded.reputation, 40);
  assert.ok(loaded.squad.every((x) => x.contract >= 2 && x.wage > 0 && x.form === 60));
});

test('match: replay buffer keeps the last frames and the goal saves a replay', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 120, humanTeams: [true, false], rng: makeRng(3) });
  run(m, 2.5);
  assert.equal(m.phase, 'play');
  run(m, 1.0);
  assert.ok(m.replayBuf.length > 30, 'replay buffer fills during play');
  assert.ok(m.replayBuf.length <= 150, 'replay buffer is capped');
  const f = m.replayBuf[m.replayBuf.length - 1];
  assert.equal(f.p.length, 10, 'ten players per frame');
  assert.equal(f.b.length, 3);
  assert.ok(f.p[0].length >= 8, 'frame keeps state time for the pose');
  m.ball.z = PITCH.halfL + 0.6; m.ball.x = 0.5; m.lastTouch = m.teams[0].players[4];
  m.onGoal(1);
  assert.equal(m.phase, 'goal');
  assert.ok(m.replay && m.replay.length > 20, 'goal saves the replay');
  assert.ok(m.replay.length <= 140);
  run(m, 4.0);
  assert.equal(m.phase, 'kickoff', 'goal phase ends and kickoff starts');
  assert.equal(m.replay, null, 'replay clears on kickoff');
});

test('match: sprint plus skill does a spin move (roulette)', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 120, humanTeams: [true, false], rng: makeRng(5) });
  run(m, 2.5);
  const p = m.teams[0].players[4];
  m.carrier = p; m.ball.x = p.x; m.ball.z = p.z + 0.5; m.ball.vx = 0; m.ball.vz = 0;
  m.teams[1].players[1].x = p.x + 0.5; m.teams[1].players[1].z = p.z + 1.2;
  const ok = m.skillMove(m.teams[0], { moveX: 0, moveY: 1, sprint: true });
  assert.equal(ok, true);
  assert.equal(p.state, 'roulette');
  assert.equal(m.teams[1].players[1].state, 'stunned');
  assert.ok(Math.hypot(p.vx, p.vz) > 9, 'spin move is fast');
  run(m, 0.5);
  assert.notEqual(p.state, 'roulette', 'spin move ends');
  p.skillCd = 0; m.carrier = p;
  assert.equal(m.skillMove(m.teams[0], { moveX: 0, moveY: 1 }), true);
  assert.equal(p.state, 'skill');
});

// ---------- 1.7.0: elite league, champions cup, world cup, UT packs/styles/SBCs, coop ----------

test('config: real leagues are the career divisions and every club has its own crest', () => {
  assert.ok(LEAGUES.length >= 16);
  assert.deepEqual(DIVISIONS.map((d) => d.id), LEAGUES.map((l) => l.id));
  for (const l of LEAGUES) {
    const n = CLUBS.filter((c) => c.league === l.id).length;
    assert.ok(n >= 12 && n % 2 === 0, 'even league size');
  }
  assert.equal(new Set(CLUBS.map((c) => c.crest)).size, CLUBS.length, 'every club has its own crest');
  const top = CLUBS.filter((c) => c.league === 'eng');
  assert.ok(top.every((c) => c.rating.att >= 70), 'premier league clubs are strong');
  for (const c of CLUBS.slice(0, 40)) {
    const svg = crestSvg(c.crest);
    assert.ok(svg.includes('<svg') && svg.includes(c.short), 'crest shows the club code');
  }
});

test('ultimate: rare and icon packs, icons link with everyone', () => {
  assert.equal(PACKS.length, 5);
  assert.ok(PACKS.some((p) => p.id === 'rare') && PACKS.some((p) => p.id === 'icon'));
  const icons = allCards().filter((c) => c.icon);
  assert.equal(icons.length, 12);
  assert.ok(icons.every((c) => c.club === -1 && c.tier === 'icon' && c.rating >= 88));
  let st = { ...newUltimate(), coins: 10000 };
  const rare = openPack(st, 'rare', makeRng(7));
  assert.ok(rare, 'rare pack opens');
  assert.equal(rare.cards.length, 4);
  assert.ok(rare.cards.some((c) => c.rating >= 85), 'rare pack has one 85 or more');
  assert.ok(rare.cards.every((c) => !c.icon && c.rating >= 82));
  const icon = openPack(st, 'icon', makeRng(11));
  assert.ok(icon, 'icon pack opens');
  assert.equal(icon.cards.length, 3);
  assert.ok(icon.cards.every((c) => c.icon), 'icon pack gives icons');
  assert.equal(SELL_PRICE.icon, 400);
  // icons link with every neighbour
  const allIcons = { ...newUltimate(), cards: ['icon-3', 'icon-2', 'icon-6', 'icon-1', 'icon-0'], squad: ['icon-3', 'icon-2', 'icon-6', 'icon-1', 'icon-0'] };
  assert.equal(chemistry(allIcons), 50, 'four icon links at two points each');
  const mixed = { ...newUltimate(), cards: ['0-0', '0-1', '0-2', '0-3', 'icon-0'], squad: ['0-0', '0-1', '0-2', '0-3', 'icon-0'] };
  assert.ok(chemistry(mixed) > 0, 'an icon links with a club player');
});

test('ultimate: chemistry styles change the match boost', () => {
  assert.equal(CHEM_STYLES.length, 4);
  const st = { ...newUltimate(), cards: ['0-0', '0-1', '0-2', '0-3', '0-4'], squad: ['0-0', '0-1', '0-2', '0-3', '0-4'] };
  const base = utBoost(st);
  const atk = setChemStyle(st, 'attack');
  assert.equal(atk.chemStyle, 'attack');
  assert.ok(utBoost(atk) > base, 'attack style adds a small boost');
  assert.equal(setChemStyle(st, 'nope'), null);
  assert.equal(utBoost({ ...st, chemStyle: 'balanced' }), base);
});

test('ultimate: SBCs check the squad, take the cards and give coins and a pack', () => {
  assert.equal(SBCS.length, 5);
  const st = { ...newUltimate(), coins: 100 };
  const clubSbc = SBCS.find((s) => s.id === 'club');
  assert.equal(sbcProgress(st, clubSbc).ok, true, 'starter squad is all one club');
  const res = completeSbc(st, 'club', makeRng(3));
  assert.ok(res, 'SBC completes');
  assert.equal(res.coins, 400);
  assert.equal(res.pack, 'gold');
  assert.equal(res.cards.length, 3, 'gold pack cards');
  assert.equal(res.state.coins, 500);
  assert.equal(res.state.sbcs, 1);
  assert.equal(res.state.cards.length, 3, 'five cards used up, three new cards from the pack');
  assert.ok(res.state.squad.filter(Boolean).length >= 1, 'squad is filled with the new cards');
  // a locked SBC does nothing
  const league = SBCS.find((s) => s.id === 'league');
  const st2 = { ...newUltimate(), coins: 0 };
  assert.equal(sbcProgress(st2, league).ok, false, 'one club is not a league mix');
  assert.equal(completeSbc(st2, 'league', makeRng(3)), null);
});

test('season: win a real league and play in the Champions Cup', () => {
  const rng = makeRng(21);
  const idx = CLUBS.findIndex((c) => c.id === 'celtic');
  let s = newSeason(idx, 'sco', rng);
  assert.equal(s.division, 'sco');
  assert.equal(s.teams.length, 12);
  assert.ok(s.teams.every((i) => CLUBS[i].league === 'sco'));
  for (let r = 0; r < s.fixtures.length; r++) {
    const res = finishSeasonRound(s, 4, 0, rng, { scorers: [] });
    s = res.season;
  }
  assert.equal(s.done, true);
  assert.equal(s.outcome, 'champion');
  assert.equal(s.nextDivision, 'sco', 'the champion stays in the same league');
  assert.equal(s.championsQualified, true, 'the champion qualifies for the Champions Cup');
  const next = startNextSeason(s, rng);
  assert.ok(next.champions, 'Champions Cup starts next season');
  assert.equal(next.champions.winners.length, 8);
  assert.equal(next.champions.winners[0], idx);
  assert.ok(next.champions.winners.slice(1).every((i) => CLUBS[i].rating.att >= 84), 'strong clubs in the Champions Cup');
  // win all three rounds
  let season = next;
  let budget = season.budget;
  for (let r = 0; r < 3; r++) {
    const res = finishChampionsRound(season, 3, 0, rng);
    assert.ok(res, 'champions round plays');
    season = res.season;
    assert.ok(season.budget > budget, 'champions rounds pay coins');
    budget = season.budget;
  }
  assert.equal(season.champions.champion, true);
  assert.equal(season.championsWon, 1);
  assert.equal(championsPath(season.champions).filter((r) => r.done && r.won).length, 3);
  // losing knocks you out
  const ch = makeChampions(idx, rng);
  const out = finishChampionsRound({ ...season, champions: ch }, 0, 2, rng);
  assert.equal(out.outcome, 'lose');
  assert.equal(out.season.champions.alive, false);
  // second place also qualifies, bottom three does not
  let n = newSeason(idx, 'sco', rng);
  for (let r = 0; r < n.fixtures.length; r++) n = finishSeasonRound(n, 0, 5, rng, { scorers: [] }).season;
  assert.equal(n.outcome, 'bottom');
  assert.equal(n.championsQualified, false);
  assert.equal(n.nextDivision, 'sco');
});

test('season: old saves get the Champions Cup fields', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  const s = newSeason(0, 'eng', makeRng(4));
  delete s.champions; delete s.championsQualified; delete s.championsWon;
  storage.setItem(SEASON_KEY, JSON.stringify(s));
  const loaded = loadSeason(storage);
  assert.equal(loaded.champions, null);
  assert.equal(loaded.championsQualified, false);
  assert.equal(loaded.championsWon, 0);
});

test('world cup: nations, rounds, penalties and save', () => {
  assert.equal(NATIONS.length, 219, 'all FIFA members plus countries outside FIFA');
  for (const n of NATIONS) {
    assert.equal(n.players.length, 5);
    assert.equal(new Set(n.players).size, 5);
    assert.ok(n.crest && n.colors.primary && n.rating.att > 45);
    assert.ok(CONFEDERATIONS.some((c) => c.id === n.conf), 'nation has a confederation');
  }
  assert.equal(new Set(NATIONS.map((n) => n.code)).size, NATIONS.length, 'codes are unique');
  const rng = makeRng(9);
  let w = newWorld(2, rng);
  assert.equal(w.nation, 2);
  assert.equal(w.winners.length, 8);
  assert.equal(w.winners[0], 2);
  assert.equal(worldRoundName(w), 'QUARTER FINAL');
  const opp = worldOpponent(w);
  assert.ok(opp >= 0 && opp < NATIONS.length && opp !== 2);
  let res = finishWorldRound(w, 2, 0, rng);
  assert.equal(res.outcome, 'win');
  w = res.world;
  assert.equal(w.round, 1);
  assert.equal(worldRoundName(w), 'SEMI FINAL');
  res = finishWorldRound(w, 1, 0, rng);
  w = res.world;
  assert.equal(w.round, 2);
  assert.equal(worldRoundName(w), 'FINAL');
  res = finishWorldRound(w, 3, 1, rng);
  assert.equal(res.outcome, 'champion');
  assert.equal(res.world.champion, true);
  assert.equal(worldPath(res.world).filter((r) => r.done && r.won).length, 3);
  // a draw goes to penalties
  const w2 = newWorld(0, rng);
  const pen = finishWorldRound(w2, 1, 1, rng);
  assert.ok(pen.outcome === 'pens-win' || pen.outcome === 'pens-lose');
  assert.equal(pen.pens, true);
  // a loss knocks you out
  const lost = finishWorldRound(newWorld(0, rng), 0, 2, rng);
  assert.equal(lost.outcome, 'lose');
  assert.equal(lost.world.alive, false);
  // save and load
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  saveWorld(res.world, storage);
  const loaded = loadWorld(storage);
  assert.equal(loaded.nation, 2);
  assert.equal(loaded.champion, true);
  storage.setItem(WORLD_KEY, '{bad json');
  assert.equal(loadWorld(storage), null);
});

test('match: world cup uses nations as clubs', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 120, humanTeams: [true, false], clubs: [NATIONS[0], NATIONS[1]], mode: 'world', rng: makeRng(5) });
  assert.equal(m.teams[0].club.name, NATIONS[0].name);
  assert.equal(m.teams[1].club.name, NATIONS[1].name);
  assert.equal(m.teams[0].players[4].name, NATIONS[0].players[4]);
  run(m, 2.5);
  assert.equal(m.phase, 'play');
});

test('match: co-op lets the guest control a second player on the same team', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 120, humanTeams: [true, false], coop: true, rng: makeRng(5) });
  run(m, 2.5);
  const host = { moveX: 0, moveY: 0, sprint: false };
  const guest = { moveX: 1, moveY: 0, sprint: false };
  run(m, 0.4, [host, guest]);
  assert.ok(m.partnerIdx >= 1 && m.partnerIdx <= 4, 'partner is an outfield player');
  assert.notEqual(m.partnerIdx, m.teams[0].active, 'partner is not the host player');
  const partner = m.teams[0].players[m.partnerIdx];
  assert.ok(partner.vx > 1, 'guest input moves the partner');
  const snap = m.getSnapshot();
  assert.equal(snap.partner, m.partnerIdx, 'snapshot carries the partner');
  // the guest view shows the partner as the active player
  const guestMatch = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 120, humanTeams: [true, false], coop: true, rng: makeRng(5) });
  guestMatch.coopGuest = true;
  guestMatch.applySnapshot(snap);
  assert.equal(guestMatch.teams[0].active, m.partnerIdx, 'guest active is the partner');
});

test('match: new poses for missed shots, fouls, tackles and keeper throws', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 120, humanTeams: [true, false], rng: makeRng(5) });
  run(m, 2.5);
  const p = m.teams[0].players[4];
  m.carrier = p; m.ball.x = p.x; m.ball.z = p.z + 0.5; m.ball.vx = 0; m.ball.vz = 0;
  m.shoot(p, 0.6, { human: true, aimY: 1 });
  p.missedShot = true;
  p.x = 19; p.z = 30; p.vx = 0; p.vz = 0; // out of the play so a rival cannot break the pose
  run(m, 0.45);
  assert.equal(p.state, 'frustrated', 'shooter is frustrated after a miss');
  run(m, 1.0);
  assert.equal(p.state, 'idle', 'frustration ends');
  // foul gives the victim the appeal pose
  const def = m.teams[0].players[1];
  const car = m.teams[1].players[4];
  m.kickoffGrace = 0;
  def.x = 0; def.z = 0; def.state = 'slide'; def.stateTime = 0; def.slideHit = false;
  car.x = 0; car.z = 0.6; car.state = 'idle';
  m.ball.x = 0; m.ball.z = 3; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  m.carrier = car;
  m.teams[1].players[3].x = 0; m.teams[1].players[3].z = 3.2;
  m.checkFouls();
  assert.ok(m.freekick, 'foul gives a free kick');
  assert.equal(car.state, 'appeal', 'fouled player appeals');
  // tackle and throw poses time out
  const q = m.teams[0].players[2];
  q.state = 'tackle'; q.stateTime = 0;
  run(m, 0.5);
  assert.equal(q.state, 'idle', 'tackle pose ends');
  const gk = m.teams[1].players[0];
  gk.state = 'throw'; gk.stateTime = 0;
  run(m, 0.6);
  assert.equal(gk.state, 'idle', 'throw pose ends');
});

test('career: world cup, Champions Cup and SBC stats', () => {
  let c = emptyCareer();
  c = recordMatch(c, { mode: 'world', clubIdx: 0, oppIdx: 1, clubObj: NATIONS[0], oppObj: NATIONS[1], gf: 2, ga: 0, scorers: [{ name: NATIONS[0].players[4], goals: 2 }], cup: 'champion', at: 1 });
  assert.equal(c.stats.worldMatches, 1);
  assert.equal(c.stats.worldWins, 1);
  assert.equal(c.stats.worldCups, 1);
  assert.equal(c.worldCups, 1);
  assert.equal(c.cups, 0, 'world cup is not a club cup');
  assert.equal(c.bestWinText, `${NATIONS[0].short} 2-0 ${NATIONS[1].short}`);
  c = recordMatch(c, { mode: 'champions', clubIdx: 0, oppIdx: 12, gf: 1, ga: 0, scorers: [], cup: 'champion', at: 2 });
  assert.equal(c.stats.championsMatches, 1);
  assert.equal(c.stats.championsWins, 1);
  assert.equal(c.stats.championsCups, 1);
  assert.equal(c.championsCups, 1);
  assert.equal(c.cups, 0);
  c = recordSbc(c);
  assert.equal(c.stats.sbcs, 1);
});


// ---------- 1.8.0: snow, referee, card upgrades, club upgrades, online rank, daily challenge ----------
test('config: five stadium moods including snow', () => {
  assert.equal(THEMES.length, 5);
  assert.deepEqual(THEMES.map((t) => t.id), ['night', 'dusk', 'day', 'rain', 'snow']);
  assert.ok(THEMES.every((t) => t.label && t.blurb));
});

test('ultimate: evolve cards with coins up to +3 rating', () => {
  const st = { ...newUltimate(), coins: 2000 };
  assert.equal(EVOLVE_COSTS.length, MAX_EVOLVE);
  assert.equal(evolveCost(st, '0-4'), 150);
  const c0 = getCard('0-4');
  assert.equal(cardRating(st, c0), c0.rating);
  const before = teamRating(st);
  const st1 = evolveCard(st, '0-4');
  assert.ok(st1, 'evolve works');
  assert.equal(st1.coins, 1850);
  assert.equal(st1.boosts['0-4'], 1);
  assert.equal(st1.evolves, 1);
  assert.equal(cardRating(st1, c0), c0.rating + 1);
  assert.equal(boostedCard(st1, c0).boost, 1);
  const sumRatings = (x) => squadCards(x).reduce((n, c) => n + cardRating(x, c), 0);
  assert.equal(sumRatings(st1), sumRatings(st) + 1, 'squad rating sum goes up by 1');
  assert.ok(teamRating(st1) >= before, 'team rating never goes down');
  assert.equal(evolveCost(st1, '0-4'), 300);
  const st2 = evolveCard(st1, '0-4');
  const st3 = evolveCard(st2, '0-4');
  assert.equal(st3.boosts['0-4'], 3);
  assert.equal(evolveCost(st3, '0-4'), null, 'max level');
  assert.equal(evolveCard(st3, '0-4'), null, 'cannot evolve past max');
  assert.equal(evolveCard(st, 'nope'), null, 'must own the card');
  const poor = { ...st, coins: 10 };
  assert.equal(evolveCard(poor, '0-4'), null, 'needs coins');
  assert.ok(ownedCards(st3).find((c) => c.id === '0-4').rating === c0.rating + 3, 'club list shows the boost');
  // selling a card drops its boost
  const sold = sellCard({ ...st3, squad: st3.squad.filter((id) => id !== '0-4') }, '0-4');
  assert.ok(sold);
  assert.equal(sold.state.boosts['0-4'], undefined);
  // old saves get the new fields
  const store = { getItem: () => JSON.stringify({ coins: 300, cards: ['0-0', '0-1', '0-2', '0-3', '0-4'], squad: ['0-0', '0-1', '0-2', '0-3', '0-4'], boosts: { '0-4': 2, '9-9': 3 } }), setItem() {} };
  const loaded = loadUltimate(store);
  assert.equal(loaded.boosts['0-4'], 2);
  assert.equal(loaded.boosts['9-9'], undefined, 'unknown cards are dropped');
  assert.equal(loaded.evolves, 0);
});

test('ultimate: speed squad SBC needs five fast cards', () => {
  const speed = SBCS.find((s) => s.id === 'speed');
  assert.ok(speed);
  assert.equal(speed.reward.coins, 900);
  assert.equal(speed.reward.pack, 'rare');
  const st = newUltimate();
  assert.equal(sbcProgress(st, speed).ok, false, 'starter squad is not fast enough');
  const fast = allCards().filter((c) => c.pace >= 85 && !c.icon);
  const squad = [null, null, null, null, null];
  const cards = [];
  for (let i = 0; i < 5; i++) {
    const pick = fast.find((c) => c.role === ['GK', 'DEF', 'DEF', 'MID', 'FWD'][i] && !cards.includes(c.id));
    if (pick) { squad[i] = pick.id; cards.push(pick.id); }
  }
  if (squad.every(Boolean)) {
    const st2 = { ...st, cards: Array.from(new Set([...st.cards, ...cards])), squad };
    assert.equal(sbcProgress(st2, speed).ok, true);
    const res = completeSbc(st2, 'speed', makeRng(5));
    assert.ok(res);
    assert.equal(res.coins, 900);
    assert.equal(res.pack, 'rare');
    assert.equal(res.cards.length, 4);
  }
});

test('season: club upgrades cost budget and change income, growth and youth', () => {
  assert.equal(UPGRADES.length, 3);
  const cIdx = CLUBS.findIndex((c) => c.id === 'celtic');
  const s0 = newSeason(cIdx, 'sco', makeRng(11));
  assert.deepEqual(s0.upgrades, { stadium: 0, training: 0, youth: 0 });
  assert.equal(upgradeCost(s0, 'stadium'), 80);
  const s1 = buyUpgrade({ ...s0, budget: 300 }, 'stadium');
  assert.ok(s1);
  assert.equal(s1.budget, 220);
  assert.equal(upgradeLevel(s1, 'stadium'), 1);
  assert.equal(upgradeCost(s1, 'stadium'), 160);
  assert.equal(buyUpgrade({ ...s0, budget: 10 }, 'stadium'), null, 'needs budget');
  assert.equal(buyUpgrade(s0, 'nope'), null);
  // income goes up by 2 per stadium level
  const a = finishSeasonRound({ ...s0, budget: 100 }, 1, 0, makeRng(2));
  const b = finishSeasonRound({ ...s1, budget: 100 }, 1, 0, makeRng(2));
  assert.equal(b.season.finances.income - a.season.finances.income, 2, 'stadium upgrade adds income');
  // training upgrade adds growth
  const g0 = growSquad(s0.squad, { scorers: [], margin: 1, training: null, trainingUpgrade: 0 }, makeRng(4));
  const g3 = growSquad(s0.squad, { scorers: [], margin: 1, training: null, trainingUpgrade: 3 }, makeRng(4));
  const sum = (g) => g.squad.reduce((n, p) => n + p.rating, 0);
  assert.ok(sum(g3) > sum(g0), 'training upgrade grows players more');
  // youth upgrade gives better prospects
  const y0 = newSeason(cIdx, 'sco', makeRng(11), { upgrades: { stadium: 0, training: 0, youth: 0 } });
  const y3 = newSeason(cIdx, 'sco', makeRng(11), { upgrades: { stadium: 0, training: 0, youth: 3 } });
  const acadSum = (s) => s.academy.reduce((n, p) => n + p.rating, 0);
  assert.equal(acadSum(y3) - acadSum(y0), 6, 'youth upgrade adds 1 rating per prospect per level');
  // upgrades carry to the next season and old saves migrate
  const nxt = startNextSeason({ ...s1, done: true, nextDivision: 'sco' }, makeRng(3));
  assert.equal(nxt.upgrades.stadium, 1);
  const store = { getItem: () => JSON.stringify({ club: cIdx, division: 'sco', table: s0.table, fixtures: s0.fixtures, teams: s0.teams, squad: s0.squad }), setItem() {} };
  const loaded = loadSeason(store);
  assert.deepEqual(loaded.upgrades, { stadium: 0, training: 0, youth: 0 });
});

test('career: online rank tiers grow with online wins', () => {
  assert.equal(ONLINE_RANKS.length, 4);
  assert.equal(onlineRank(0).name, 'BRONZE');
  assert.equal(onlineRank(2).name, 'BRONZE');
  assert.equal(onlineRank(3).name, 'SILVER');
  assert.equal(onlineRank(6).toNext, 1);
  assert.equal(onlineRank(7).name, 'GOLD');
  assert.equal(onlineRank(12).name, 'LEGEND');
  assert.equal(onlineRank(12).next, null);
  assert.equal(onlineRank(99).name, 'LEGEND');
});

test('daily: one challenge per day with a reward once', () => {
  assert.equal(DAILY_LIST.length, 5);
  assert.equal(dailyForDay('2026-12-26'), dailyForDay('2026-12-26'), 'same day, same challenge');
  assert.equal(dailyById('nope').id, DAILY_LIST[0].id);
  const day = '2026-12-26';
  const d0 = newDaily(day);
  assert.equal(d0.progress, 0);
  assert.equal(d0.done, false);
  // win challenge
  const win = { date: day, id: 'win', progress: 0, done: false };
  const lose = dailyEvent(win, { type: 'match', win: false, gf: 0, ga: 1 });
  assert.equal(lose.changed, false);
  const won = dailyEvent(win, { type: 'match', win: true, gf: 2, ga: 0 });
  assert.equal(won.done, true);
  assert.equal(won.coins, 150);
  assert.equal(won.xp, 40);
  assert.equal(won.daily.done, true);
  const again = dailyEvent(won.daily, { type: 'match', win: true, gf: 2, ga: 0 });
  assert.equal(again.coins, 0, 'reward only once');
  // goals challenge takes the best match
  const goals = { date: day, id: 'goals', progress: 0, done: false };
  const g1 = dailyEvent(goals, { type: 'match', win: false, gf: 2, ga: 3 });
  assert.equal(g1.daily.progress, 2);
  assert.equal(g1.done, false);
  const g2 = dailyEvent(g1.daily, { type: 'match', win: true, gf: 3, ga: 0 });
  assert.equal(g2.done, true);
  // pack, online and skills
  const pack = dailyEvent({ date: day, id: 'pack', progress: 0, done: false }, { type: 'pack' });
  assert.equal(pack.done, true);
  assert.equal(pack.coins, 100);
  const online = dailyEvent({ date: day, id: 'online', progress: 0, done: false }, { type: 'match', online: true, win: false, gf: 0, ga: 1 });
  assert.equal(online.done, true);
  assert.equal(online.coins, 200);
  const skills = dailyEvent({ date: day, id: 'skills', progress: 0, done: false }, { type: 'match', skills: 3, win: false, gf: 0, ga: 1 });
  assert.equal(skills.done, true);
  // storage: same day keeps progress, a new day resets
  const mem = { data: {}, getItem(k) { return this.data[k] || null; }, setItem(k, v) { this.data[k] = v; } };
  saveDaily({ date: day, id: 'win', progress: 1, done: true }, mem);
  assert.equal(loadDaily(mem, day).done, true);
  const nextDay = loadDaily(mem, '2026-12-27');
  assert.equal(nextDay.date, '2026-12-27');
  assert.equal(nextDay.done, false);
  assert.equal(nextDay.progress, 0);
  assert.equal(loadDaily(null, day).id, dailyForDay(day));
  assert.match(dayKey(new Date(2026, 11, 26)), /^2026-12-26$/);
});

test('achievements: world tour trophy now needs all five moods', () => {
  const t = TROPHIES.find((x) => x.id === 'themes_5');
  assert.ok(t);
  assert.equal(t.goal, 5);
  assert.equal(TROPHIES.length, 20);
});

// ---------- 1.9.0: real clubs, all countries of the world ----------

test('clubs: real teams from the top leagues of the world', () => {
  const byLeague = {};
  for (const c of CLUBS) byLeague[c.league] = (byLeague[c.league] || 0) + 1;
  assert.equal(byLeague.eng, 20, 'premier league has 20 clubs');
  assert.equal(byLeague.esp, 20, 'la liga has 20 clubs');
  assert.equal(byLeague.ita, 20, 'serie a has 20 clubs');
  assert.equal(byLeague.ger, 18, 'bundesliga has 18 clubs');
  assert.equal(byLeague.fra, 18, 'ligue 1 has 18 clubs');
  assert.ok(byLeague.bra >= 20 && byLeague.arg >= 20 && byLeague.usa >= 20, 'south america and usa are in');
  for (const name of ['Arsenal', 'Liverpool', 'Real Madrid', 'Barcelona', 'Inter Milan', 'Bayern Munich', 'Paris Saint-Germain', 'Benfica', 'Ajax', 'Flamengo', 'Boca Juniors', 'Inter Miami', 'Al-Nassr', 'Galatasaray', 'Club Brugge', 'Celtic', 'West Ham United']) {
    assert.ok(CLUBS.some((c) => c.name === name), name + ' is in the game');
  }
  for (const c of CLUBS) {
    assert.ok(c.country && c.city && c.short, 'club has country, city and short name');
    assert.ok(c.short.length >= 2 && c.short.length <= 4, 'short name fits on the crest');
    assert.ok(crestSvg(c.crest).includes(c.short), 'crest shows the code');
  }
});

test('nations: all FIFA members and countries outside FIFA', () => {
  const conf = {};
  for (const n of NATIONS) conf[n.conf] = (conf[n.conf] || 0) + 1;
  assert.equal(conf.UEFA, 57, '55 UEFA members plus Monaco and Vatican City');
  assert.equal(conf.CONMEBOL, 10);
  assert.equal(conf.CONCACAF, 35);
  assert.equal(conf.CAF, 54);
  assert.equal(conf.AFC, 46);
  assert.equal(conf.OFC, 17, '11 OFC members plus countries outside FIFA');
  for (const name of ['Argentina', 'Brazil', 'France', 'England', 'Spain', 'Germany', 'Italy', 'Portugal', 'Netherlands', 'Japan', 'Korea Republic', 'Morocco', 'Senegal', 'United States', 'Mexico', 'Canada', 'Australia', 'New Zealand', 'Saudi Arabia', 'Iran', 'Qatar', 'Egypt', 'Nigeria', 'Costa Rica', 'Jamaica', 'Monaco', 'Vatican City', 'Tuvalu', 'Kiribati', 'Marshall Islands', 'Micronesia', 'Nauru', 'Palau']) {
    assert.ok(NATIONS.some((n) => n.name === name), name + ' is in the game');
  }
  for (const n of NATIONS) {
    assert.ok(n.code.length === 3, 'three letter code');
    assert.ok(crestSvg(n.crest).includes(n.code), 'crest shows the country code');
  }
});

test('season: every real league can run a full season', () => {
  for (const l of LEAGUES) {
    const idx = CLUBS.findIndex((c) => c.league === l.id);
    const s = newSeason(idx, l.id, makeRng(31));
    const n = CLUBS.filter((c) => c.league === l.id).length;
    assert.equal(s.teams.length, n, l.id + ' has every club');
    assert.equal(s.fixtures.length, n - 1, l.id + ' has a full round robin');
    assert.equal(s.table.length, n);
    assert.ok(s.objectives[0].target >= 2 && s.objectives[0].target <= n, 'objective fits the league size');
    assert.ok(playerFixture(s), 'the player has a match in round one');
  }
});


// ---------- 1.10.0: tactics ----------

test('config: four tactics with ids, labels and blurbs', () => {
  assert.deepEqual(TACTIC_IDS, ['balanced', 'press', 'counter', 'attack']);
  assert.equal(TACTICS.length, 4);
  for (const t of TACTICS) {
    assert.ok(t.label && t.blurb, t.id + ' has a label and a blurb');
    assert.equal(tacticById(t.id).id, t.id);
  }
  assert.equal(tacticById('nope').id, 'balanced');
  assert.equal(tacticById(undefined).id, 'balanced');
});

test('match: tactic is stored per team and unknown ids fall back to balanced', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], tactic: 'press', rivalTactic: 'counter', rng: makeRng(1) });
  assert.deepEqual(m.tactics, ['press', 'counter']);
  assert.equal(m.tactic, 'press');
  const plain = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(2) });
  assert.deepEqual(plain.tactics, ['balanced', 'balanced']);
  assert.equal(normalizeTactic('attack'), 'attack');
  assert.equal(normalizeTactic('weird'), 'balanced');
  assert.equal(normalizeTactic(null), 'balanced');
});

test('match: high press pushes the off-ball line higher and counter sits deeper', () => {
  function settleZ(tactic) {
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [false, false], rng: makeRng(3) });
    const team = m.teams[0];
    const p = team.players[1];
    const carrier = m.teams[1].players[4];
    carrier.x = 0; carrier.z = -5;
    m.ball.x = 0; m.ball.z = -5;
    m.carrier = carrier;
    p.x = 0; p.z = -12; p.vx = 0; p.vz = 0;
    for (let i = 0; i < 180; i++) {
      m.aiOffBall(p, team, 1 / 60, { hasBall: false, oppHasBall: true, loose: false, presser: team.players[4], hold: false, tactic });
      m.integratePlayer(p, 1 / 60);
    }
    return p.z;
  }
  const balanced = settleZ('balanced');
  const press = settleZ('press');
  const counter = settleZ('counter');
  const attack = settleZ('attack');
  assert.ok(press > balanced, `press defender stays higher than balanced (${press} vs ${balanced})`);
  assert.ok(counter < balanced, `counter defender sits deeper than balanced (${counter} vs ${balanced})`);
  assert.ok(attack > balanced, `attack defender stays higher than balanced (${attack} vs ${balanced})`);
});

test('match: counter does not chase the ball in the rival half, press does', () => {
  function presserState(tactic) {
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [false, false], rng: () => 0 });
    const team = m.teams[0];
    const p = team.players[4];
    const carrier = m.teams[1].players[4];
    carrier.x = 0; carrier.z = 10;
    m.ball.x = 0; m.ball.z = 10;
    m.carrier = carrier;
    p.x = 0; p.z = 9.5; p.tackleCd = 0; p.state = 'idle';
    m.aiOffBall(p, team, 1 / 60, { hasBall: false, oppHasBall: true, loose: false, presser: p, hold: false, tactic });
    return { state: p.state, carrier: m.carrier === carrier };
  }
  const balanced = presserState('balanced');
  assert.equal(balanced.state, 'tackle', 'balanced presser tackles');
  assert.equal(balanced.carrier, false, 'balanced presser wins the ball');
  const press = presserState('press');
  assert.equal(press.state, 'tackle', 'press presser tackles');
  assert.equal(press.carrier, false, 'press presser wins the ball');
  const counter = presserState('counter');
  assert.equal(counter.state, 'idle', 'counter presser holds his shape in the rival half');
  assert.equal(counter.carrier, true, 'counter presser does not win the ball there');
});

test('match: press tactic drains more stamina when sprinting', () => {
  function staminaAfter(tactic) {
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], tactic, rng: makeRng(4) });
    const p = m.teams[0].players[4];
    p.x = 0; p.z = 0; p.vx = 0; p.vz = 0; p.tvx = 5; p.tvz = 0; p.sprint = true; p.stamina = 1;
    for (let i = 0; i < 60; i++) m.integratePlayer(p, 1 / 60);
    return p.stamina;
  }
  const balanced = staminaAfter('balanced');
  const press = staminaAfter('press');
  assert.ok(balanced < 1 && press < 1, 'sprinting drains stamina');
  assert.ok(press < balanced, 'press drains more stamina than balanced');
  assert.ok(Math.abs(balanced - (1 - PHYS.staminaDrain)) < 0.02, 'balanced drains the base rate');
  assert.ok(Math.abs(press - (1 - PHYS.staminaDrain * 1.25)) < 0.02, 'press drains 25% more');
});

test('match: attack tactic pushes the mid higher when the team has the ball', () => {
  function midZ(tactic) {
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [false, false], rng: makeRng(5) });
    const team = m.teams[0];
    const mid = team.players[3];
    const carrier = team.players[4];
    carrier.x = 0; carrier.z = 0;
    m.ball.x = 0; m.ball.z = 0;
    m.carrier = carrier;
    mid.x = 0; mid.z = 5; mid.tvx = 0; mid.tvz = 0;
    m.aiOffBall(mid, team, 1 / 60, { hasBall: true, oppHasBall: false, loose: false, presser: null, hold: false, tactic });
    return mid.tvz;
  }
  const balanced = midZ('balanced');
  const attack = midZ('attack');
  const counter = midZ('counter');
  assert.ok(Math.abs(balanced) < 0.01, 'balanced mid holds his spot at z=5');
  assert.ok(attack > 0, 'attack mid runs forward');
  assert.ok(counter < 0, 'counter mid drops a little');
});

// ---------- 1.11.0: finesse shot, live tactics, mixer, auto quality ----------

test('match: finesse shot curls toward the far corner and counts in stats', () => {
  function setup(gkX) {
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: () => 0.5 });
    m.phase = 'play';
    const p = m.teams[0].players[4];
    const gk = m.teams[1].players[0];
    gk.x = gkX; gk.z = -PITCH.halfL + 1.1;
    p.x = 2; p.z = 18;
    m.carrier = p; m.ball.x = 2; m.ball.z = 18.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
    return { m, p, gk };
  }
  // the keeper is on the +X side, so the far corner is on the -X side
  const { m, p } = setup(1.5);
  m.shoot(p, 0.7, { human: true, aimY: 0, finesse: true });
  assert.equal(m.lastShotKind, 'finesse');
  assert.equal(m.teams[0].stats.finesse, 1);
  assert.equal(m.teams[0].stats.shots, 1);
  assert.ok(m.ball.spin > 1, 'finesse adds curl toward the far corner');
  const finesseSpeed = Math.hypot(m.ball.vx, m.ball.vz);
  let xAtLine = null;
  for (let i = 0; i < 240 && xAtLine === null; i++) {
    stepBall(m.ball, DT);
    if (m.ball.z >= PITCH.halfL - 0.05) xAtLine = m.ball.x;
  }
  assert.ok(xAtLine !== null, 'finesse shot reaches the goal line');
  assert.ok(xAtLine < -1.5, `finesse shot curls to the far side (${xAtLine})`);
  assert.ok(Math.abs(xAtLine) < PITCH.goalW / 2, `finesse shot stays inside the post (${xAtLine})`);
  // a normal shot from the same spot is faster and has no curl
  const norm = setup(1.5);
  norm.m.shoot(norm.p, 0.7, { human: true, aimY: 0 });
  assert.equal(norm.m.lastShotKind, 'shot');
  assert.equal(norm.m.teams[0].stats.finesse, 0);
  assert.equal(norm.m.ball.spin, 0);
  assert.ok(Math.hypot(norm.m.ball.vx, norm.m.ball.vz) > finesseSpeed, 'normal shot is faster than a finesse shot');
  // the other keeper side curls the other way, and aim picks the side
  const other = setup(-1.5);
  other.m.shoot(other.p, 0.7, { human: true, aimY: 0, finesse: true });
  assert.ok(other.m.ball.spin < -1, 'spin flips with the keeper side');
  const aim = setup(1.5);
  aim.m.shoot(aim.p, 0.7, { human: true, aimY: 1, finesse: true });
  assert.ok(aim.m.ball.spin < -1, 'aim up curls to the +X side');
});

test('match: holding sprint on the shoot release plays a finesse shot', () => {
  function release(sprint) {
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: () => 0.5 });
    m.phase = 'play';
    const team = m.teams[0];
    const p = team.players[team.active];
    p.x = 1; p.z = 20; p.vx = 0; p.vz = 0;
    p.state = 'charge'; p.charging = true; p.charge = 0.75;
    m.carrier = p; m.ball.x = 1; m.ball.z = 20.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
    m.controlTeam(team, { moveX: 0, moveY: 0, shoot: false, shootHeld: false, shootReleased: true, sprint, pass: false, through: false, tackle: false, switch: false, skill: false }, DT);
    return { m, team };
  }
  const fin = release(true);
  assert.equal(fin.m.lastShotKind, 'finesse', 'sprint plus shoot release is a finesse shot');
  assert.equal(fin.team.stats.finesse, 1);
  const plain = release(false);
  assert.equal(plain.m.lastShotKind, 'shot', 'plain shoot release is a normal shot');
  assert.equal(plain.team.stats.finesse, 0);
});

test('match: AI takes a finesse shot from a wide angle', () => {
  const seq = [0.5, 0.9, 0.5, 0.1];
  let i = 0;
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [false, false], rng: () => (i < seq.length ? seq[i++] : 0.5) });
  const team = m.teams[0];
  const p = team.players[4];
  p.x = 8; p.z = 20; p.decisionT = 0;
  m.carrier = p; m.ball.x = 8; m.ball.z = 20.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  for (const o of m.teams[1].players) { o.x = -10; o.z = -20; }
  m.aiCarrier(p, team, DT);
  assert.equal(m.lastShotKind, 'finesse', 'AI curls it from the right side');
  assert.equal(team.stats.finesse, 1);
  assert.equal(team.stats.shots, 1);
});

test('match: setTactic changes the plan during a match and ignores bad ids', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], tactic: 'balanced', rng: makeRng(1) });
  assert.equal(m.setTactic(0, 'counter'), 'counter');
  assert.equal(m.tactics[0], 'counter');
  assert.equal(m.tactic, 'counter');
  assert.equal(m.setTactic(1, 'press'), 'press');
  assert.deepEqual(m.tactics, ['counter', 'press']);
  assert.equal(m.setTactic(0, 'nope'), 'balanced');
  assert.equal(m.tactics[0], 'balanced');
  assert.equal(m.tactic, 'balanced');
  // the new plan changes the off-ball line right away
  const team = m.teams[0];
  const p = team.players[1];
  const carrier = m.teams[1].players[4];
  carrier.x = 0; carrier.z = -5;
  m.ball.x = 0; m.ball.z = -5;
  m.carrier = carrier;
  const settle = () => {
    p.x = 0; p.z = -12; p.vx = 0; p.vz = 0;
    for (let i = 0; i < 180; i++) {
      m.aiOffBall(p, team, 1 / 60, { hasBall: false, oppHasBall: true, loose: false, presser: team.players[4], hold: false, tactic: m.tactics[0] });
      m.integratePlayer(p, 1 / 60);
    }
    return p.z;
  };
  const balancedZ = settle();
  m.setTactic(0, 'press');
  const pressZ = settle();
  assert.ok(pressZ > balancedZ, `press line is higher after the change (${pressZ} vs ${balancedZ})`);
});

test('audio: mixer volumes clamp and scale the bus gains', () => {
  assert.deepEqual(MIX_KEYS, ['music', 'crowd', 'sfx']);
  assert.deepEqual(MIX_DEFAULTS, { music: 100, crowd: 100, sfx: 100 });
  assert.equal(clampVolume(0), 0);
  assert.equal(clampVolume(55.6), 56);
  assert.equal(clampVolume(140), 100);
  assert.equal(clampVolume(-20), 0);
  assert.equal(clampVolume('abc'), 100);
  assert.equal(clampVolume(null), 100);
  assert.deepEqual(normalizeVolumes({ music: 50, crowd: 130, sfx: -4 }), { music: 50, crowd: 100, sfx: 0 });
  assert.deepEqual(normalizeVolumes(null), { music: 100, crowd: 100, sfx: 100 });
  assert.ok(Math.abs(busGain(MIX_BASE.sfx, 50) - MIX_BASE.sfx * 0.5) < 1e-9);
  assert.equal(busGain(MIX_BASE.music, 0), 0);
  const a = new GameAudio();
  assert.deepEqual(a.volumes, { music: 100, crowd: 100, sfx: 100 });
  a.setVolume('music', 40);
  assert.equal(a.volumes.music, 40);
  a.setVolumes({ crowd: 25 });
  assert.equal(a.volumes.crowd, 25);
  assert.equal(a.volumes.music, 40, 'other channels stay the same');
  a.setVolume('nope', 10);
  assert.equal(a.volumes.music, 40);
  assert.equal(a.setVolumes({ sfx: 250 }).sfx, 100, 'out of range values clamp');
});

test('perf: quality modes cycle and the slow frame guard drops once', () => {
  assert.deepEqual(QUALITY_MODES, ['auto', 'high', 'low']);
  assert.equal(normalizeQuality('high'), 'high');
  assert.equal(normalizeQuality('weird'), 'auto');
  assert.equal(normalizeQuality(null), 'auto');
  assert.equal(nextQuality('auto'), 'high');
  assert.equal(nextQuality('high'), 'low');
  assert.equal(nextQuality('low'), 'auto');
  assert.equal(nextQuality('weird'), 'high');
  assert.equal(qualityLabel('auto'), 'AUTO');
  assert.equal(qualityLabel('auto', true), 'AUTO · LOW');
  assert.equal(qualityLabel('high'), 'HIGH');
  assert.equal(qualityLabel('low'), 'LOW');
  // steady 60 fps never drops
  const fast = new QualityGuard();
  for (let i = 0; i < 600; i++) assert.equal(fast.sample(16), null);
  assert.equal(fast.dropped, false);
  // slow frames need the warmup and two windows in a row
  const guard = new QualityGuard();
  let drops = 0;
  for (let i = 0; i < 80; i++) if (guard.sample(40) === 'drop') drops++;
  assert.equal(drops, 0, 'warmup and the first slow window do not drop');
  for (let i = 0; i < 220; i++) if (guard.sample(40) === 'drop') drops++;
  assert.equal(drops, 1, 'drops exactly once');
  assert.equal(guard.dropped, true);
  // a fast window resets the slow streak
  const careful = new QualityGuard({ warmup: 0, window: 1, need: 2 });
  let c = 0;
  for (let i = 0; i < 30; i++) if (careful.sample(40) === 'drop') c++;
  for (let i = 0; i < 70; i++) if (careful.sample(16) === 'drop') c++;
  for (let i = 0; i < 30; i++) if (careful.sample(40) === 'drop') c++;
  assert.equal(c, 0, 'a fast window resets the slow streak');
  for (let i = 0; i < 30; i++) if (careful.sample(40) === 'drop') c++;
  assert.equal(c, 1, 'two slow windows in a row drop');
  careful.reset();
  assert.equal(careful.dropped, false);
  assert.equal(careful.slow, 0);
});

// ---------- 1.12.0: one-two, assists, miss reaction, pad polling ----------

test('match: one-two gives and goes, and the return pass looks for the runner', () => {
  const make = (sprint) => {
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: makeRng(3) });
    m.phase = 'play';
    const team = m.teams[0];
    const passer = team.players[3];
    const mate = team.players[4];
    passer.x = 0; passer.z = 0; passer.vx = 0; passer.vz = 0; passer.state = 'idle';
    mate.x = 0; mate.z = 7; mate.vx = 0; mate.vz = 0;
    team.active = 3;
    m.carrier = passer; m.ball.x = 0; m.ball.z = 0.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
    m.controlTeam(team, { ...emptyState('keyboard'), pass: true, sprint }, DT);
    return { m, team, passer };
  };
  const { m, team, passer } = make(true);
  assert.ok(m.oneTwo, 'sprint plus pass starts a one-two');
  assert.equal(m.oneTwo.player, passer);
  assert.equal(m.oneTwo.team, 0);
  assert.equal(team.stats.oneTwos, 1, 'one-two counted');
  assert.equal(team.active, 4, 'control moves to the receiver');
  assert.ok(m.events.some((e) => e.type === 'oneTwo'), 'one-two event fires');
  assert.ok(m.events.some((e) => e.type === 'commentary' && /one-two|Give and go/i.test(e.text)), 'one-two commentary');
  const plain = make(false);
  assert.equal(plain.m.oneTwo, null, 'a plain pass is not a one-two');
  assert.equal(plain.team.stats.oneTwos, 0);

  // the passer runs forward after the give
  passer.x = 0; passer.z = 2; passer.vx = 0; passer.vz = 0; passer.tvx = 0; passer.tvz = 0;
  m.aiOffBall(passer, team, DT, { hasBall: true, oppHasBall: false, loose: false, presser: null, hold: false, tactic: 'balanced' });
  assert.ok(passer.tvz > 4, `the passer runs forward (${passer.tvz})`);
  assert.equal(passer.sprint, true);

  // the return pass looks for the runner ahead of the other mates
  const recv = team.players[2];
  recv.x = 0; recv.z = 5; recv.vx = 0; recv.vz = 0;
  const runner = team.players[1];
  runner.x = 0; runner.z = 12; runner.vx = 0; runner.vz = 5;
  const fwd = team.players[4];
  fwd.x = 0; fwd.z = 14; fwd.vx = 0; fwd.vz = 0;
  team.players[3].x = 12; team.players[3].z = 0;
  for (const o of m.teams[1].players) { o.x = -18; o.z = -25; }
  m.oneTwo = null;
  const plainPick = m.findPassTarget(recv, team, {});
  assert.equal(plainPick.mate, fwd, 'without a one-two the striker is the better target');
  m.oneTwo = { player: runner, team: 0, t: 2.5 };
  const returnPick = m.findPassTarget(recv, team, {});
  assert.equal(returnPick.mate, runner, 'the return pass looks for the runner');
  assert.ok(returnPick.z > runner.z + 2, 'the return pass is played ahead of the runner');

  // when the runner gets the ball the one-two ends
  m.carrier = null; m.ball.x = runner.x; m.ball.z = runner.z; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  m.updatePossession(DT);
  assert.equal(m.carrier, runner);
  assert.equal(m.oneTwo, null, 'one-two ends when the runner gets the ball');

  // and it expires on its own if the return never comes
  m.oneTwo = { player: runner, team: 0, t: 0.01 };
  m.tickTimers(0.02);
  assert.equal(m.oneTwo, null, 'one-two expires');
});

test('match: AI plays a one-two when a rival is close', () => {
  const build = (seq) => {
    let i = 0;
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [false, false], rng: () => (i < seq.length ? seq[i++] : 0.5) });
    m.phase = 'play';
    const team = m.teams[0];
    const p = team.players[3];
    p.x = 0; p.z = 10; p.vx = 0; p.vz = 0; p.decisionT = 0; p.skillCd = 0;
    const mate = team.players[4];
    mate.x = 5; mate.z = 14; mate.vx = 0; mate.vz = 0;
    const opp = m.teams[1];
    opp.players[1].x = 0; opp.players[1].z = 12;
    opp.players[0].x = 0; opp.players[0].z = -33;
    for (const o of opp.players) { if (o.idx !== 0 && o.idx !== 1) { o.x = 15; o.z = -20; } }
    m.carrier = p; m.ball.x = 0; m.ball.z = 10.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
    m.aiCarrier(p, team, DT);
    return { m, team, p };
  };
  const yes = build([0.5, 0.5, 0.1, 0.5]);
  assert.ok(yes.m.oneTwo, 'the AI sets a one-two');
  assert.equal(yes.m.oneTwo.player, yes.p);
  assert.equal(yes.team.stats.oneTwos, 1);
  assert.equal(yes.team.stats.passes, 1);
  const no = build([0.5, 0.5, 0.9, 0.5]);
  assert.equal(no.m.oneTwo, null, 'the AI does not always pick a one-two');
  assert.equal(no.team.stats.passes, 1);
  assert.equal(no.team.stats.oneTwos, 0);
});

test('match: assists are logged for passes and crosses and cleared when the rival wins the ball', () => {
  const build = () => {
    const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: () => 0.5 });
    m.phase = 'play';
    const team = m.teams[0];
    const passer = team.players[3];
    const scorer = team.players[4];
    passer.x = 0; passer.z = 14; passer.vx = 0; passer.vz = 0; passer.state = 'idle';
    scorer.x = 0; scorer.z = 20; scorer.vx = 0; scorer.vz = 0; scorer.state = 'idle';
    const gk = m.teams[1].players[0];
    gk.x = 2.8; gk.z = -33.2;
    for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 15; o.z = -20; o.tackleCd = 5; } }
    m.carrier = passer; m.ball.x = 0; m.ball.z = 14.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
    return { m, team, passer, scorer };
  };
  const scoreFrom = (m, scorer) => {
    m.carrier = scorer; m.ball.x = scorer.x; m.ball.z = scorer.z + 0.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
    m.shoot(scorer, 1, { human: true, aimY: -0.6, curve: 0 });
    let goalEv = null;
    for (let i = 0; i < 120 && !goalEv; i++) {
      m.step(DT, [null, null]);
      goalEv = m.events.find((e) => e.type === 'goal') || null;
    }
    return goalEv;
  };

  // pass then goal
  const a = build();
  a.m.pass(a.passer, { target: { mate: a.scorer, x: 0, z: 21 } });
  assert.equal(a.m.lastPass.from, a.passer);
  assert.equal(a.m.lastPass.to, a.scorer);
  const goalA = scoreFrom(a.m, a.scorer);
  assert.ok(goalA, 'goal scored');
  assert.equal(goalA.assist, a.passer, 'goal event carries the assist');
  assert.equal(a.m.goalLog[0].assistName, a.passer.name);
  assert.equal(a.m.goalLog[0].assistId, a.passer.id);
  assert.equal(a.team.stats.assists, 1);
  assert.equal(a.m.lastPass, null, 'the pass is used up after the goal');

  // cross then header goal
  const b = build();
  b.m.cross(b.passer, { human: true });
  assert.equal(b.m.lastPass.cross, true, 'a cross is remembered as a pass');
  b.m.ball.x = 0; b.m.ball.z = 26; b.m.ball.y = 1.2; b.m.ball.vx = 0; b.m.ball.vz = 2; b.m.ball.vy = 0;
  b.scorer.x = 0; b.scorer.z = 25; b.scorer.state = 'idle'; b.scorer.kickCd = 0;
  b.m.header(b.scorer, b.team);
  let goalB = null;
  for (let i = 0; i < 120 && !goalB; i++) {
    b.m.step(DT, [null, null]);
    goalB = b.m.events.find((e) => e.type === 'goal') || null;
  }
  assert.ok(goalB, 'header goal scored');
  assert.equal(b.m.goalLog[0].assistName, b.passer.name, 'the cross counts as an assist');
  assert.equal(b.team.stats.assists, 1);

  // the rival wins the ball: no assist
  const c = build();
  c.m.pass(c.passer, { target: { mate: c.scorer, x: 0, z: 21 } });
  c.m.winBall(c.m.teams[1].players[3], c.m.teams[1], 0.5);
  assert.equal(c.m.lastPass, null, 'winning the ball clears the pass');
  const goalC = scoreFrom(c.m, c.scorer);
  assert.ok(goalC, 'goal scored after the tackle');
  assert.equal(c.m.goalLog[0].assistName, '', 'no assist after the rival won the ball');
  assert.equal(c.team.stats.assists, 0);

  // a solo goal has no assist
  const d = build();
  const goalD = scoreFrom(d.m, d.scorer);
  assert.ok(goalD, 'solo goal scored');
  assert.equal(d.m.goalLog[0].assistName, '');
  assert.equal(d.team.stats.assists, 0);
});

test('match: a shot that goes wide fires a miss event', () => {
  const m = new Match({ home: 0, away: 1, difficulty: 'pro', seconds: 240, humanTeams: [true, false], rng: () => 1 });
  m.phase = 'play';
  const team = m.teams[0];
  const p = team.players[4];
  p.x = 0; p.z = 4; p.state = 'idle';
  m.carrier = p; m.ball.x = 0; m.ball.z = 4.5; m.ball.y = PITCH.ballR; m.ball.vx = 0; m.ball.vz = 0;
  const gk = m.teams[1].players[0];
  gk.x = 0; gk.z = -33.2;
  for (const o of m.teams[1].players) { if (o.idx !== 0) { o.x = 20; o.z = -20; o.tackleCd = 5; } }
  m.shoot(p, 1, { human: true, aimY: 1 });
  assert.ok(m.shotInFlight, 'a shot is tracked while it flies');
  let miss = null, goal = null;
  for (let i = 0; i < 200 && !miss && !goal; i++) {
    m.step(DT, [null, null]);
    miss = m.events.find((e) => e.type === 'miss') || null;
    goal = m.events.find((e) => e.type === 'goal') || null;
  }
  assert.ok(miss, 'wide shot fires a miss event');
  assert.equal(miss.team, 0);
  assert.equal(goal, null, 'no goal on the wide shot');
  assert.equal(m.phase, 'play');
  assert.equal(m.shotInFlight, null, 'the miss clears the shot');
  assert.equal(m.teams[0].stats.shots, 1);
});

test('match: star player counts goals and assists', () => {
  const star = starPlayer([
    { team: 0, name: 'Ana', assistName: 'Bea' },
    { team: 0, name: 'Ana', assistName: '' },
    { team: 0, name: 'Cara', assistName: 'Bea' },
    { team: 1, name: 'Dina', assistName: '' },
  ], 0);
  assert.equal(star.name, 'Ana');
  assert.equal(star.goals, 2);
  assert.equal(star.assists, 0);
  const helper = starPlayer([
    { team: 0, name: 'Ana', assistName: 'Bea' },
    { team: 0, name: 'Cara', assistName: 'Bea' },
  ], 0);
  assert.equal(helper.name, 'Bea', 'two assists beat one goal');
  assert.equal(helper.goals, 0);
  assert.equal(helper.assists, 2);
  assert.equal(starPlayer([], 0), null);
});

test('input: gamepad polling slows down when no pad is connected', () => {
  assert.equal(PAD_IDLE_MS, 250);
  assert.equal(PAD_POLL_MS, 10);
  assert.equal(padPollDelay(), PAD_IDLE_MS);
  assert.equal(padPollDelay(0), PAD_IDLE_MS);
  assert.equal(padPollDelay(1), PAD_POLL_MS);
  assert.equal(padPollDelay(2), PAD_POLL_MS);
  const mgr = new InputManager();
  assert.equal(mgr._padTimer, undefined, 'no poll timer before attach');
  const origSet = globalThis.setTimeout;
  const origClear = globalThis.clearTimeout;
  let delay = null;
  try {
    globalThis.setTimeout = (fn, ms) => { delay = ms; return 1; };
    globalThis.clearTimeout = () => {};
    mgr._attached = true;
    mgr.schedulePadPoll();
    assert.equal(delay, PAD_IDLE_MS, 'slow poll with no pad');
    mgr.padIds.set(0, 'Xbox Wireless Controller');
    mgr.schedulePadPoll();
    assert.equal(delay, PAD_POLL_MS, 'fast poll with a pad');
  } finally {
    globalThis.setTimeout = origSet;
    globalThis.clearTimeout = origClear;
  }
});

test('audio: goal jingle and new effects run without an audio context', () => {
  assert.deepEqual(GOAL_JINGLE, [72, 76, 79, 84]);
  const a = new GameAudio();
  assert.equal(a.ctx, null);
  assert.doesNotThrow(() => { a.oneTwo(); a.crowdAww(); a.goalJingle(); a.goal(); });
});

test('worker: responses carry security headers and health stays ok', async () => {
  assert.deepEqual(SECURITY_HEADERS, {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  });
  const env = {
    APP_VERSION: '1.23.0',
    ASSETS: {
      async fetch(req) {
        return new Response('<html>ok</html>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' } });
      },
    },
  };
  const health = await worker.fetch(new Request('https://fc-wraith.ezurinho.workers.dev/api/health'), env);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, app: 'fc-wraith', version: '1.23.0' });
  assert.equal(health.headers.get('content-type'), 'application/json');
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) assert.equal(health.headers.get(k), v, `health has ${k}`);
  const bare = await worker.fetch(new Request('https://fc-wraith.ezurinho.workers.dev/api/health'), { ASSETS: env.ASSETS });
  assert.deepEqual(await bare.json(), { ok: true, app: 'fc-wraith', version: 'unknown' }, 'missing APP_VERSION reports unknown');
  const asset = await worker.fetch(new Request('https://fc-wraith.ezurinho.workers.dev/'), env);
  assert.equal(asset.status, 200);
  assert.equal(await asset.text(), '<html>ok</html>');
  assert.equal(asset.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(asset.headers.get('cache-control'), 'public, max-age=60');
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) assert.equal(asset.headers.get(k), v, `asset has ${k}`);
});

test('worker: security headers keep existing values and skip websocket upgrades', async () => {
  const custom = new Response('ok', { status: 200, headers: { 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff' } });
  const res = withSecurityHeaders(custom);
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer', 'existing referrer policy is kept');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('permissions-policy'), SECURITY_HEADERS['permissions-policy'], 'missing headers are added');
  assert.equal(await res.text(), 'ok');
  const upgrade = { status: 101, webSocket: { fake: true } };
  assert.equal(withSecurityHeaders(upgrade), upgrade, 'websocket upgrades pass through untouched');
  assert.equal(withSecurityHeaders(null), null);
});

test('worker: room, leaderboard and websocket routes return JSON with security headers', async () => {
  const calls = [];
  const roomStub = {
    async fetch(url) {
      calls.push('room:' + String(url));
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
    },
  };
  const boardStub = {
    async fetch(url) {
      calls.push('board:' + String(url));
      if (String(url).endsWith('/list')) return new Response(JSON.stringify([{ name: 'EZ', wins: 2, losses: 1 }]), { status: 200, headers: { 'content-type': 'application/json' } });
      return new Response(JSON.stringify([{ name: 'EZ', wins: 3, losses: 1 }]), { status: 200, headers: { 'content-type': 'application/json' } });
    },
  };
  const env = {
    ROOMS: { idFromName: (n) => n, get: () => roomStub },
    BOARD: { idFromName: (n) => n, get: () => boardStub },
    ASSETS: { async fetch() { return new Response('asset', { status: 200 }); } },
  };
  const created = await worker.fetch(new Request('https://fc-wraith.ezurinho.workers.dev/api/room', { method: 'POST' }), env);
  assert.equal(created.status, 200);
  const body = await created.json();
  assert.match(body.code, /^[A-Z0-9]{4}$/);
  assert.equal(created.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(created.headers.get('referrer-policy'), SECURITY_HEADERS['referrer-policy']);
  const list = await worker.fetch(new Request('https://fc-wraith.ezurinho.workers.dev/api/leaderboard'), env);
  assert.deepEqual(await list.json(), [{ name: 'EZ', wins: 2, losses: 1 }]);
  assert.equal(list.headers.get('permissions-policy'), SECURITY_HEADERS['permissions-policy']);
  const posted = await worker.fetch(new Request('https://fc-wraith.ezurinho.workers.dev/api/leaderboard', { method: 'POST', body: '{"winner":"ez"}' }), env);
  assert.deepEqual(await posted.json(), [{ name: 'EZ', wins: 3, losses: 1 }]);
  assert.equal(posted.headers.get('x-content-type-options'), 'nosniff');
  const info = await worker.fetch(new Request('https://fc-wraith.ezurinho.workers.dev/api/room/ab12'), env);
  assert.equal(info.status, 200);
  assert.equal(info.headers.get('referrer-policy'), SECURITY_HEADERS['referrer-policy']);
  assert.ok(calls.includes('room:https://room/init'));
  assert.ok(calls.includes('board:https://board/list'));
});
