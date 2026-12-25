// League season: 6 clubs, 5 rounds, a table, promotion and relegation. Pure logic.
import { CLUBS } from './config.js';
import { aiScore } from './cup.js';
import { newSquad, growSquad, makeMarket, signPlayer, sellPlayer, prizeMoney, squadRating, clubBaseRating, BASE_BUDGET } from './squad.js';

export const SEASON_KEY = 'fcw_season_v1';
export const SEASON_ROUNDS = 5;

export const DIVISIONS = [
  { id: 'night', name: 'NIGHT LEAGUE', tier: 1, blurb: 'The top league. Finish last and you go down.' },
  { id: 'dawn', name: 'DAWN LEAGUE', tier: 2, blurb: 'The second league. Win it and you go up.' },
];

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

function strength(i) {
  const r = CLUBS[i].rating;
  return r.att + r.mid + r.def;
}

export function divisionClubs(division) {
  return CLUBS.map((c, i) => i).filter((i) => CLUBS[i].league === division);
}

// Six clubs for a season: the player's club plus five from the division.
// If the player's club is not from this division, it takes the place of the
// weakest club in the top league or the strongest club in the second league.
export function seasonTeams(clubIdx, division) {
  const pool = divisionClubs(division).filter((i) => i !== clubIdx);
  if (pool.length > 5) {
    const sorted = pool.slice().sort((a, b) => strength(a) - strength(b));
    const drop = division === 'night' ? sorted[0] : sorted[sorted.length - 1];
    return [clubIdx, ...pool.filter((i) => i !== drop)];
  }
  return [clubIdx, ...pool];
}

// Circle method: every team plays once per round, every pair meets once.
export function roundRobin(teams, rng = Math.random) {
  const list = shuffle(teams.slice(), rng);
  const n = list.length;
  const rounds = [];
  const fixed = list[0];
  let rest = list.slice(1);
  for (let r = 0; r < n - 1; r++) {
    const pairs = [[fixed, rest[0]]];
    for (let i = 1; i < n / 2; i++) pairs.push([rest[i], rest[n - 1 - i]]);
    rounds.push(pairs);
    rest = [rest[rest.length - 1], ...rest.slice(0, rest.length - 1)];
  }
  return rounds;
}

export function emptyRow(club) {
  return { club, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
}

export function newSeason(clubIdx, division = CLUBS[clubIdx].league, rng = Math.random, opts = {}) {
  const div = DIVISIONS.some((d) => d.id === division) ? division : CLUBS[clubIdx].league;
  const teams = seasonTeams(clubIdx, div);
  const fixtures = roundRobin(teams, rng);
  return {
    club: clubIdx,
    division: div,
    seasonNo: opts.seasonNo || 1,
    titles: opts.titles || 0,
    round: 0,
    teams,
    fixtures,
    table: teams.map(emptyRow),
    results: [],
    done: false,
    outcome: '',
    position: -1,
    nextDivision: div,
    history: opts.history || [],
    squad: opts.squad || newSquad(clubIdx, rng),
    budget: opts.budget ?? BASE_BUDGET,
    market: null,
    window: false,
    transfers: opts.transfers || [],
    growth: [],
  };
}

export function playerFixture(season) {
  if (!season || season.done) return null;
  const round = season.fixtures[season.round];
  if (!round) return null;
  for (const [a, b] of round) {
    if (a === season.club) return { opp: b, home: true };
    if (b === season.club) return { opp: a, home: false };
  }
  return null;
}

export function sortTable(table) {
  return table.slice().sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || CLUBS[a.club].name.localeCompare(CLUBS[b.club].name));
}

function applyResult(table, a, b, ga, gb) {
  const ra = table.find((r) => r.club === a);
  const rb = table.find((r) => r.club === b);
  if (!ra || !rb) return;
  ra.played++; rb.played++;
  ra.gf += ga; ra.ga += gb; rb.gf += gb; rb.ga += ga;
  if (ga > gb) { ra.w++; ra.pts += 3; rb.l++; }
  else if (gb > ga) { rb.w++; rb.pts += 3; ra.l++; }
  else { ra.d++; rb.d++; ra.pts++; rb.pts++; }
}

