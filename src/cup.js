// Cup run: a small knockout cup with 8 clubs (you + 7 rivals). Pure logic, easy to test.
import { CLUBS } from './config.js';

export const CUP_ROUNDS = ['QF', 'SF', 'F'];
export const CUP_ROUND_NAMES = { QF: 'QUARTER FINAL', SF: 'SEMI FINAL', F: 'FINAL' };
export const CUP_ROUND_SHORT = { QF: 'QF', SF: 'SF', F: 'FINAL' };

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

function strength(clubIdx) {
  const r = CLUBS[clubIdx].rating;
  return (r.att + r.mid + r.def) / 3;
}

export function aiScore(a, b, rng = Math.random) {
  const ra = CLUBS[a].rating;
  const rb = CLUBS[b].rating;
  const la = Math.max(0.35, Math.min(3.4, 1.55 + ((ra.att + ra.mid) - (rb.def + rb.mid)) / 26));
  const lb = Math.max(0.35, Math.min(3.4, 1.55 + ((rb.att + rb.mid) - (ra.def + ra.mid)) / 26));
  return [poisson(la, rng), poisson(lb, rng)];
}

export function shootout(a, b, rng = Math.random) {
  const p = 0.5 + (strength(a) - strength(b)) / 220;
  return rng() < Math.max(0.3, Math.min(0.7, p));
}

export function aiWinner(a, b, rng = Math.random) {
  const [sa, sb] = aiScore(a, b, rng);
  if (sa > sb) return a;
  if (sb > sa) return b;
  return shootout(a, b, rng) ? a : b;
}

export function newCup(clubIdx, rng = Math.random) {
  const others = shuffle(CLUBS.map((_, i) => i).filter((i) => i !== clubIdx), rng);
  return {
    club: clubIdx,
    round: 0,
    winners: [clubIdx, ...others.slice(0, 7)],
    alive: true,
    champion: false,
    history: [],
  };
}

export function roundName(cup) { return CUP_ROUND_NAMES[CUP_ROUNDS[cup.round]] || 'FINAL'; }
export function roundShort(cup) { return CUP_ROUND_SHORT[CUP_ROUNDS[cup.round]] || 'FINAL'; }
export function playerOpponent(cup) { return cup.winners[1]; }
export function isFinal(cup) { return cup.round === CUP_ROUNDS.length - 1; }

// Finish the player's match in the current round.
// Returns { cup, outcome, pens, opponent, roundName }.
// outcome: 'win' | 'lose' | 'pens-win' | 'pens-lose' | 'champion'
export function finishRound(cup, playerGoals, oppGoals, rng = Math.random) {
  const opp = cup.winners[1];
  const rn = roundName(cup);
  const next = { ...cup, winners: cup.winners.slice(), history: cup.history.slice() };
  let outcome;
  let playerWon;
  let pens = false;
  if (playerGoals > oppGoals) { playerWon = true; outcome = 'win'; }
  else if (playerGoals < oppGoals) { playerWon = false; outcome = 'lose'; }
  else { pens = true; playerWon = shootout(cup.club, opp, rng); outcome = playerWon ? 'pens-win' : 'pens-lose'; }
  next.history.push({ round: rn, opp, gf: playerGoals, ga: oppGoals, pens, won: playerWon });
  if (!playerWon) {
    next.alive = false;
    return { cup: next, outcome, pens, opponent: opp, roundName: rn };
  }
  if (isFinal(cup)) {
    next.champion = true;
    next.alive = true;
    return { cup: next, outcome: 'champion', pens, opponent: opp, roundName: rn };
  }
  const rest = [];
  for (let i = 2; i < cup.winners.length; i += 2) rest.push(aiWinner(cup.winners[i], cup.winners[i + 1], rng));
  next.winners = [cup.club, ...rest];
  next.round = cup.round + 1;
  return { cup: next, outcome, pens, opponent: opp, roundName: rn };
}

// What the cup screen shows: one row per round.
export function cupPath(cup) {
  const rows = [];
  for (let r = 0; r < CUP_ROUNDS.length; r++) {
    const name = CUP_ROUND_NAMES[CUP_ROUNDS[r]];
    const done = cup.history[r];
    if (done) {
      rows.push({ round: name, short: CUP_ROUND_SHORT[CUP_ROUNDS[r]], opp: done.opp, done: true, won: done.won, gf: done.gf, ga: done.ga, pens: done.pens, next: false });
    } else if (cup.alive && r === cup.round) {
      rows.push({ round: name, short: CUP_ROUND_SHORT[CUP_ROUNDS[r]], opp: cup.winners[1], done: false, won: false, gf: 0, ga: 0, pens: false, next: true });
    } else {
      rows.push({ round: name, short: CUP_ROUND_SHORT[CUP_ROUNDS[r]], opp: -1, done: false, won: false, gf: 0, ga: 0, pens: false, next: false });
    }
  }
  return rows;
}
