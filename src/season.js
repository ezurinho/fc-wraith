// Career mode: league seasons, contracts, training, academy, money, objectives and history. Pure logic.
import { CLUBS, LEAGUES } from './config.js';
import { aiScore } from './cup.js';
import { newSquad, growSquad, makeMarket, signPlayer, sellPlayer, prizeMoney, squadRating, effectiveRating, clubBaseRating, BASE_BUDGET, wageFor, makeAcademy, makeOffers, makeProspect } from './squad.js';

export const SEASON_KEY = 'fcw_season_v1';
export const SEASON_ROUNDS = 5;

// Every real league is a division you can play in.
export const DIVISIONS = LEAGUES.map((l) => ({ id: l.id, name: l.name, tier: l.tier, blurb: l.blurb, country: l.country }));

export const CHAMPIONS_ROUNDS = ['QF', 'SF', 'F'];
export const CHAMPIONS_ROUND_NAMES = { QF: 'QUARTER FINAL', SF: 'SEMI FINAL', F: 'FINAL' };
export const CHAMPIONS_ROUND_SHORT = { QF: 'QF', SF: 'SF', F: 'FINAL' };

// Club upgrades: spend budget to grow the club for every season.
export const UPGRADES = [
  { id: 'stadium', name: 'STADIUM', blurb: 'More gate money every round.', effect: '+2 income per level', costs: [80, 160, 240] },
  { id: 'training', name: 'TRAINING GROUND', blurb: 'Players grow faster after matches.', effect: '+0.15 growth per level', costs: [80, 160, 240] },
  { id: 'youth', name: 'YOUTH ACADEMY', blurb: 'Better young prospects in the academy.', effect: '+1 rating per level', costs: [80, 160, 240] },
];
export const MAX_UPGRADE = 3;

export function upgradeLevel(season, id) {
  return (season && season.upgrades && season.upgrades[id]) || 0;
}

export function upgradeCost(season, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) return null;
  const lvl = upgradeLevel(season, id);
  return lvl >= MAX_UPGRADE ? null : u.costs[lvl];
}

export function buyUpgrade(season, id) {
  const cost = upgradeCost(season, id);
  if (cost === null || (season.budget ?? 0) < cost) return null;
  return {
    ...season,
    budget: season.budget - cost,
    upgrades: { ...(season.upgrades || {}), [id]: upgradeLevel(season, id) + 1 },
  };
}

function withYouth(list, lvl) {
  if (!lvl) return list;
  return list.map((p) => ({ ...p, rating: Math.min(90, p.rating + lvl), potential: Math.min(96, (p.potential || p.rating + 10) + lvl) }));
}