// Play the player's match for the current round and simulate the other two.
export function finishSeasonRound(season, gf, ga, rng = Math.random, opts = {}) {
  const fx = playerFixture(season);
  const next = { ...season, table: season.table.map((r) => ({ ...r })), results: season.results.slice(), history: season.history.slice() };
  if (!fx) return { season: next, outcome: season.outcome || 'safe', position: season.position, nextDivision: season.nextDivision, growth: [] };
  const squad = season.squad || newSquad(season.club, rng);
  const grown = growSquad(squad, { scorers: opts.scorers || [], margin: gf - ga }, rng);
  next.squad = grown.squad;
  next.growth = grown.gains;
  applyResult(next.table, season.club, fx.opp, gf, ga);
  for (const [a, b] of next.fixtures[season.round]) {
    if (a === season.club || b === season.club) continue;
    const [sa, sb] = aiScore(a, b, rng);
    applyResult(next.table, a, b, sa, sb);
  }
  next.results.push({ round: season.round, opp: fx.opp, gf, ga, home: fx.home });
  next.round = season.round + 1;
  if (next.round >= next.fixtures.length) {
    next.done = true;
    const sorted = sortTable(next.table);
    const pos = sorted.findIndex((r) => r.club === season.club);
    next.position = pos;
    let outcome = 'safe';
    let nextDivision = season.division;
    if (pos === 0) {
      outcome = 'champion';
      if (season.division === 'dawn') nextDivision = 'night';
    } else if (season.division === 'night' && pos === sorted.length - 1) {
      outcome = 'relegated';
      nextDivision = 'dawn';
    }
    next.outcome = outcome;
    next.nextDivision = nextDivision;
    next.titles = (season.titles || 0) + (outcome === 'champion' ? 1 : 0);
    next.history.push({ seasonNo: season.seasonNo, division: season.division, pos, pts: sorted[pos].pts, outcome });
    next.budget = (season.budget ?? BASE_BUDGET) + prizeMoney(pos, outcome);
    next.market = makeMarket(next.squad, rng);
    next.window = true;
  }
  return { season: next, outcome: next.outcome || 'round', position: next.position, nextDivision: next.nextDivision, growth: grown.gains };
}

export function startNextSeason(season, rng = Math.random) {
  return newSeason(season.club, season.nextDivision || season.division, rng, {
    seasonNo: (season.seasonNo || 1) + 1,
    titles: season.titles || 0,
    history: season.history || [],
    squad: season.squad,
    budget: season.budget,
    transfers: season.transfers || [],
  });
}

// Sign a player from the transfer market. Returns the new season or null.
export function seasonSign(season, offerId, rng = Math.random) {
  if (!season || !season.market) return null;
  const offer = season.market.find((o) => o.id === offerId);
  if (!offer) return null;
  const res = signPlayer(season.squad, offer, season.budget ?? 0);
  if (!res) return null;
  return {
    ...season,
    squad: res.squad,
    budget: res.budget,
    market: season.market.filter((o) => o.id !== offerId),
    transfers: [...(season.transfers || []), { type: 'in', name: offer.name, role: offer.role, rating: offer.rating, price: offer.price, seasonNo: season.seasonNo }],
  };
}

// Sell a squad player to the academy. Returns the new season or null.
export function seasonSell(season, idx, rng = Math.random) {
  if (!season || !season.squad) return null;
  const res = sellPlayer(season.squad, idx, rng);
  if (!res) return null;
  return {
    ...season,
    squad: res.squad,
    budget: (season.budget ?? 0) + res.fee,
    transfers: [...(season.transfers || []), { type: 'out', name: res.sold.name, role: res.sold.role, rating: res.sold.rating, fee: res.fee, seasonNo: season.seasonNo }],
  };
}

// Small speed and accuracy boost from the squad rating against the club base rating.
export function seasonBoost(season) {
  if (!season || !season.squad) return 0;
  const diff = squadRating(season.squad) - clubBaseRating(season.club);
  return Math.max(-0.06, Math.min(0.06, diff * 0.006));
}

export function loadSeason(storage) {
  try {
    const raw = storage && storage.getItem(SEASON_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || typeof s.club !== 'number' || !Array.isArray(s.table) || !Array.isArray(s.fixtures)) return null;
    if (!Array.isArray(s.squad)) s.squad = newSquad(s.club);
    if (s.budget === undefined) s.budget = BASE_BUDGET;
    if (!Array.isArray(s.transfers)) s.transfers = [];
    if (!Array.isArray(s.growth)) s.growth = [];
    return s;
  } catch (e) {
    return null;
  }
}

export function saveSeason(season, storage) {
  try {
    if (!storage) return;
    if (!season) storage.removeItem(SEASON_KEY);
    else storage.setItem(SEASON_KEY, JSON.stringify(season));
  } catch (e) { /* ignore */ }
}
