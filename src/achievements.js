// Trophies, XP, levels and match ball rewards. Pure functions; storage is passed in.

export const PROFILE_KEY = 'fcw_profile_v1';

export const BALLS = [
  { id: 'classic', name: 'CLASSIC', blurb: 'The white match ball.', base: '#f7f8f4', panel: '#101827', band: '#c8ff2e', trail: 0xd8ff5a, metal: 0.05, rough: 0.42, emissive: '#000000' },
  { id: 'gold', name: 'GOLD', blurb: 'A golden ball for a first win.', base: '#ffd76a', panel: '#7a4a00', band: '#fff3c4', trail: 0xffd23f, metal: 0.55, rough: 0.28, emissive: '#3a2400' },
  { id: 'neon', name: 'NEON', blurb: 'A dark ball with lime panels.', base: '#0d1424', panel: '#c8ff2e', band: '#ff3b4e', trail: 0xc8ff2e, metal: 0.2, rough: 0.35, emissive: '#1a2a00' },
  { id: 'ember', name: 'EMBER', blurb: 'A hot ball for cup champions.', base: '#ff7a1a', panel: '#2a0d02', band: '#ffe14d', trail: 0xff7a1a, metal: 0.3, rough: 0.32, emissive: '#3a1200' },
];
export const BALL_IDS = BALLS.map((b) => b.id);
export function ballById(id) { return BALLS.find((b) => b.id === id) || BALLS[0]; }

export const TROPHIES = [
  { id: 'first_match', name: 'FIRST KICK', desc: 'Play your first match.', tier: 'bronze', xp: 20, stat: 'matches', goal: 1 },
  { id: 'first_win', name: 'FIRST WIN', desc: 'Win a match.', tier: 'bronze', xp: 30, stat: 'wins', goal: 1, reward: { ball: 'gold' } },
  { id: 'goals_10', name: 'GOAL GETTER', desc: 'Score 10 goals.', tier: 'bronze', xp: 30, stat: 'goalsFor', goal: 10 },
  { id: 'goals_50', name: 'GOLDEN BOOT', desc: 'Score 50 goals.', tier: 'gold', xp: 80, stat: 'goalsFor', goal: 50 },
  { id: 'clean_3', name: 'WALL OF STEEL', desc: 'Keep 3 clean sheets.', tier: 'silver', xp: 40, stat: 'cleanSheets', goal: 3 },
  { id: 'big_win', name: 'BIG WIN', desc: 'Win a match by 4 goals or more.', tier: 'silver', xp: 40, stat: 'bestWin', goal: 4 },
  { id: 'hat_trick', name: 'HAT TRICK', desc: 'One player scores 3 goals in a match.', tier: 'silver', xp: 50, stat: 'hatTricks', goal: 1 },
  { id: 'streak_3', name: 'ON FIRE', desc: 'Win 3 matches in a row.', tier: 'silver', xp: 60, stat: 'bestStreak', goal: 3 },
  { id: 'skill_10', name: 'SKILL MASTER', desc: 'Do 10 stepovers.', tier: 'silver', xp: 40, stat: 'skills', goal: 10, reward: { ball: 'neon' } },
  { id: 'through_10', name: 'EYE OF THE NEEDLE', desc: 'Play 10 filtered passes.', tier: 'silver', xp: 40, stat: 'through', goal: 10 },
  { id: 'volley_3', name: 'VOLLEY KING', desc: 'Score 3 volleys.', tier: 'silver', xp: 50, stat: 'volleyGoals', goal: 3 },
  { id: 'penalty_win', name: 'ICE COLD', desc: 'Win a penalty shootout.', tier: 'silver', xp: 50, stat: 'penaltyWins', goal: 1 },
  { id: 'freekick_10', name: 'FREE KICK ARTIST', desc: 'Score 10 free kicks in practice.', tier: 'silver', xp: 50, stat: 'freekickGoals', goal: 10 },
  { id: 'themes_4', name: 'WORLD TOUR', desc: 'Play in all 4 stadium moods.', tier: 'bronze', xp: 40, stat: 'themes', goal: 4 },
  { id: 'transfers_5', name: 'CLUB BUILDER', desc: 'Sign or sell 5 players.', tier: 'silver', xp: 50, stat: 'transfers', goal: 5 },
  { id: 'online_win', name: 'ONLINE ACE', desc: 'Win 5 online matches.', tier: 'gold', xp: 80, stat: 'onlineWins', goal: 5 },
  { id: 'online_cup', name: 'CUP HERO', desc: 'Win an online cup match.', tier: 'silver', xp: 60, stat: 'onlineCupWins', goal: 1 },
  { id: 'cup_win', name: 'CUP CHAMPION', desc: 'Win the Wraith Cup.', tier: 'gold', xp: 100, stat: 'cups', goal: 1, reward: { ball: 'ember' } },
  { id: 'league_title', name: 'LEAGUE CHAMPION', desc: 'Win a league title.', tier: 'gold', xp: 100, stat: 'titles', goal: 1 },
  { id: 'level_5', name: 'WRAITH LEGEND', desc: 'Reach level 5.', tier: 'gold', xp: 0, stat: 'level', goal: 5 },
];

