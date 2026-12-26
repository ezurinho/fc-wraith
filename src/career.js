// Career stats saved in the browser. Pure functions; storage is passed in.
import { CLUBS } from './config.js';

export const CAREER_KEY = 'fcw_career_v1';

// Online rank tiers: more online wins move you up.
export const ONLINE_RANKS = [
  { id: 'bronze', name: 'BRONZE', min: 0 },
  { id: 'silver', name: 'SILVER', min: 3 },
  { id: 'gold', name: 'GOLD', min: 7 },
  { id: 'legend', name: 'LEGEND', min: 12 },
];

export function onlineRank(wins) {
  const w = Math.max(0, Math.round(wins || 0));
  let idx = 0;
  for (let i = 0; i < ONLINE_RANKS.length; i++) if (w >= ONLINE_RANKS[i].min) idx = i;
  const cur = ONLINE_RANKS[idx];
  const next = ONLINE_RANKS[idx + 1] || null;
  return { id: cur.id, name: cur.name, wins: w, next: next ? next.name : null, toNext: next ? next.min - w : 0, min: cur.min };
}

export function emptyStats() {
  return {
    skills: 0, through: 0, volleys: 0, volleyGoals: 0,
    penaltyWins: 0, freekickGoals: 0, freekickShots: 0,
    onlineWins: 0, onlineMatches: 0, onlineCupWins: 0,
    transfers: 0, hatTricks: 0, streak: 0, bestStreak: 0,
    utWins: 0, utMatches: 0, packs: 0, sbcs: 0,
    worldMatches: 0, worldWins: 0, worldCups: 0,
    championsMatches: 0, championsWins: 0, championsCups: 0,
    themes: {},
  };
}

export function emptyCareer() {
  return {
    matches: 0, wins: 0, draws: 0, losses: 0,
    goalsFor: 0, goalsAgainst: 0, cleanSheets: 0,
    bestWin: 0, bestWinText: '',
    cups: 0, cupRuns: 0, titles: 0, worldCups: 0, championsCups: 0,
    topScorer: { name: '', goals: 0 },
    scorers: {},
    clubs: {},
    recent: [],
    stats: emptyStats(),
  };
}

function mergeStats(data) {
  const base = emptyStats();
  const s = (data && typeof data === 'object') ? data : {};
  const out = { ...base };
  for (const k of Object.keys(base)) {
    if (k === 'themes') continue;
    if (Number.isFinite(s[k])) out[k] = s[k];
  }
  out.themes = { ...((s.themes && typeof s.themes === 'object') ? s.themes : {}) };
  return out;
}

export function loadCareer(storage) {
  try {
    const raw = storage && storage.getItem(CAREER_KEY);
    if (!raw) return emptyCareer();
    const data = JSON.parse(raw);
    const base = emptyCareer();
    return {
      ...base, ...data,
      topScorer: { ...base.topScorer, ...(data.topScorer || {}) },
      scorers: { ...(data.scorers || {}) },
      clubs: { ...(data.clubs || {}) },
      recent: Array.isArray(data.recent) ? data.recent.slice(0, 8) : [],
      stats: mergeStats(data.stats),
    };
  } catch (e) {
    return emptyCareer();
  }
}

export function saveCareer(career, storage) {
  try { if (storage) storage.setItem(CAREER_KEY, JSON.stringify(career)); } catch (e) { /* ignore */ }
}

export function recordCupStart(career) {
  return { ...career, cupRuns: (career.cupRuns || 0) + 1 };
}

function withStats(career, fn) {
  const stats = mergeStats(career.stats);
  fn(stats);
  return { ...career, stats };
}

export function recordTransfer(career) {
  return withStats(career, (s) => { s.transfers++; });
}

export function recordUt(career, win) {
  return withStats(career, (s) => {
    s.utMatches++;
    if (win) s.utWins++;
  });
}

export function recordPack(career) {
  return withStats(career, (s) => { s.packs++; });
}

export function recordSbc(career) {
  return withStats(career, (s) => { s.sbcs++; });
}

export function recordPenaltyWin(career) {
  return withStats(career, (s) => { s.penaltyWins++; });
}

