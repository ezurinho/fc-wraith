// World Cup: 8 national teams, 3 knockout rounds. Pure logic, storage is passed in.
export const WORLD_KEY = 'fcw_world_v1';
export const WORLD_ROUNDS = ['QF', 'SF', 'F'];
export const WORLD_ROUND_NAMES = { QF: 'QUARTER FINAL', SF: 'SEMI FINAL', F: 'FINAL' };
export const WORLD_ROUND_SHORT = { QF: 'QF', SF: 'SF', F: 'FINAL' };

// Nations use the same shape as clubs so the match and the stadium can use them.
export { NATIONS } from './nations.js';
import { NATIONS } from './nations.js';

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

function poisson(lambda, rng) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do { k++; p *= rng(); } while (p > L);
  return k - 1;
}

function strength(idx) {
  const r = NATIONS[idx].rating;
  return (r.att + r.mid + r.def) / 3;
}

export function nationAiScore(a, b, rng = Math.random) {
  const ra = NATIONS[a].rating;
  const rb = NATIONS[b].rating;
  const la = Math.max(0.35, Math.min(3.4, 1.55 + ((ra.att + ra.mid) - (rb.def + rb.mid)) / 26));
  const lb = Math.max(0.35, Math.min(3.4, 1.55 + ((rb.att + rb.mid) - (ra.def + ra.mid)) / 26));
  return [poisson(la, rng), poisson(lb, rng)];
}

export function nationShootout(a, b, rng = Math.random) {
  const p = 0.5 + (strength(a) - strength(b)) / 220;
  return rng() < Math.max(0.3, Math.min(0.7, p));
}

function nationAiWinner(a, b, rng = Math.random) {
  const [sa, sb] = nationAiScore(a, b, rng);
  if (sa > sb) return a;
  if (sb > sa) return b;
  return nationShootout(a, b, rng) ? a : b;
}

export function newWorld(nationIdx, rng = Math.random) {
  const idx = Number.isInteger(nationIdx) && nationIdx >= 0 && nationIdx < NATIONS.length ? nationIdx : 0;
  const others = shuffle(NATIONS.map((_, i) => i).filter((i) => i !== idx), rng);
  return {
    nation: idx,
    round: 0,
    winners: [idx, ...others.slice(0, 7)],
    alive: true,
    champion: false,
    history: [],
  };
}

export function worldRoundName(world) { return WORLD_ROUND_NAMES[WORLD_ROUNDS[world.round]] || 'FINAL'; }
export function worldRoundShort(world) { return WORLD_ROUND_SHORT[WORLD_ROUNDS[world.round]] || 'FINAL'; }
export function worldOpponent(world) { return world.winners[1]; }
export function worldIsFinal(world) { return world.round === WORLD_ROUNDS.length - 1; }

// Finish the player's match in the current round.
// outcome: 'win' | 'lose' | 'pens-win' | 'pens-lose' | 'champion'
export function finishWorldRound(world, playerGoals, oppGoals, rng = Math.random) {
  const opp = world.winners[1];
  const rn = worldRoundName(world);
  const next = { ...world, winners: world.winners.slice(), history: world.history.slice() };
  let outcome;
  let playerWon;
  let pens = false;
  if (playerGoals > oppGoals) { playerWon = true; outcome = 'win'; }
  else if (playerGoals < oppGoals) { playerWon = false; outcome = 'lose'; }
  else { pens = true; playerWon = nationShootout(world.nation, opp, rng); outcome = playerWon ? 'pens-win' : 'pens-lose'; }
  next.history.push({ round: rn, opp, gf: playerGoals, ga: oppGoals, pens, won: playerWon });
  if (!playerWon) {
    next.alive = false;
    return { world: next, outcome, pens, opponent: opp, roundName: rn };
  }
  if (worldIsFinal(world)) {
    next.champion = true;
    next.alive = true;
    return { world: next, outcome: 'champion', pens, opponent: opp, roundName: rn };
  }
  const rest = [];
  for (let i = 2; i < world.winners.length; i += 2) rest.push(nationAiWinner(world.winners[i], world.winners[i + 1], rng));
  next.winners = [world.nation, ...rest];
  next.round = world.round + 1;
  return { world: next, outcome, pens, opponent: opp, roundName: rn };
}

export function worldPath(world) {
  const rows = [];
  for (let r = 0; r < WORLD_ROUNDS.length; r++) {
    const name = WORLD_ROUND_NAMES[WORLD_ROUNDS[r]];
    const done = world.history[r];
    if (done) {
      rows.push({ round: name, short: WORLD_ROUND_SHORT[WORLD_ROUNDS[r]], opp: done.opp, done: true, won: done.won, gf: done.gf, ga: done.ga, pens: done.pens, next: false });
    } else if (world.alive && r === world.round) {
      rows.push({ round: name, short: WORLD_ROUND_SHORT[WORLD_ROUNDS[r]], opp: world.winners[1], done: false, won: false, gf: 0, ga: 0, pens: false, next: true });
    } else {
      rows.push({ round: name, short: WORLD_ROUND_SHORT[WORLD_ROUNDS[r]], opp: -1, done: false, won: false, gf: 0, ga: 0, pens: false, next: false });
    }
  }
  return rows;
}

export function loadWorld(storage) {
  try {
    const raw = storage && storage.getItem(WORLD_KEY);
    if (!raw) return null;
    const w = JSON.parse(raw);
    if (!w || !Number.isInteger(w.nation) || w.nation < 0 || w.nation >= NATIONS.length) return null;
    if (!Array.isArray(w.winners) || w.winners.length < 2 || !Array.isArray(w.history)) return null;
    return {
      nation: w.nation,
      round: Number.isInteger(w.round) ? Math.max(0, Math.min(WORLD_ROUNDS.length - 1, w.round)) : 0,
      winners: w.winners.filter((i) => Number.isInteger(i) && i >= 0 && i < NATIONS.length),
      alive: !!w.alive,
      champion: !!w.champion,
      history: w.history,
    };
  } catch (e) {
    return null;
  }
}

export function saveWorld(world, storage) {
  try {
    if (!storage) return;
    if (!world) storage.removeItem(WORLD_KEY);
    else storage.setItem(WORLD_KEY, JSON.stringify(world));
  } catch (e) { /* ignore */ }
}
