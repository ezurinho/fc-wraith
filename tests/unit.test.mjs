// Unit tests for physics, match rules, AI and input mapping. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { PITCH, PHYS, CLUBS, DIFFICULTY, LENGTHS, FORMATION, LEAGUES, VERSION } from '../src/config.js';
import { createBall, stepBall } from '../src/physics.js';
import { Match } from '../src/match.js';
import { InputManager, padKind, GLYPHS, emptyState, clearEdges } from '../src/input.js';
import { makeRng, formatClock, pointSegment, angleDiff } from '../src/utils.js';
import { newCup, finishRound, playerOpponent, roundName, cupPath, aiWinner, aiScore, shootout } from '../src/cup.js';
import { emptyCareer, recordMatch, recordCupStart, loadCareer, saveCareer, scorersFromLog, CAREER_KEY } from '../src/career.js';
import { newSeason, finishSeasonRound, playerFixture, startNextSeason, sortTable, saveSeason, loadSeason, seasonTeams } from '../src/season.js';

const DT = 1 / 60;

function run(match, seconds, inputs = [null, null], onStep = null) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) {
    match.step(DT, inputs);
    if (onStep) onStep(match, i);
  }
}

test('config: clubs, leagues, difficulty and lengths are complete', () => {
  assert.equal(CLUBS.length, 12);
  const ids = new Set(CLUBS.map((c) => c.id));
  assert.equal(ids.size, 12);
  for (const c of CLUBS) {
    assert.match(c.colors.primary, /^#[0-9a-f]{6}$/i);
    assert.equal(c.players.length, 5);
    assert.ok(c.rating.att > 50 && c.rating.def > 50);
    assert.ok(LEAGUES.some((l) => l.id === c.league), 'club has a league');
  }
  for (const l of LEAGUES) assert.equal(CLUBS.filter((c) => c.league === l.id).length, 6, 'six clubs per league');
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
  let c = emptyCareer();
  c = recordMatch(c, { mode: 'solo', clubIdx: 0, oppIdx: 1, gf: 3, ga: 1, scorers: [{ name: 'Zed Vanta', goals: 2 }, { name: 'Juno Pike', goals: 1 }] });
  assert.equal(c.matches, 1);
  assert.equal(c.wins, 1);
  assert.equal(c.goalsFor, 3);
  assert.equal(c.goalsAgainst, 1);
  assert.equal(c.bestWin, 2);
  assert.equal(c.bestWinText, 'WRAITH 3-1 HARBOR');
  assert.equal(c.topScorer.name, 'Zed Vanta');
  assert.equal(c.topScorer.goals, 2);
  assert.equal(c.clubs.wraith.played, 1);
  assert.equal(c.clubs.wraith.wins, 1);
  assert.equal(c.recent.length, 1);
  c = recordMatch(c, { mode: 'solo', clubIdx: 0, oppIdx: 2, gf: 0, ga: 0, scorers: [] });
  assert.equal(c.draws, 1);
  assert.equal(c.cleanSheets, 1);
  assert.equal(c.bestWin, 2);
  c = recordMatch(c, { mode: 'solo', clubIdx: 0, oppIdx: 3, gf: 1, ga: 4, scorers: [{ name: 'Zed Vanta', goals: 1 }] });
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
  c = recordMatch(c, { mode: 'cup', clubIdx: 4, oppIdx: 5, gf: 2, ga: 1, scorers: [{ name: 'Ari Fleur', goals: 2 }], cup: 'champion' });
  assert.equal(c.cups, 1);
  saveCareer(c, st);
  const back = loadCareer(st);
  assert.equal(back.matches, 1);
  assert.equal(back.cups, 1);
  assert.equal(back.cupRuns, 1);
  assert.equal(back.topScorer.name, 'Ari Fleur');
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


test('season: six clubs, five rounds, every club plays once per round', () => {
  const s = newSeason(0, 'night', makeRng(61));
  assert.equal(s.teams.length, 6);
  assert.equal(s.fixtures.length, 5);
  assert.ok(s.teams.includes(0));
  for (const round of s.fixtures) {
    assert.equal(round.length, 3);
    const seen = new Set();
    for (const [a, b] of round) { seen.add(a); seen.add(b); }
    assert.equal(seen.size, 6, 'every club plays once per round');
  }
  const pairs = new Set();
  for (const round of s.fixtures) for (const [a, b] of round) pairs.add([Math.min(a, b), Math.max(a, b)].join('-'));
  assert.equal(pairs.size, 15, 'every pair meets once');
  assert.equal(s.table.length, 6);
  assert.ok(playerFixture(s));
});

test('season: finishSeasonRound updates the table and simulates the other matches', () => {
  const s = newSeason(0, 'night', makeRng(62));
  const fx = playerFixture(s);
  const res = finishSeasonRound(s, 3, 1, makeRng(63));
  const row = res.season.table.find((r) => r.club === 0);
  assert.equal(row.played, 1);
  assert.equal(row.w, 1);
  assert.equal(row.pts, 3);
  assert.equal(row.gf, 3);
  assert.equal(row.ga, 1);
  const played = res.season.table.reduce((n, r) => n + r.played, 0);
  assert.equal(played, 6, 'all three matches counted');
  assert.equal(res.season.round, 1);
  assert.equal(res.season.results.length, 1);
  assert.equal(res.season.results[0].opp, fx.opp);
  assert.equal(sortTable(res.season.table).length, 6);
});

test('season: win the Dawn League, go up to the Night League', () => {
  let s = newSeason(6, 'dawn', makeRng(64));
  assert.equal(s.division, 'dawn');
  let res;
  for (let i = 0; i < 5; i++) { res = finishSeasonRound(s, 4, 0, makeRng(65 + i)); s = res.season; }
  assert.equal(s.done, true);
  assert.equal(res.outcome, 'champion');
  assert.equal(s.position, 0);
  assert.equal(s.nextDivision, 'night');
  assert.equal(s.titles, 1);
  const next = startNextSeason(s, makeRng(70));
  assert.equal(next.division, 'night');
  assert.equal(next.seasonNo, 2);
  assert.equal(next.teams.length, 6);
  assert.ok(next.teams.includes(6));
  assert.equal(next.titles, 1);
  assert.equal(next.history.length, 1);
});

test('season: last place in the Night League sends you down', () => {
  let s = newSeason(0, 'night', makeRng(71));
  let res;
  for (let i = 0; i < 5; i++) { res = finishSeasonRound(s, 0, 5, makeRng(72 + i)); s = res.season; }
  assert.equal(s.done, true);
  assert.equal(res.outcome, 'relegated');
  assert.equal(s.position, 5);
  assert.equal(s.nextDivision, 'dawn');
  const next = startNextSeason(s, makeRng(80));
  assert.equal(next.division, 'dawn');
  assert.equal(next.teams.length, 6);
  assert.ok(next.teams.includes(0));
});

test('season: a club from another league takes a place in the division', () => {
  const teams = seasonTeams(0, 'dawn');
  assert.equal(teams.length, 6);
  assert.ok(teams.includes(0));
  assert.equal(teams.filter((i) => CLUBS[i].league === 'dawn').length, 5);
});

test('season: save and load keeps the season', () => {
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  let s = newSeason(2, 'night', makeRng(81));
  s = finishSeasonRound(s, 2, 1, makeRng(82)).season;
  saveSeason(s, storage);
  const loaded = loadSeason(storage);
  assert.equal(loaded.club, 2);
  assert.equal(loaded.round, 1);
  assert.equal(loaded.table.length, 6);
  saveSeason(null, storage);
  assert.equal(loadSeason(storage), null);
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
  assert.ok(['corner', 'slide', 'group', 'jump'].includes(m.celebration));
  m.celebration = 'slide';
  m.phaseTime = 0;
  for (let i = 0; i < 120; i++) m.step(DT, [null, null]);
  assert.equal(m.goalScorer.state, 'knees', 'striker slides on his knees');
});
