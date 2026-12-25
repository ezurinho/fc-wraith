// Ultimate Team: packs, cards, chemistry and coins. Pure logic; storage is passed in.
import { CLUBS, ROLES } from './config.js';
import { baseRating } from './squad.js';

export const UT_KEY = 'fcw_ut_v1';

export const PACKS = [
  { id: 'bronze', name: 'BRONZE PACK', price: 100, count: 3, min: 60, max: 73, blurb: '3 bronze cards. Cheap and quick.' },
  { id: 'silver', name: 'SILVER PACK', price: 250, count: 3, min: 68, max: 81, blurb: '3 silver cards. A good step up.' },
  { id: 'gold', name: 'GOLD PACK', price: 600, count: 3, min: 78, max: 94, blurb: '3 gold cards. Stars are inside.' },
];

export const SELL_PRICE = { bronze: 15, silver: 40, gold: 120 };

const FIRST = ['Ace', 'Milo', 'Kai', 'Rory', 'Jude', 'Eli', 'Finn', 'Cole', 'Otis', 'Dax', 'Nils', 'Ivo', 'Theo', 'Hugo', 'Remy', 'Tate', 'Sven', 'Bram', 'Lars', 'Noel', 'Ari', 'Sami', 'Leo', 'Mack', 'Zed', 'Juno', 'Rook', 'Nox'];
const LAST = ['Vale', 'Mercer', 'Hale', 'Pike', 'Vanta', 'Crane', 'Rowen', 'Bell', 'Shore', 'Marlow', 'Frost', 'Alder', 'Kole', 'Vint', 'Berg', 'Sol', 'Luz', 'Rey', 'Mar', 'Cielo', 'Clair', 'Rue', 'Lune', 'Vin', 'Fleur', 'Moss', 'Ash', 'Glen', 'Fern', 'Thorn', 'Stone', 'Redd', 'Forge', 'Iron', 'Flint', 'Reef', 'Tide', 'Cove', 'Blue', 'Wave', 'Hill', 'Gold', 'Sun', 'Crest', 'Dawn', 'Gale', 'Bolt', 'Cloud', 'Rain', 'Thunder', 'Park', 'Old', 'Arch', 'Gate'];

export function tierOf(rating) {
  return rating >= 80 ? 'gold' : rating >= 70 ? 'silver' : 'bronze';
}

function statsFor(role, rating) {
  const clamp = (v) => Math.max(30, Math.min(99, Math.round(v)));
  return {
    pace: clamp(rating + (role === 'FWD' ? 5 : role === 'DEF' ? -2 : role === 'GK' ? -8 : 1)),
    shoot: clamp(rating + (role === 'FWD' ? 6 : role === 'MID' ? 1 : role === 'DEF' ? -10 : -25)),
    pass: clamp(rating + (role === 'MID' ? 5 : role === 'FWD' ? 0 : role === 'DEF' ? -4 : -12)),
    def: clamp(rating + (role === 'DEF' ? 6 : role === 'GK' ? 8 : role === 'MID' ? -2 : -20)),
    phy: clamp(rating + (role === 'DEF' ? 4 : role === 'GK' ? 3 : 0)),
  };
}

let CARD_CACHE = null;

// All cards in the game: 5 stars and 5 squad players for every club.
export function allCards() {
  if (CARD_CACHE) return CARD_CACHE;
  const out = [];
  CLUBS.forEach((club, ci) => {
    club.players.forEach((name, pi) => {
      const role = ROLES[pi];
      const base = baseRating(club, pi);
      const off = [-1, 1, 0, 2, -1][pi] + (ci % 3) - 1;
      const rating = Math.max(60, Math.min(94, Math.round(base + off)));
      out.push({ id: `${ci}-${pi}`, name, role, club: ci, nation: club.city, rating, tier: tierOf(rating), ...statsFor(role, rating) });
    });
    for (let pi = 0; pi < 5; pi++) {
      const role = ROLES[pi];
      const name = `${FIRST[(ci * 5 + pi * 3) % FIRST.length]} ${LAST[(ci * 7 + pi * 5) % LAST.length]}`;
      const rating = 60 + ((ci * 3 + pi * 4) % 18);
      out.push({ id: `${ci}-r${pi}`, name, role, club: ci, nation: club.city, rating, tier: tierOf(rating), ...statsFor(role, rating) });
    }
  });
  CARD_CACHE = out;
  return out;
}

export function getCard(id) {
  return allCards().find((c) => c.id === id) || null;
}

export function newUltimate() {
  const starter = [0, 1, 2, 3, 4].map((pi) => `0-${pi}`);
  return { coins: 500, cards: starter.slice(), squad: starter.slice(), packs: 0, wins: 0, matches: 0, best: 0 };
}

