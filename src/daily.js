// Daily challenge: one small goal every day with a coin and XP reward. Pure logic; storage is passed in.
export const DAILY_KEY = 'fcw_daily_v1';

export const DAILY_LIST = [
  { id: 'win', text: 'Win a match', goal: 1, coins: 150, xp: 40 },
  { id: 'goals', text: 'Score 3 goals in one match', goal: 3, coins: 150, xp: 40 },
  { id: 'pack', text: 'Open a pack', goal: 1, coins: 100, xp: 30 },
  { id: 'online', text: 'Play an online match', goal: 1, coins: 200, xp: 60 },
  { id: 'skills', text: 'Do 3 skill moves in a match', goal: 3, coins: 150, xp: 40 },
];

export function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dailyById(id) {
  return DAILY_LIST.find((c) => c.id === id) || DAILY_LIST[0];
}

export function dailyForDay(key) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return DAILY_LIST[h % DAILY_LIST.length].id;
}

export function newDaily(day = dayKey()) {
  return { date: day, id: dailyForDay(day), progress: 0, done: false };
}

export function loadDaily(storage, day = dayKey()) {
  try {
    const raw = storage && storage.getItem(DAILY_KEY);
    if (!raw) return newDaily(day);
    const d = JSON.parse(raw);
    if (!d || d.date !== day || !DAILY_LIST.some((c) => c.id === d.id)) return newDaily(day);
    const ch = dailyById(d.id);
    const progress = Math.max(0, Math.min(ch.goal, Number.isFinite(d.progress) ? d.progress : 0));
    return { date: day, id: d.id, progress, done: !!d.done || progress >= ch.goal };
  } catch (e) {
    return newDaily(day);
  }
}

export function saveDaily(daily, storage) {
  try { if (storage) storage.setItem(DAILY_KEY, JSON.stringify(daily)); } catch (e) { /* ignore */ }
}

// Apply a game event to the daily challenge. Returns { daily, done, coins, xp, changed }.
export function dailyEvent(daily, ev) {
  const ch = dailyById(daily.id);
  if (daily.done || !ev) return { daily, done: false, coins: 0, xp: 0, changed: false };
  let progress = daily.progress;
  if (ch.id === 'win' && ev.type === 'match' && ev.win) progress += 1;
  else if (ch.id === 'goals' && ev.type === 'match') progress = Math.max(progress, Math.min(ch.goal, ev.gf || 0));
  else if (ch.id === 'pack' && ev.type === 'pack') progress += 1;
  else if (ch.id === 'online' && ev.type === 'match' && ev.online) progress += 1;
  else if (ch.id === 'skills' && ev.type === 'match') progress = Math.max(progress, Math.min(ch.goal, ev.skills || 0));
  progress = Math.min(ch.goal, progress);
  const done = progress >= ch.goal;
  const next = { ...daily, progress, done };
  return { daily: next, done, coins: done ? ch.coins : 0, xp: done ? ch.xp : 0, changed: progress !== daily.progress || done };
}