export function emptyProfile() {
  return { xp: 0, ball: 'classic', balls: ['classic'], claimed: [] };
}

export function loadProfile(storage) {
  try {
    const raw = storage && storage.getItem(PROFILE_KEY);
    if (!raw) return emptyProfile();
    const data = JSON.parse(raw);
    const base = emptyProfile();
    const balls = Array.isArray(data.balls) ? data.balls.filter((b) => BALL_IDS.includes(b)) : [];
    if (!balls.includes('classic')) balls.unshift('classic');
    const claimed = Array.isArray(data.claimed) ? data.claimed.filter((c) => typeof c === 'string') : [];
    const xp = Number.isFinite(data.xp) ? Math.max(0, Math.round(data.xp)) : 0;
    const ball = balls.includes(data.ball) ? data.ball : 'classic';
    return { ...base, xp, ball, balls, claimed };
  } catch (e) {
    return emptyProfile();
  }
}

export function saveProfile(profile, storage) {
  try { if (storage) storage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) { /* ignore */ }
}

// Level 1 starts at 0 XP. Level 2 needs 100 XP, level 3 needs 300, level 4 needs 600, level 5 needs 1000.
export function xpForLevel(level) {
  const n = Math.max(1, Math.floor(level));
  return 50 * n * (n - 1);
}

export function levelInfo(xp) {
  const v = Math.max(0, Math.round(xp || 0));
  let level = 1;
  while (xpForLevel(level + 1) <= v) level++;
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, into: v - base, need: next - base, pct: Math.round(((v - base) / (next - base)) * 100) };
}

export function addXp(profile, xp) {
  const before = levelInfo(profile.xp).level;
  const next = { ...profile, xp: Math.max(0, profile.xp + Math.max(0, Math.round(xp || 0))) };
  const after = levelInfo(next.xp).level;
  return { profile: next, level: after, leveledUp: after > before };
}

// XP for one finished match.
export function matchXp(info) {
  const gf = info.gf || 0;
  const ga = info.ga || 0;
  let xp = 10 + Math.min(6, gf) * 2;
  if (gf > ga) xp += 20;
  else if (gf === ga) xp += 8;
  else xp += 4;
  if (info.online && gf > ga) xp += 15;
  if (info.cup === 'champion') xp += 60;
  if (info.title) xp += 60;
  return xp;
}

export function statValue(career, profile, key) {
  if (key === 'level') return levelInfo(profile.xp).level;
  const stats = (career && career.stats) || {};
  if (key === 'themes') return Object.keys(stats.themes || {}).length;
  if (stats[key] != null) return stats[key];
  if (career && career[key] != null) return career[key];
  return 0;
}

export function trophyList(career, profile) {
  const claimed = new Set(profile.claimed || []);
  return TROPHIES.map((t) => {
    const value = statValue(career, profile, t.stat);
    const done = claimed.has(t.id) || value >= t.goal;
    return { ...t, value: Math.min(value, t.goal), raw: value, done, pct: Math.min(100, Math.round((value / t.goal) * 100)) };
  });
}

// Award every trophy that is now complete. Safe to call many times.
export function checkTrophies(career, profile) {
  const before = levelInfo(profile.xp).level;
  const next = { ...profile, claimed: profile.claimed.slice(), balls: profile.balls.slice() };
  const unlocked = [];
  for (const t of TROPHIES) {
    if (next.claimed.includes(t.id)) continue;
    if (statValue(career, next, t.stat) < t.goal) continue;
    next.claimed.push(t.id);
    next.xp += t.xp || 0;
    if (t.reward && t.reward.ball && !next.balls.includes(t.reward.ball)) next.balls.push(t.reward.ball);
    unlocked.push(t);
  }
  const after = levelInfo(next.xp).level;
  return { profile: next, unlocked, level: after, leveledUp: after > before };
}

export function setBall(profile, id) {
  if (!BALL_IDS.includes(id) || !profile.balls.includes(id) || profile.ball === id) return profile;
  return { ...profile, ball: id };
}

export function ballUnlockTrophy(ballId) {
  return TROPHIES.find((t) => t.reward && t.reward.ball === ballId) || null;
}
