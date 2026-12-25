// Career stats saved in the browser. Pure functions; storage is passed in.
import { CLUBS } from './config.js';

export const CAREER_KEY = 'fcw_career_v1';

export function emptyCareer() {
  return {
    matches: 0, wins: 0, draws: 0, losses: 0,
    goalsFor: 0, goalsAgainst: 0, cleanSheets: 0,
    bestWin: 0, bestWinText: '',
    cups: 0, cupRuns: 0, titles: 0,
    topScorer: { name: '', goals: 0 },
    scorers: {},
    clubs: {},
    recent: [],
  };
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

// info: { mode, clubIdx, oppIdx, gf, ga, scorers: [{ name, goals }], cup: null | 'champion', at }
export function recordMatch(career, info) {
  const c = {
    ...career,
    topScorer: { ...career.topScorer },
    scorers: { ...career.scorers },
    clubs: { ...career.clubs },
    recent: career.recent.slice(),
  };
  const gf = info.gf || 0;
  const ga = info.ga || 0;
  c.matches++;
  if (gf > ga) c.wins++;
  else if (gf < ga) c.losses++;
  else c.draws++;
  c.goalsFor += gf;
  c.goalsAgainst += ga;
  if (ga === 0) c.cleanSheets++;
  const margin = gf - ga;
  if (margin > c.bestWin) {
    c.bestWin = margin;
    c.bestWinText = `${CLUBS[info.clubIdx].short} ${gf}-${ga} ${CLUBS[info.oppIdx].short}`;
  }
  for (const s of info.scorers || []) {
    if (!s || !s.name || !s.goals) continue;
    c.scorers[s.name] = (c.scorers[s.name] || 0) + s.goals;
    if (c.scorers[s.name] > c.topScorer.goals) c.topScorer = { name: s.name, goals: c.scorers[s.name] };
  }
  const clubId = CLUBS[info.clubIdx].id;
  const cc = c.clubs[clubId] || { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0 };
  cc.played++;
  cc.gf += gf;
  cc.ga += ga;
  if (gf > ga) cc.wins++;
  else if (gf < ga) cc.losses++;
  else cc.draws++;
  c.clubs[clubId] = cc;
  if (info.cup === 'champion') c.cups++;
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
