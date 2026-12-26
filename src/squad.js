// Squad, player growth, contracts, academy and transfers for the career. Pure logic.
import { CLUBS, ROLES } from './config.js';

export const BASE_BUDGET = 120;

export function baseRating(club, idx) {
  const r = club.rating;
  if (idx === 0 || idx === 1 || idx === 2) return r.def;
  if (idx === 3) return r.mid;
  return r.att;
}

export function wageFor(p) {
  return Math.max(6, Math.round(p.rating * 0.45 + (p.age <= 23 ? 2 : 0)));
}

function makePlayer(name, role, rating, age, rng = Math.random) {
  return {
    name, role, rating, age,
    goals: 0, apps: 0, growth: 0,
    contract: 2 + Math.floor(rng() * 3),
    wage: wageFor({ rating, age }),
    form: 60,
    injury: 0,
    potential: age <= 21 ? Math.min(96, rating + 9) : age <= 24 ? Math.min(94, rating + 5) : Math.min(92, rating + 2),
  };
}

export function newSquad(clubIdx, rng = Math.random) {
  const club = CLUBS[clubIdx];
  return club.players.map((name, i) => {
    const base = baseRating(club, i);
    const age = 19 + Math.floor(rng() * 14);
    const rating = Math.max(45, Math.min(95, base + Math.round((rng() - 0.5) * 4)));
    return makePlayer(name, ROLES[i], rating, age, rng);
  });
}

export function squadRating(squad) {
  if (!squad || !squad.length) return 0;
  return Math.round(squad.reduce((n, p) => n + p.rating, 0) / squad.length);
}

// Rating used on match day: hurt players are replaced by a young kid, and form adds a small edge.
export function effectiveRating(squad) {
  if (!squad || !squad.length) return 0;
  let total = 0;
  for (let i = 0; i < 5; i++) {
    const p = squad[i];
    if (!p || (p.injury || 0) > 0) { total += 62; continue; }
    const formBonus = ((p.form ?? 60) - 60) / 40 * 1.5;
    total += p.rating + formBonus;
  }
  return total / 5;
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
    if (info.training === 'attack' && (p.role === 'FWD' || p.role === 'MID')) delta += 0.2;
    if (info.training === 'defense' && (p.role === 'GK' || p.role === 'DEF')) delta += 0.2;
    if (info.trainingUpgrade) delta += 0.15 * info.trainingUpgrade;
    delta = Math.round(delta * 10) / 10;
    const cap = Math.max(p.potential || 99, p.rating);
    const rating = Math.max(40, Math.min(99, Math.min(cap, Math.round((p.rating + delta) * 10) / 10)));
    let form = (p.form ?? 60) + (goals ? 10 : 0) + ((info.margin || 0) > 0 ? 4 : (info.margin || 0) < 0 ? -5 : 0);
    form = Math.max(20, Math.min(100, Math.round(form)));
    let injury = Math.max(0, (p.injury || 0) - 1);
    if (info.injure && info.injure === p.name) injury = 1;
    const np = {
      ...p, rating, form, injury,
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

function randomName(rng) {
  return `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`;
}

export function makeMarket(squad, rng = Math.random, count = 4) {
  const roles = ['GK', 'DEF', 'DEF', 'MID', 'FWD'];
  const out = [];
  const used = new Set((squad || []).map((p) => p.name));
  let guard = 0;
  while (out.length < count && guard++ < 120) {
    const role = roles[Math.floor(rng() * roles.length)];
    const name = randomName(rng);
    if (used.has(name)) continue;
    used.add(name);
    const age = 18 + Math.floor(rng() * 15);
    const base = 68 + Math.floor(rng() * 18);
    const rating = Math.max(60, Math.min(93, base + (age <= 22 ? 2 : age >= 31 ? -3 : 0)));
    const p = makePlayer(name, role, rating, age, rng);
    out.push({ id: out.length, ...p, price: playerValue(p) });
  }
  return out;
}

// Sign a market player: he takes the place of the weakest player in the same role.
export function signPlayer(squad, offer, budget, rng = Math.random) {
  if (!offer || budget < offer.price) return null;
  let idx = -1;
  for (let i = 0; i < squad.length; i++) {
    if (squad[i].role !== offer.role) continue;
    if (idx === -1 || squad[i].rating < squad[idx].rating) idx = i;
  }
  if (idx === -1) return null;
  const sold = squad[idx];
  const next = squad.slice();
  next[idx] = makePlayer(offer.name, offer.role, offer.rating, offer.age, rng);
  return { squad: next, budget: budget - offer.price, sold, signed: next[idx] };
}

// Sell a squad player: an academy kid takes his place and the club gets money.
export function sellPlayer(squad, idx, rng = Math.random) {
  if (idx < 0 || idx >= squad.length) return null;
  const p = squad[idx];
  const fee = Math.max(5, Math.round(playerValue(p) * 0.6));
  const name = randomName(rng);
  const rating = Math.max(48, Math.round(p.rating - 9 - rng() * 5));
  const kid = makePlayer(name, p.role, rating, 18, rng);
  kid.potential = Math.min(95, rating + 14 + Math.floor(rng() * 8));
  const next = squad.slice();
  next[idx] = kid;
  return { squad: next, budget: fee, sold: p, signed: kid, fee };
}

// Academy kid: cheap, young and full of room to grow.
export function makeProspect(rng = Math.random, role = null) {
  const r = role || ROLES[Math.floor(rng() * 5)];
  const name = randomName(rng);
  const age = 16 + Math.floor(rng() * 4);
  const rating = 56 + Math.floor(rng() * 11);
  const potential = Math.min(95, rating + 14 + Math.floor(rng() * 12));
  const price = Math.round(14 + (rating - 56) * 1.6 + (potential - rating) * 0.4);
  return { name, role: r, age, rating, potential, price };
}

export function makeAcademy(rng = Math.random, count = 2) {
  const out = [];
  const used = new Set();
  let guard = 0;
  while (out.length < count && guard++ < 40) {
    const p = makeProspect(rng);
    if (used.has(p.name)) continue;
    used.add(p.name);
    out.push({ ...p, id: `a${out.length}-${Math.floor(rng() * 1e6)}` });
  }
  return out;
}

// Other clubs ask for your players at the end of the season.
export function makeOffers(squad, rng = Math.random, count = 1) {
  const out = [];
  const used = new Set();
  let guard = 0;
  while (out.length < count && guard++ < 40) {
    const idx = Math.floor(rng() * squad.length);
    if (used.has(idx)) continue;
    used.add(idx);
    const p = squad[idx];
    const clubIdx = Math.floor(rng() * CLUBS.length);
    const fee = Math.round(playerValue(p) * (1.05 + rng() * 0.45));
    out.push({ id: `o${idx}-${Math.floor(rng() * 1e6)}`, idx, name: p.name, role: p.role, rating: p.rating, clubIdx, fee });
  }
  return out;
}