export function loadUltimate(storage) {
  try {
    const raw = storage && storage.getItem(UT_KEY);
    if (!raw) return newUltimate();
    const data = JSON.parse(raw);
    const base = newUltimate();
    const cards = Array.isArray(data.cards) ? data.cards.filter((id) => getCard(id)) : [];
    if (!cards.length) return base;
    const squad = Array.isArray(data.squad) ? data.squad.slice(0, 5) : [];
    const st = {
      coins: Number.isFinite(data.coins) ? Math.max(0, Math.round(data.coins)) : base.coins,
      cards: Array.from(new Set(cards)),
      squad,
      packs: Number.isFinite(data.packs) ? data.packs : 0,
      wins: Number.isFinite(data.wins) ? data.wins : 0,
      matches: Number.isFinite(data.matches) ? data.matches : 0,
      best: Number.isFinite(data.best) ? data.best : 0,
    };
    for (let i = 0; i < 5; i++) {
      const c = getCard(st.squad[i]);
      if (!c || !st.cards.includes(c.id) || c.role !== ROLES[i]) st.squad[i] = null;
    }
    if (st.squad.some((x) => !x)) st.squad = autoFill(st).squad;
    return st;
  } catch (e) {
    return newUltimate();
  }
}

export function saveUltimate(state, storage) {
  try { if (storage) storage.setItem(UT_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

export function packById(id) {
  return PACKS.find((p) => p.id === id) || null;
}

function drawCards(pack, rng) {
  const pool = allCards().filter((c) => c.rating >= pack.min && c.rating <= pack.max);
  const picked = [];
  const used = new Set();
  let guard = 0;
  while (picked.length < pack.count && guard++ < 400) {
    const c = pool[Math.floor(rng() * pool.length)];
    if (!c || used.has(c.id)) continue;
    used.add(c.id);
    picked.push(c);
  }
  return picked;
}

// Open a pack. Returns { state, cards, fresh } or null when there are not enough coins.
export function openPack(state, packId, rng = Math.random) {
  const pack = packById(packId);
  if (!pack || state.coins < pack.price) return null;
  const drawn = drawCards(pack, rng);
  if (!drawn.length) return null;
  const owned = new Set(state.cards);
  const fresh = drawn.map((c) => !owned.has(c.id));
  for (const c of drawn) owned.add(c.id);
  return {
    state: { ...state, coins: state.coins - pack.price, cards: Array.from(owned), packs: (state.packs || 0) + 1 },
    cards: drawn,
    fresh,
  };
}

// Put a card in a squad slot. The role must fit. Returns the new state or null.
export function setSquadSlot(state, slot, cardId) {
  if (slot < 0 || slot > 4) return null;
  const card = getCard(cardId);
  if (!card || !state.cards.includes(cardId)) return null;
  if (card.role !== ROLES[slot]) return null;
  if (state.squad[slot] === cardId) return state;
  const squad = state.squad.slice();
  const other = squad.indexOf(cardId);
  if (other >= 0) {
    if (ROLES[other] !== ROLES[slot]) return null;
    squad[other] = squad[slot];
  }
  squad[slot] = cardId;
  return { ...state, squad };
}

export function autoFill(state) {
  const squad = [null, null, null, null, null];
  const used = new Set();
  for (let i = 0; i < 5; i++) {
    let best = null;
    for (const id of state.cards) {
      if (used.has(id)) continue;
      const c = getCard(id);
      if (!c || c.role !== ROLES[i]) continue;
      if (!best || c.rating > best.rating) best = c;
    }
    if (best) { squad[i] = best.id; used.add(best.id); }
  }
  return { ...state, squad };
}

export function squadCards(state) {
  return (state.squad || []).map((id) => getCard(id));
}

export function teamRating(state) {
  const cards = squadCards(state).filter(Boolean);
  if (!cards.length) return 0;
  return Math.round(cards.reduce((n, c) => n + c.rating, 0) / cards.length);
}

// Links between neighbours in the squad: same club is strong, same league and same city help.
export function chemistry(state) {
  const cards = squadCards(state);
  let total = 0;
  for (let i = 0; i < 4; i++) {
    const a = cards[i], b = cards[i + 1];
    if (!a || !b) continue;
    let link = 0;
    if (a.club === b.club) link += 3;
    if (CLUBS[a.club].league === CLUBS[b.club].league) link += 1;
    if (a.nation === b.nation) link += 1;
    total += Math.min(4, link);
  }
  return Math.round((total / 16) * 100);
}

// Small speed and accuracy boost for Ultimate Team matches.
export function utBoost(state) {
  const rating = teamRating(state);
  const chem = chemistry(state);
  return Math.max(-0.04, Math.min(0.08, (rating - 78) * 0.004 + (chem / 100) * 0.03));
}

// Coins for one finished match.
export function utReward(gf, ga) {
  if (gf > ga) return 90 + gf * 10;
  if (gf === ga) return 45 + gf * 5;
  return 20 + gf * 5;
}

export function recordUtMatch(state, gf, ga) {
  const coins = utReward(gf, ga);
  return {
    state: {
      ...state,
      coins: state.coins + coins,
      matches: (state.matches || 0) + 1,
      wins: (state.wins || 0) + (gf > ga ? 1 : 0),
      best: Math.max(state.best || 0, gf - ga),
    },
    coins,
    win: gf > ga,
  };
}

export function sellCard(state, cardId) {
  if (!state.cards.includes(cardId) || state.squad.includes(cardId)) return null;
  const card = getCard(cardId);
  if (!card) return null;
  const coins = SELL_PRICE[card.tier] || 15;
  return {
    state: { ...state, coins: state.coins + coins, cards: state.cards.filter((id) => id !== cardId) },
    coins,
  };
}

export function ownedCards(state) {
  return state.cards.map(getCard).filter(Boolean).sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));
}