export function recordFreeKick(career, result) {
  return withStats(career, (s) => {
    s.freekickShots++;
    if (result === 'goal') s.freekickGoals++;
  });
}

// info: { mode, clubIdx, oppIdx, gf, ga, scorers: [{ name, goals }], cup: null | 'champion', at,
//         online, cupOnline, title, extra: { skills, through, volleys, volleyGoals, theme } }
export function recordMatch(career, info) {
  const c = {
    ...career,
    topScorer: { ...career.topScorer },
    scorers: { ...career.scorers },
    clubs: { ...career.clubs },
    recent: career.recent.slice(),
    stats: mergeStats(career.stats),
  };
  const st = c.stats;
  const gf = info.gf || 0;
  const ga = info.ga || 0;
  c.matches++;
  if (gf > ga) c.wins++;
  else if (gf < ga) c.losses++;
  else c.draws++;
  c.goalsFor += gf;
  c.goalsAgainst += ga;
  if (ga === 0) c.cleanSheets++;
  const club = info.clubObj || CLUBS[info.clubIdx];
  const opp = info.oppObj || CLUBS[info.oppIdx];
  const margin = gf - ga;
  if (margin > c.bestWin) {
    c.bestWin = margin;
    c.bestWinText = `${club.short} ${gf}-${ga} ${opp.short}`;
  }
  let hat = false;
  for (const s of info.scorers || []) {
    if (!s || !s.name || !s.goals) continue;
    c.scorers[s.name] = (c.scorers[s.name] || 0) + s.goals;
    if (c.scorers[s.name] > c.topScorer.goals) c.topScorer = { name: s.name, goals: c.scorers[s.name] };
    if (s.goals >= 3) hat = true;
  }
  if (hat) st.hatTricks++;
  if (gf > ga) {
    st.streak++;
    if (st.streak > st.bestStreak) st.bestStreak = st.streak;
  } else {
    st.streak = 0;
  }
  if (info.online) {
    st.onlineMatches++;
    if (gf > ga) {
      st.onlineWins++;
      if (info.cupOnline) st.onlineCupWins++;
    }
  }
  if (info.mode === 'world') {
    st.worldMatches++;
    if (gf > ga) st.worldWins++;
    if (info.cup === 'champion') { st.worldCups++; c.worldCups = (c.worldCups || 0) + 1; }
  }
  if (info.mode === 'champions') {
    st.championsMatches++;
    if (gf > ga) st.championsWins++;
    if (info.cup === 'champion') { st.championsCups++; c.championsCups = (c.championsCups || 0) + 1; }
  }
  const extra = info.extra || {};
  for (const k of ['skills', 'through', 'volleys', 'volleyGoals']) {
    if (extra[k]) st[k] += extra[k];
  }
  if (extra.theme) st.themes[extra.theme] = true;
  const clubId = club.id;
  const cc = c.clubs[clubId] || { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0 };
  cc.played++;
  cc.gf += gf;
  cc.ga += ga;
  if (gf > ga) cc.wins++;
  else if (gf < ga) cc.losses++;
  else cc.draws++;
  c.clubs[clubId] = cc;
  if (info.cup === 'champion' && info.mode !== 'world' && info.mode !== 'champions') c.cups++;
  if (info.title) c.titles = (c.titles || 0) + 1;
  c.recent.unshift({ mode: info.mode, club: info.clubIdx, opp: info.oppIdx, gf, ga, cup: info.cup || null, at: info.at || 0 });
  if (c.recent.length > 8) c.recent.length = 8;
  return c;
}

// Goals per scorer for one team from the match goal log.
export function scorersFromLog(goalLog, teamIndex) {
  const map = new Map();
  for (const g of goalLog || []) {
    if (g.team !== teamIndex) continue;
    map.set(g.name, (map.get(g.name) || 0) + 1);
  }
  return Array.from(map, ([name, goals]) => ({ name, goals }));
}

// Volley goals for one team from the match goal log.
export function volleyGoalsFromLog(goalLog, teamIndex) {
  let n = 0;
  for (const g of goalLog || []) {
    if (g.team === teamIndex && g.kind === 'volley') n++;
  }
  return n;
}
