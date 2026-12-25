// Squad, player growth and transfers for the league season. Pure logic.
import { CLUBS, ROLES } from './config.js';

export const BASE_BUDGET = 120;

export function baseRating(club, idx) {
  const r = club.rating;
  if (idx === 0 || idx === 1 || idx === 2) return r.def;
  if (idx === 3) return r.mid;
  return r.att;
}

export function newSquad(clubIdx, rng = Math.random) {
  const club = CLUBS[clubIdx];
  return club.players.map((name, i) => {
    const base = baseRating(club, i);
    const age = 19 + Math.floor(rng() * 14);
    const rating = Math.max(45, Math.min(95, base + Math.round((rng() - 0.5) * 4)));
    return { name, role: ROLES[i], rating, age, goals: 0, apps: 0, growth: 0 };
  });
}

export function squadRating(squad) {
  if (!squad || !squad.length) return 0;
  return Math.round(squad.reduce((n, p) => n + p.rating, 0) / squad.length);
}

export function clubBaseRating(clubIdx) {
  const r = CLUBS[clubIdx].rating;
  return (r.att + r.mid + r.def) / 3;
}

// Growth after one match: young players grow faster, scorers grow more, older players slow down.
export function growSquad(squad, info = {}, rng = Math.random) {
  const goalsByName = {};
  for (const s of info.scorers || []) goalsByName[s.name] = (goalsByName[s.name] || 0) + (s.goals || 0);
  const out = [];
  const gains = [];
  for (const p of squad) {
    const goals = goalsByName[p.name] || 0;
    let delta = 0;
    if (p.age <= 22) delta += 0.5 + rng() * 0.5;
    else if (p.age <= 27) delta += 0.25 + rng() * 0.35;
    else if (p.age <= 30) delta += 0.1 + rng() * 0.2;
    else delta += -0.1 + rng() * 0.25;
    delta += goals * 0.45;
    if ((info.margin || 0) > 0) delta += 0.1;
    delta = Math.round(delta * 10) / 10;
    const rating = Math.max(40, Math.min(99, Math.round((p.rating + delta) * 10) / 10));
    const np = {
      ...p, rating,
      goals: p.goals + goals,
      apps: p.apps + 1,
      growth: Math.round(((p.growth || 0) + (rating - p.rating)) * 10) / 10,
    };
    out.push(np);
    if (rating > p.rating) gains.push({ name: p.name, delta: Math.round((rating - p.rating) * 10) / 10, rating });
  }
  return { squad: out, gains };
}

export function playerValue(p) {
  const ageMul = p.age <= 23 ? 1.25 : p.age <= 28 ? 1.0 : p.age <= 31 ? 0.75 : 0.5;
  return Math.max(8, Math.round(((p.rating - 55) * 2.2 + 8) * ageMul));
}

export function prizeMoney(position, outcome) {
  const table = [90, 65, 50, 38, 28, 18];
  let money = table[Math.max(0, Math.min(5, position))] ?? 20;
  if (outcome === 'champion') money += 35;
  return money;
}

const FIRST = ['Ace', 'Milo', 'Kai', 'Rory', 'Jude', 'Eli', 'Finn', 'Cole', 'Otis', 'Dax', 'Nils', 'Ivo', 'Theo', 'Hugo', 'Remy', 'Tate', 'Sven', 'Bram', 'Lars', 'Noel', 'Ari', 'Sami', 'Leo', 'Mack', 'Zed', 'Juno', 'Rook', 'Nox'];
const LAST = ['Vale', 'Mercer', 'Hale', 'Pike', 'Vanta', 'Crane', 'Rowen', 'Bell', 'Shore', 'Marlow', 'Frost', 'Alder', 'Kole', 'Vint', 'Berg', 'Sol', 'Luz', 'Rey', 'Mar', 'Cielo', 'Clair', 'Rue', 'Lune', 'Vin', 'Fleur', 'Moss', 'Ash', 'Glen', 'Fern', 'Thorn', 'Stone', 'Redd', 'Forge', 'Iron', 'Flint', 'Reef', 'Tide', 'Cove', 'Blue', 'Wave', 'Hill', 'Gold', 'Sun', 'Crest', 'Dawn', 'Gale', 'Bolt', 'Cloud', 'Rain', 'Thunder', 'Park', 'Old', 'Arch', 'Gate', 'Kingsley', 'Crown', 'Reign', 'Throne', 'Monarch'];

export function makeMarket(squad, rng = Math.random, count = 4) {
  const roles = ['GK', 'DEF', 'DEF', 'MID', 'FWD'];
  const out = [];
  const used = new Set((squad || []).map((p) => p.name));
  let guard = 0;
  while (out.length < count && guard++ < 120) {
    const role = roles[Math.floor(rng() * roles.length)];
    const name = `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`;
    if (used.has(name)) continue;
    used.add(name);
    const age = 18 + Math.floor(rng() * 15);
    const base = 68 + Math.floor(rng() * 18);
    const rating = Math.max(60, Math.min(93, base + (age <= 22 ? 2 : age >= 31 ? -3 : 0)));
    const p = { name, role, rating, age, goals: 0, apps: 0, growth: 0 };
    out.push({ id: out.length, ...p, price: playerValue(p) });
  }
  return out;
}

// Sign a market player: he takes the place of the weakest player in the same role.
export function signPlayer(squad, offer, budget) {
  if (!offer || budget < offer.price) return null;
  let idx = -1;
  for (let i = 0; i < squad.length; i++) {
    if (squad[i].role !== offer.role) continue;
    if (idx === -1 || squad[i].rating < squad[idx].rating) idx = i;
  }
  if (idx === -1) return null;
  const sold = squad[idx];
  const next = squad.slice();
  next[idx] = { name: offer.name, role: offer.role, rating: offer.rating, age: offer.age, goals: 0, apps: 0, growth: 0 };
  return { squad: next, budget: budget - offer.price, sold, signed: next[idx] };
}

// Sell a squad player: an academy kid takes his place and the club gets money.
export function sellPlayer(squad, idx, rng = Math.random) {
  if (idx < 0 || idx >= squad.length) return null;
  const p = squad[idx];
  const fee = Math.max(5, Math.round(playerValue(p) * 0.6));
  const name = `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`;
  const rating = Math.max(48, Math.round(p.rating - 9 - rng() * 5));
  const kid = { name, role: p.role, rating, age: 18, goals: 0, apps: 0, growth: 0 };
  const next = squad.slice();
  next[idx] = kid;
  return { squad: next, budget: fee, sold: p, signed: kid, fee };
}