export const TRAINING = [
  { id: 'attack', label: 'ATTACK', blurb: 'Shooters and midfielders grow faster this round.' },
  { id: 'defense', label: 'DEFENSE', blurb: 'Keeper and defenders grow faster this round.' },
  { id: 'fitness', label: 'FITNESS', blurb: 'The whole squad gets a small boost and better form.' },
  { id: 'youth', label: 'YOUTH', blurb: 'The youngest player learns a lot.' },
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

// Every club in the league plays every other club once.
export function seasonTeams(clubIdx, division) {
  const pool = divisionClubs(division).filter((i) => i !== clubIdx);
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

// What the board wants this season.
export function makeObjectives(division, clubIdx) {
  const pool = divisionClubs(division);
  const n = Math.max(2, pool.length);
  const sorted = pool.slice().sort((a, b) => strength(b) - strength(a));
  const rank = Math.max(0, sorted.indexOf(clubIdx));
  const posTarget = rank < Math.ceil(n * 0.25) ? 2 : rank < Math.ceil(n * 0.6) ? Math.ceil(n / 2) : Math.max(3, n - 2);
  return [
    { id: 'pos', text: `Finish in the top ${posTarget}`, type: 'position', target: posTarget, reward: 45 },
    { id: 'wins', text: 'Win 3 league matches', type: 'wins', target: 3, reward: 30 },
    { id: 'goals', text: 'Score 10 league goals', type: 'goals', target: 10, reward: 25 },
  ];
}

export function objectiveProgress(season) {
  const objs = season.objectives || [];
  const sorted = sortTable(season.table || []);
  const pos = season.done ? season.position + 1 : sorted.findIndex((r) => r.club === season.club) + 1;
  const row = (season.table || []).find((r) => r.club === season.club) || { w: 0, gf: 0 };
  const n = (season.table || []).length || 6;
  return objs.map((o) => {
    let cur = 0;
    let done = false;
    let pct = 0;
    if (o.type === 'position') {
      done = pos > 0 && pos <= o.target;
      pct = done ? 100 : Math.round(Math.max(0, Math.min(100, ((n + 1 - pos) / (n + 1 - o.target)) * 100)));
      cur = pos > 0 ? `#${pos}` : '-';
    } else {
      cur = o.type === 'wins' ? row.w : row.gf;
      done = cur >= o.target;
      pct = Math.min(100, Math.round((cur / o.target) * 100));
    }
    return { ...o, cur, done, pct };
  });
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
    objectives: makeObjectives(div, clubIdx),
    academy: withYouth(makeAcademy(rng), (opts.upgrades && opts.upgrades.youth) || 0),
    upgrades: { stadium: 0, training: 0, youth: 0, ...(opts.upgrades || {}) },
    offers: [],
    trained: null,
    reputation: opts.reputation ?? 40,
    finances: { income: 0, wages: 0, lastNet: 0 },
    awards: null,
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
  const next = {
    ...season,
    table: season.table.map((r) => ({ ...r })),
    results: season.results.slice(),
    history: season.history.slice(),
    transfers: (season.transfers || []).slice(),
    finances: { ...(season.finances || { income: 0, wages: 0, lastNet: 0 }) },
  };
  if (!fx) return { season: next, outcome: season.outcome || 'safe', position: season.position, nextDivision: season.nextDivision, growth: [], notes: [] };
  const squad = season.squad || newSquad(season.club, rng);
  // A tired starter may get a knock and miss the next round.
  let injure = null;
  const fit = squad.filter((p) => (p.injury || 0) === 0);
  if (fit.length > 1 && rng() < 0.12) injure = fit[Math.floor(rng() * fit.length)].name;
  const grown = growSquad(squad, { scorers: opts.scorers || [], margin: gf - ga, training: season.trained || null, injure, trainingUpgrade: upgradeLevel(season, 'training') }, rng);
  next.squad = grown.squad;
  next.growth = grown.gains;
  next.trained = null;
  applyResult(next.table, season.club, fx.opp, gf, ga);
  for (const [a, b] of next.fixtures[season.round]) {
    if (a === season.club || b === season.club) continue;
    const [sa, sb] = aiScore(a, b, rng);
    applyResult(next.table, a, b, sa, sb);
  }
  next.results.push({ round: season.round, opp: fx.opp, gf, ga, home: fx.home });
  // Money: gate and results come in, wages go out.
  const wages = Math.round(next.squad.reduce((n, p) => n + (p.wage || wageFor(p)), 0) / 5);
  const income = 8 + (gf > ga ? 6 : gf === ga ? 3 : 0) + 2 * upgradeLevel(season, 'stadium');
  next.finances.income += income;
  next.finances.wages += wages;
  next.finances.lastNet = income - wages;
  next.budget = Math.max(0, (season.budget ?? BASE_BUDGET) + income - wages);
  next.round = season.round + 1;
  const notes = [];
  if (injure) notes.push(`${injure} is hurt and misses the next round.`);
  if (next.round >= next.fixtures.length) {
    next.done = true;
    const sorted = sortTable(next.table);
    const pos = sorted.findIndex((r) => r.club === season.club);
    next.position = pos;
    let outcome = 'safe';
    const nextDivision = season.division;
    if (pos === 0) outcome = 'champion';
    else if (pos >= sorted.length - 3) outcome = 'bottom';
    next.outcome = outcome;
    next.nextDivision = nextDivision;
    next.championsQualified = pos <= 1;
    next.titles = (season.titles || 0) + (outcome === 'champion' ? 1 : 0);
    const prog = objectiveProgress({ ...next, done: true, position: pos });
    const doneCount = prog.filter((o) => o.done).length;
    const bonus = prog.reduce((n, o) => n + (o.done ? o.reward : 0), 0);
    next.budget += prizeMoney(pos, outcome) + bonus;
    next.reputation = Math.max(0, Math.min(100, (season.reputation ?? 40) + (doneCount - 1) * 5 + (outcome === 'champion' ? 10 : outcome === 'bottom' ? -10 : 0)));
    let boot = null;
    for (const p of next.squad) if (!boot || p.goals > boot.goals) boot = p;
    let mvp = null;
    for (const p of next.squad) if (!mvp || p.rating > mvp.rating) mvp = p;
    next.awards = {
      goldenBoot: boot ? { name: boot.name, goals: boot.goals } : null,
      mvp: mvp ? { name: mvp.name, rating: mvp.rating } : null,
      objectives: doneCount,
      objectiveBonus: bonus,
    };
    // Contracts lose one year. Players with no years left leave and a kid takes the place.
    const leaves = [];
    const squad2 = next.squad.map((p) => ({ ...p }));
    const acad = (next.academy || []).slice();
    for (let i = 0; i < squad2.length; i++) {
      const p = squad2[i];
      const c = (p.contract ?? 2) - 1;
      if (c > 0) { p.contract = c; continue; }
      leaves.push({ name: p.name, role: p.role });
      let kidIdx = acad.findIndex((x) => x.role === p.role);
      let kid;
      if (kidIdx >= 0) { kid = acad[kidIdx]; acad.splice(kidIdx, 1); }
      else { const pr = makeProspect(rng, p.role); kid = { ...pr, rating: Math.max(52, Math.round(p.rating - 9 - rng() * 4)) + upgradeLevel(season, 'youth') }; }
      squad2[i] = { name: kid.name, role: p.role, rating: kid.rating, age: kid.age, goals: 0, apps: 0, growth: 0, contract: 3, wage: wageFor(kid), form: 60, injury: 0, potential: kid.potential || kid.rating + 10 };
      next.transfers.push({ type: 'out', name: p.name, role: p.role, rating: p.rating, fee: 0, free: true, seasonNo: season.seasonNo });
    }
    next.squad = squad2;
    next.academy = acad.length ? acad : withYouth(makeAcademy(rng), upgradeLevel(season, 'youth'));
    if (leaves.length) notes.push(`${leaves.map((l) => l.name).join(', ')} left at the end of the contract.`);
    next.history.push({
      seasonNo: season.seasonNo, division: season.division, pos, pts: sorted[pos].pts, outcome,
      champion: CLUBS[sorted[0].club].short,
      topScorer: boot ? { name: boot.name, goals: boot.goals } : null,
      objectives: doneCount, objectivesTotal: prog.length,
      budget: next.budget, reputation: next.reputation,
      champions: season.championsWon || 0,
    });
    next.market = makeMarket(next.squad, rng);
    next.offers = makeOffers(next.squad, rng, 1 + (rng() < 0.4 ? 1 : 0));
    next.window = true;
  }
  return { season: next, outcome: next.outcome || 'round', position: next.position, nextDivision: next.nextDivision, growth: grown.gains, notes };
}

export function startNextSeason(season, rng = Math.random) {
  const next = newSeason(season.club, season.nextDivision || season.division, rng, {
    seasonNo: (season.seasonNo || 1) + 1,
    titles: season.titles || 0,
    history: season.history || [],
    squad: season.squad,
    budget: season.budget,
    transfers: season.transfers || [],
    reputation: season.reputation ?? 40,
    upgrades: season.upgrades || { stadium: 0, training: 0, youth: 0 },
  });
  next.championsWon = season.championsWon || 0;
  next.championsQualified = !!season.championsQualified;
  if (season.championsQualified) next.champions = makeChampions(next.club, rng);
  return next;
}

// ---------- Champions Cup ----------
// The best clubs from every league meet in a knockout cup during the season.
export function makeChampions(clubIdx, rng = Math.random) {
  const others = CLUBS.map((_, i) => i).filter((i) => i !== clubIdx).sort((a, b) => strength(b) - strength(a));
  const pool = others.slice(0, 7);
  return {
    club: clubIdx,
    round: 0,
    winners: [clubIdx, ...shuffle(pool, rng)],
    alive: true,
    champion: false,
    history: [],
  };
}

export function championsRoundName(ch) { return CHAMPIONS_ROUND_NAMES[CHAMPIONS_ROUNDS[ch.round]] || 'FINAL'; }
export function championsRoundShort(ch) { return CHAMPIONS_ROUND_SHORT[CHAMPIONS_ROUNDS[ch.round]] || 'FINAL'; }
export function championsOpponent(ch) { return ch.winners[1]; }
export function championsIsFinal(ch) { return ch.round === CHAMPIONS_ROUNDS.length - 1; }

function clubAiWinner(a, b, rng) {
  const [sa, sb] = aiScore(a, b, rng);
  if (sa > sb) return a;
  if (sb > sa) return b;
  const ra = CLUBS[a].rating, rb = CLUBS[b].rating;
  const pa = 0.5 + ((ra.att + ra.mid + ra.def) - (rb.att + rb.mid + rb.def)) / 660;
  return rng() < Math.max(0.3, Math.min(0.7, pa)) ? a : b;
}

// Play the player's Champions Cup match. Returns { season, outcome, pens, opponent, roundName, reward }.
export function finishChampionsRound(season, gf, ga, rng = Math.random) {
  const ch = season.champions;
  if (!season || !ch || !ch.alive || ch.champion) return null;
  const opp = ch.winners[1];
  const rn = championsRoundName(ch);
  const next = { ...season, champions: { ...ch, winners: ch.winners.slice(), history: ch.history.slice() } };
  const c = next.champions;
  let outcome;
  let playerWon;
  let pens = false;
  if (gf > ga) { playerWon = true; outcome = 'win'; }
  else if (gf < ga) { playerWon = false; outcome = 'lose'; }
  else {
    pens = true;
    const ra = CLUBS[ch.club].rating, rb = CLUBS[opp].rating;
    const pa = 0.5 + ((ra.att + ra.mid + ra.def) - (rb.att + rb.mid + rb.def)) / 660;
    playerWon = rng() < Math.max(0.3, Math.min(0.7, pa));
    outcome = playerWon ? 'pens-win' : 'pens-lose';
  }
  c.history.push({ round: rn, opp, gf, ga, pens, won: playerWon });
  let reward = 0;
  if (!playerWon) {
    c.alive = false;
    return { season: next, outcome, pens, opponent: opp, roundName: rn, reward };
  }
  if (championsIsFinal(ch)) {
    c.champion = true;
    c.alive = true;
    reward = 120;
    next.budget = (season.budget ?? 0) + reward;
    next.reputation = Math.min(100, (season.reputation ?? 40) + 15);
    next.championsWon = (season.championsWon || 0) + 1;
    return { season: next, outcome: 'champion', pens, opponent: opp, roundName: rn, reward };
  }
  const rest = [];
  for (let i = 2; i < ch.winners.length; i += 2) rest.push(clubAiWinner(ch.winners[i], ch.winners[i + 1], rng));
  c.winners = [ch.club, ...rest];
  c.round = ch.round + 1;
  reward = 30;
  next.budget = (season.budget ?? 0) + reward;
  return { season: next, outcome, pens, opponent: opp, roundName: rn, reward };
}

export function championsPath(ch) {
  const rows = [];
  for (let r = 0; r < CHAMPIONS_ROUNDS.length; r++) {
    const name = CHAMPIONS_ROUND_NAMES[CHAMPIONS_ROUNDS[r]];
    const done = ch.history[r];
    if (done) {
      rows.push({ round: name, short: CHAMPIONS_ROUND_SHORT[CHAMPIONS_ROUNDS[r]], opp: done.opp, done: true, won: done.won, gf: done.gf, ga: done.ga, pens: done.pens, next: false });
    } else if (ch.alive && r === ch.round) {
      rows.push({ round: name, short: CHAMPIONS_ROUND_SHORT[CHAMPIONS_ROUNDS[r]], opp: ch.winners[1], done: false, won: false, gf: 0, ga: 0, pens: false, next: true });
    } else {
      rows.push({ round: name, short: CHAMPIONS_ROUND_SHORT[CHAMPIONS_ROUNDS[r]], opp: -1, done: false, won: false, gf: 0, ga: 0, pens: false, next: false });
    }
  }
  return rows;
}

// Sign a player from the transfer market. Returns the new season or null.
export function seasonSign(season, offerId, rng = Math.random) {
  if (!season || !season.market) return null;
  const offer = season.market.find((o) => o.id === offerId);
  if (!offer) return null;
  const res = signPlayer(season.squad, offer, season.budget ?? 0, rng);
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

// One training focus per round.
export function seasonTrain(season, focus) {
  if (!season || season.done || season.trained || !TRAINING.some((t) => t.id === focus)) return null;
  const squad = season.squad.map((p) => ({ ...p }));
  if (focus === 'attack') {
    for (const p of squad) if (p.role === 'FWD' || p.role === 'MID') p.rating = Math.min(99, Math.round((p.rating + 0.4) * 10) / 10);
  } else if (focus === 'defense') {
    for (const p of squad) if (p.role === 'GK' || p.role === 'DEF') p.rating = Math.min(99, Math.round((p.rating + 0.4) * 10) / 10);
  } else if (focus === 'fitness') {
    for (const p of squad) {
      p.rating = Math.min(99, Math.round((p.rating + 0.15) * 10) / 10);
      p.form = Math.min(100, (p.form ?? 60) + 6);
    }
  } else if (focus === 'youth') {
    let y = squad[0];
    for (const p of squad) if (p.age < y.age) y = p;
    y.rating = Math.min(99, Math.round((y.rating + 0.7) * 10) / 10);
    y.potential = Math.min(97, (y.potential || y.rating) + 2);
  }
  return { ...season, squad, trained: focus };
}

// New contract for a squad player.
export function seasonRenew(season, idx) {
  if (!season || season.done || !season.squad || !season.squad[idx]) return null;
  const p = season.squad[idx];
  const cost = Math.max(8, (p.wage || wageFor(p)) * 2);
  if ((season.budget ?? 0) < cost) return null;
  const squad = season.squad.map((x, i) => i === idx ? { ...x, contract: 3, form: Math.min(100, (x.form ?? 60) + 5) } : x);
  return { ...season, squad, budget: season.budget - cost };
}

// Bring an academy kid into the squad. He takes the place of the weakest player in his role.
export function seasonPromote(season, prospectId) {
  if (!season || !season.squad) return null;
  const list = season.academy || [];
  const pr = list.find((x) => x.id === prospectId);
  if (!pr || (season.budget ?? 0) < pr.price) return null;
  let idx = -1;
  for (let i = 0; i < season.squad.length; i++) {
    if (season.squad[i].role !== pr.role) continue;
    if (idx === -1 || season.squad[i].rating < season.squad[idx].rating) idx = i;
  }
  if (idx === -1) return null;
  const squad = season.squad.slice();
  squad[idx] = { name: pr.name, role: pr.role, rating: pr.rating, age: pr.age, goals: 0, apps: 0, growth: 0, contract: 3, wage: wageFor(pr), form: 65, injury: 0, potential: pr.potential };
  return {
    ...season,
    squad,
    budget: season.budget - pr.price,
    academy: list.filter((x) => x.id !== prospectId),
    transfers: [...(season.transfers || []), { type: 'in', name: pr.name, role: pr.role, rating: pr.rating, price: pr.price, seasonNo: season.seasonNo, youth: true }],
  };
}

// Accept a bid from another club for one of your players.
export function seasonAcceptOffer(season, offerId, rng = Math.random) {
  if (!season || !season.offers) return null;
  const offer = season.offers.find((o) => o.id === offerId);
  if (!offer || !season.squad || !season.squad[offer.idx]) return null;
  const p = season.squad[offer.idx];
  const squad = season.squad.slice();
  const acad = (season.academy || []).slice();
  let kidIdx = acad.findIndex((x) => x.role === p.role);
  let kid;
  if (kidIdx >= 0) { kid = acad[kidIdx]; acad.splice(kidIdx, 1); }
  else { const pr = makeProspect(rng, p.role); kid = { ...pr, rating: Math.max(52, Math.round(p.rating - 8 - rng() * 4)) }; }
  squad[offer.idx] = { name: kid.name, role: p.role, rating: kid.rating, age: kid.age, goals: 0, apps: 0, growth: 0, contract: 3, wage: wageFor(kid), form: 60, injury: 0, potential: kid.potential || kid.rating + 10 };
  return {
    ...season,
    squad,
    academy: acad,
    budget: (season.budget ?? 0) + offer.fee,
    offers: season.offers.filter((o) => o.id !== offerId),
    transfers: [...(season.transfers || []), { type: 'out', name: p.name, role: p.role, rating: p.rating, fee: offer.fee, seasonNo: season.seasonNo, clubIdx: offer.clubIdx }],
  };
}

export function seasonRejectOffer(season, offerId) {
  if (!season || !season.offers) return null;
  if (!season.offers.some((o) => o.id === offerId)) return null;
  return { ...season, offers: season.offers.filter((o) => o.id !== offerId) };
}

// Small speed and accuracy boost from the match day squad rating against the club base rating.
export function seasonBoost(season) {
  if (!season || !season.squad) return 0;
  const diff = effectiveRating(season.squad) - clubBaseRating(season.club);
  return Math.max(-0.06, Math.min(0.06, diff * 0.006));
}

export function loadSeason(storage) {
  try {
    const raw = storage && storage.getItem(SEASON_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || typeof s.club !== 'number' || !Array.isArray(s.table) || !Array.isArray(s.fixtures)) return null;
    if (!DIVISIONS.some((d) => d.id === s.division)) return null;
    if (s.club < 0 || s.club >= CLUBS.length) return null;
    if (!Array.isArray(s.teams) || !s.teams.length || s.teams.some((i) => !Number.isInteger(i) || i < 0 || i >= CLUBS.length)) return null;
    if (!Array.isArray(s.squad)) s.squad = newSquad(s.club);
    s.squad = s.squad.map((p) => ({
      ...p,
      contract: p.contract ?? 2,
      wage: p.wage ?? wageFor(p),
      form: p.form ?? 60,
      injury: p.injury ?? 0,
      potential: p.potential ?? Math.min(95, p.rating + (p.age <= 22 ? 8 : 3)),
    }));
    if (s.budget === undefined) s.budget = BASE_BUDGET;
    if (!Array.isArray(s.transfers)) s.transfers = [];
    if (!Array.isArray(s.growth)) s.growth = [];
    if (!Array.isArray(s.objectives) || !s.objectives.length) s.objectives = makeObjectives(s.division, s.club);
    if (!Array.isArray(s.academy)) s.academy = makeAcademy();
    if (!Array.isArray(s.offers)) s.offers = [];
    if (s.trained === undefined) s.trained = null;
    if (s.reputation === undefined) s.reputation = 40;
    if (!s.finances) s.finances = { income: 0, wages: 0, lastNet: 0 };
    if (s.awards === undefined) s.awards = null;
    if (s.champions === undefined) s.champions = null;
    if (s.championsQualified === undefined) s.championsQualified = false;
    if (s.championsWon === undefined) s.championsWon = 0;
    if (!s.upgrades || typeof s.upgrades !== 'object') s.upgrades = { stadium: 0, training: 0, youth: 0 };
    for (const u of UPGRADES) s.upgrades[u.id] = Math.max(0, Math.min(MAX_UPGRADE, Number.isInteger(s.upgrades[u.id]) ? s.upgrades[u.id] : 0));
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
