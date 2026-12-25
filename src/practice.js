// Practice modes: penalty shootout and free kick practice. Pure logic, no rendering.
import { PITCH } from './config.js';

export const PENALTY_ROUNDS = 5;

export function newShootout() {
  return {
    round: 0, turn: 0, score: [0, 0], kicks: [[], []],
    sudden: false, done: false, winner: -1,
  };
}

// Returns 0 if the player wins, 1 if the rival wins, -1 if the shootout goes on.
export function penaltyDecided(pen) {
  const k0 = pen.kicks[0].length;
  const k1 = pen.kicks[1].length;
  const s0 = pen.score[0];
  const s1 = pen.score[1];
  if (k0 < PENALTY_ROUNDS || k1 < PENALTY_ROUNDS) {
    const rem0 = Math.max(0, PENALTY_ROUNDS - k0);
    const rem1 = Math.max(0, PENALTY_ROUNDS - k1);
    if (s0 > s1 + rem1) return 0;
    if (s1 > s0 + rem0) return 1;
    return -1;
  }
  if (k0 === k1 && s0 !== s1) return s0 > s1 ? 0 : 1;
  return -1;
}

export function penaltyKickNumber(pen) {
  return Math.min(PENALTY_ROUNDS, Math.max(pen.kicks[0].length, pen.kicks[1].length) + 1);
}

export function pickFreeKickSpot(rng = Math.random) {
  const dist = 18 + rng() * 6;
  const x = (rng() * 2 - 1) * 12;
  return { x, z: PITCH.halfL - dist };
}

export function newFreeKickPractice(rng = Math.random) {
  return { goals: 0, shots: 0, spot: pickFreeKickSpot(rng), phase: 'ready', timer: 0, result: '' };
}

export function freeKickResult(fk, result) {
  return {
    ...fk,
    shots: fk.shots + 1,
    goals: fk.goals + (result === 'goal' ? 1 : 0),
    result,
    phase: 'result',
    timer: 1.5,
  };
}
