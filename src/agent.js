// Repo agent core for WRAITH FC. No LLM and no network: observe, decide, act, learn.
// Pure JS so the same module runs in Node (tools/agent-cli.mjs) and in the game bundle.

export const MEMORY_PATH = '.agent/memory.json';
export const TEST_CACHE_PATH = '.agent/tests-cache.json';
export const HISTORY_CAP = 200;
export const BLOCK_AT = 2;
export const BLOCK_COOLDOWN_MS = 6 * 60 * 60 * 1000;
export const BLOCK_COOLDOWN_MAX_MS = 7 * 24 * 60 * 60 * 1000;
export const CONTEXT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const STREAK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const RECENCY_ALPHA = 0.35;
export const FLIP_ALPHA = 0.5;
export const STREAK_PENALTY = 0.1;
export const RECENCY_HALF_LIFE_MS = 7 * 24 * 60 * 60 * 1000;
export const CONTEXT_PRIOR = 2;
export const EXPLORE_C = 0.25;
export const NODE_VERSION = '24';
export const NODE_ENGINE = '>=24';
export const NVMRC_PATH = '.nvmrc';
export const SITE_URL = 'https://fc-wraith.ezurinho.workers.dev/';
export const OG_IMAGE = 'https://fc-wraith.ezurinho.workers.dev/shots/01-menu.jpg';
export const REPO_URL = 'https://github.com/ezurinho/fc-wraith';
export const REPO_GIT = 'git+https://github.com/ezurinho/fc-wraith.git';
export const BUGS_URL = 'https://github.com/ezurinho/fc-wraith/issues';
export const SOCIAL_META = [
  { attr: 'property', key: 'og:url', value: SITE_URL },
  { attr: 'property', key: 'og:image', value: OG_IMAGE },
  { attr: 'name', key: 'twitter:card', value: 'summary_large_image' },
];
export const EVOLUTION_PAGE = 'public/evolution.html';
export const EVOLUTION_TITLE = 'WRAITH FC — How it grew';
export const EVOLUTION_DESCRIPTION = 'How WRAITH FC grew from a match engine to a full 3D browser football game.';
export const EVOLUTION_META = [
  { attr: 'property', key: 'og:title', value: EVOLUTION_TITLE },
  { attr: 'property', key: 'og:description', value: EVOLUTION_DESCRIPTION },
  { attr: 'property', key: 'og:url', value: `${SITE_URL}evolution.html` },
  { attr: 'property', key: 'og:image', value: OG_IMAGE },
  { attr: 'name', key: 'twitter:card', value: 'summary_large_image' },
];
export const MIT_LICENSE = `MIT License

Copyright (c) 2026 ezurinho

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
export const TEST_COMMAND = 'node --test tests/unit.test.mjs';
export const TEST_FILES = ['tests/unit.test.mjs'];
export const GITIGNORE_RULES = ['node_modules/', 'dist/', '.wrangler/', '*.log', 'shots/live/', '.dev.vars', '.env', '.vscode/', '.idea/', 'Thumbs.db', '.agent/memory.archive-*.json', '.agent/tests-cache.json'];
export const DIST_REQUIRED = ['index.html', 'app.js', 'styles.css', 'version.json', 'evolution.html', 'fonts/fonts.css', 'SHA256SUMS'];
export const EDITORCONFIG_PATH = '.editorconfig';
export const EDITORCONFIG_RULES = ['root = true', 'charset = utf-8', 'end_of_line = lf', 'indent_style = space', 'indent_size = 2', 'insert_final_newline = true'];
export const WORKER_ROUTES = ['/api/room', '/ws', '/ws/quick', '/api/leaderboard', '/api/health'];
export const EDITORCONFIG = `root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
`;

export const KINDS = {
  repair_memory: { title: 'repair agent memory', base: 0.98 },
  sync_version: { title: 'sync version files', base: 0.96 },
  build_dist: { title: 'build dist', base: 0.95 },
  run_tests: { title: 're-run unit tests', base: 0.9 },
  fix_test_script: { title: 'fix package test scripts', base: 0.86 },
  fix_readme_version: { title: 'update README release notes', base: 0.85 },
  add_changelog_entry: { title: 'add CHANGELOG entry', base: 0.84 },
  pin_deps: { title: 'pin dependencies', base: 0.83 },
  add_evolution_stage: { title: 'add EVOLUTION stage', base: 0.82 },
  add_evolution_page: { title: 'update EVOLUTION page', base: 0.81 },
  add_license: { title: 'add MIT license', base: 0.8 },
  fix_package_license: { title: 'add package license', base: 0.8 },
  fix_docs_index: { title: 'fix README docs index', base: 0.8 },
  fix_menu_line: { title: 'fix menu agent line', base: 0.79 },
  fix_readme_agent: { title: 'update README Repo agent section', base: 0.78 },
  fix_readme_layout: { title: 'update README project layout', base: 0.76 },
  add_editorconfig: { title: 'add .editorconfig', base: 0.77 },
  fix_gitignore: { title: 'fix .gitignore rules', base: 0.75 },
  fix_worker_docs: { title: 'update README worker routes', base: 0.74 },
  fix_node_version: { title: 'pin Node version', base: 0.79 },
  fix_social_meta: { title: 'add social meta tags', base: 0.77 },
  fix_package_meta: { title: 'add package metadata', base: 0.76 },
  fix_evolution_meta: { title: 'add evolution page meta tags', base: 0.75 },
  refresh_checksums: { title: 'refresh dist checksums', base: 0.72 },
  fix_english_docs: { title: 'fix English docs', base: 0.6 },
  tidy_memory: { title: 'tidy agent memory', base: 0.4 },
};

export const CHECK_NAMES = [
  'agent_memory',
  'dist_build',
  'dist_assets',
  'version_sync',
  'tests_pass',
  'test_script',
  'deps_pinned',
  'readme_version',
  'changelog',
  'docs_stage',
  'docs_index',
  'evolution_page',
  'evolution_meta',
  'menu_line',
  'readme_agent',
  'readme_layout',
  'checksums',
  'english_docs',
  'license',
  'gitignore',
  'editorconfig',
  'package_license',
  'package_meta',
  'worker_docs',
  'node_version',
  'social_meta',
];

const AGENT_MARKERS = [
  'OBSERVE',
  'DECIDE',
  'ACT',
  'LEARN',
  'node tools/agent-cli.mjs run',
  'node tools/agent-cli.mjs status',
  'node tools/agent-cli.mjs observe',
  'node tools/agent-cli.mjs decide',
  '.agent/memory.json',
  'agent:',
];

const ENGLISH_FILES = ['README.md', 'CHANGELOG.md', 'docs/EVOLUTION.md', 'index.html', 'public/evolution.html'];
const SPANISH_WORDS = /\b(una|para|por|que|del|este|esta|como|pero|más|también|desde|hasta|cuando|donde|hola|gracias|nuevo|nueva|juego|equipo|fútbol|español|los|las)\b/i;
const SPANISH_CHARS = /[ñ¿¡áéíóúü]/i;
const EXACT_VERSION = /^\d+\.\d+\.\d+$/;

const AGENT_SECTION = `## Repo agent

WRAITH FC has its own small repo agent. No LLM and no chatbot: it runs on plain rules and learns from what worked.

The loop has four steps:

- **OBSERVE**: read the repo signals: version spots (including \`wrangler.toml\`), tests, docs, dist build and dist assets, checksums, package scripts, pinned dependencies, the EVOLUTION page, the evolution page meta tags, the menu agent line, the MIT license, the package license field, the package metadata, the worker routes in the README, the Node version pins, the social meta tags in \`index.html\`, \`.gitignore\`, \`.editorconfig\`, dependencies and memory. File reads and text hashes are cached for the cycle, and unit test results are cached in \`.agent/tests-cache.json\` by a source fingerprint, so a cycle with no source change is fast. The observation also reports its duration, the source fingerprint and a check summary.
- **DECIDE**: rank safe actions with rules. Each score is \`base * (0.25 + 0.75 * learned rate)\`. The learned rate blends the long-run context rate and the recency rate with weight \`tries / (tries + 2)\`, so early outcomes lean on recency and proven actions lean on the long run. Recent trends fade toward 0.5 with a 7 day half-life, and an outcome that flips from the last one moves the recency rate faster (alpha 0.5 instead of 0.35). A failure streak lowers the score by 10% per failure up to 30%, so a shaky action falls behind clean ones before it is blocked. Ties go to the action with fewer tries, so untried checks get a chance. Every candidate also carries a \`ucb\` score: the action score plus a UCB1 optimism bonus \`EXPLORE_C * base * sqrt(ln(total tries + 2) / (effective tries + 1))\`. Effective tries fade with the same 7 day half-life, so an action that has not been tried in a while gets its optimism back.
- **ACT**: run the best action (sync version files, build dist, pin dependencies, add the MIT license, add the package license, add package metadata, pin the Node version, add social meta tags, add evolution page meta tags, fix \`.gitignore\`, add \`.editorconfig\`, update the README worker routes, refresh checksums, fix docs, update the EVOLUTION page, fix package scripts, fix the menu agent line, tidy memory, re-run tests). Actions are idempotent and safe.
- **LEARN**: save every outcome in \`.agent/memory.json\`. A failure streak resets on success and old streaks expire after 7 days; failures older than 7 days no longer stack into a block. The recency rate decays over the quiet time between outcomes before each new outcome lands, and a flip between wins and losses moves it faster. A failure streak lowers the score and the confidence until a success clears it. Recent form in \`status\` shows the last 10 outcomes. An action that fails twice for the same check is blocked for a cooldown (6 hours, doubling on more failures) and then retried as a probe. When the top action is blocked or shaky, the agent explores the clean action with the highest \`ucb\` score. \`status\` shows per-kind and per-context confidence, recent rate, streaks and the next retry time.

CLI:

\`\`\`bash
node tools/agent-cli.mjs run             # one cycle: observe, decide, act, learn
node tools/agent-cli.mjs run --dry-run   # show what it would do, no writes
node tools/agent-cli.mjs status          # hit rate, per-kind stats, confidence, streaks and blocked list
node tools/agent-cli.mjs observe         # print the current observation
node tools/agent-cli.mjs decide          # print the ranked candidates
node tools/agent-cli.mjs reset-memory    # archive memory and start fresh
\`\`\`

Add \`--json\` to \`run\`, \`status\`, \`observe\` or \`decide\` for machine output.

The memory file is \`.agent/memory.json\` (stats, context stats, trends, blocked list and the last 200 actions). The main menu shows the same line in the game:

\`\`\`
agent: build dist · hit rate 100% (32/32) · 0 blocked
\`\`\`
`;

// ---------- memory ----------

export function emptyMemory() {
  return { version: 1, cycles: 0, stats: {}, contexts: {}, trends: {}, blocked: [], history: [] };
}

export function normalizeMemory(raw) {
  const mem = emptyMemory();
  if (!raw || typeof raw !== 'object') return mem;
  const copyStats = (src, dst) => {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return;
    for (const [key, s] of Object.entries(src)) {
      if (!s || typeof s !== 'object') continue;
      dst[key] = {
        wins: Number(s.wins) || 0,
        losses: Number(s.losses) || 0,
        tries: Number(s.tries) || 0,
        last: typeof s.last === 'string' ? s.last : '',
      };
    }
  };
  copyStats(raw.stats, mem.stats);
  copyStats(raw.contexts, mem.contexts);
  if (raw.trends && typeof raw.trends === 'object' && !Array.isArray(raw.trends)) {
    for (const [key, t] of Object.entries(raw.trends)) {
      if (!t || typeof t !== 'object') continue;
      const ewma = Number(t.ewma);
      const trend = {
        ewma: Number.isFinite(ewma) ? Math.min(1, Math.max(0, ewma)) : 0.5,
        streak: Math.max(0, Number(t.streak) || 0),
        last: typeof t.last === 'string' ? t.last : '',
      };
      if (typeof t.lastOk === 'boolean') trend.lastOk = t.lastOk;
      mem.trends[key] = trend;
    }
  }
  if (Array.isArray(raw.blocked)) {
    for (const b of raw.blocked) {
      if (!b || typeof b.kind !== 'string' || typeof b.context !== 'string') continue;
      const entry = {
        kind: b.kind,
        context: b.context,
        failures: Number(b.failures) || BLOCK_AT,
        since: typeof b.since === 'string' ? b.since : '',
      };
      if (typeof b.until === 'string' && b.until) entry.until = b.until;
      mem.blocked.push(entry);
    }
  }
  if (Array.isArray(raw.history)) {
    for (const h of raw.history) {
      if (!h || typeof h.kind !== 'string') continue;
      const rec = {
        ts: typeof h.ts === 'string' ? h.ts : '',
        kind: h.kind,
        context: typeof h.context === 'string' ? h.context : '',
        score: Number(h.score) || 0,
        ok: !!h.ok,
        detail: typeof h.detail === 'string' ? h.detail : '',
      };
      if (h.explored) rec.explored = true;
      if (h.retry) rec.retry = true;
      if (typeof h.changed === 'boolean') rec.changed = h.changed;
      mem.history.push(rec);
    }
    if (mem.history.length > HISTORY_CAP) mem.history = mem.history.slice(-HISTORY_CAP);
  }
  mem.cycles = Math.max(0, Number(raw.cycles) || 0);
  if (raw.last_cycle && typeof raw.last_cycle === 'object') {
    const lc = raw.last_cycle;
    mem.last_cycle = {
      ts: typeof lc.ts === 'string' ? lc.ts : '',
      version: typeof lc.version === 'string' ? lc.version : '',
      passed: Number(lc.passed) || 0,
      failed: Number(lc.failed) || 0,
      failing: Array.isArray(lc.failing) ? lc.failing.filter((x) => typeof x === 'string') : [],
    };
  }
  return mem;
}

export function loadMemory(env) {
  const raw = readText(env, MEMORY_PATH);
  if (!raw) return emptyMemory();
  try {
    return normalizeMemory(JSON.parse(raw));
  } catch {
    return emptyMemory();
  }
}

export function saveMemory(env, memory) {
  if (!env || !env.write) return normalizeMemory(memory);
  const mem = normalizeMemory(memory);
  env.write(MEMORY_PATH, JSON.stringify(mem, null, 2) + '\n');
  return mem;
}

export function totals(memory) {
  let wins = 0;
  let losses = 0;
  let tries = 0;
  for (const s of Object.values(memory?.stats || {})) {
    wins += Number(s.wins) || 0;
    losses += Number(s.losses) || 0;
    tries += Number(s.tries) || 0;
  }
  return { wins, losses, tries };
}

// Laplace prior: starts at 0.5 and moves with every outcome.
export function rate(kind, memory) {
  const s = memory && memory.stats ? memory.stats[kind] : null;
  const wins = s ? Number(s.wins) || 0 : 0;
  const losses = s ? Number(s.losses) || 0 : 0;
  return (wins + 1) / (wins + losses + 2);
}

export function contextKey(kind, context) {
  return `${kind}|${context}`;
}

function contextStats(memory, kind, context) {
  if (!memory || !memory.contexts || !context) return null;
  return memory.contexts[contextKey(kind, context)] || null;
}

function laplaceOf(s) {
  const wins = s ? Number(s.wins) || 0 : 0;
  const losses = s ? Number(s.losses) || 0 : 0;
  return (wins + 1) / (wins + losses + 2);
}

// Recency-weighted rate (EWMA). Starts at 0.5 and reacts faster to new outcomes.
// With a clock, an old trend fades back toward 0.5 with a 7 day half-life.
export function recentRate(kind, memory, context = null, now = null) {
  const keys = context ? [contextKey(kind, context), kind] : [kind];
  const nowMs = now ? Date.parse(now) : NaN;
  for (const key of keys) {
    const tr = memory && memory.trends ? memory.trends[key] : null;
    if (tr && Number.isFinite(Number(tr.ewma))) {
      let v = Math.min(1, Math.max(0, Number(tr.ewma)));
      const lastMs = Date.parse(tr.last || '');
      if (Number.isFinite(nowMs) && Number.isFinite(lastMs) && nowMs > lastMs) {
        const fade = 0.5 ** ((nowMs - lastMs) / RECENCY_HALF_LIFE_MS);
        v = 0.5 + (v - 0.5) * fade;
      }
      return v;
    }
  }
  const c = context ? contextStats(memory, kind, context) : null;
  if (c && (Number(c.tries) || 0) > 0) return laplaceOf(c);
  const s = memory && memory.stats ? memory.stats[kind] : null;
  return s ? laplaceOf(s) : 0.5;
}

// Tries used by the UCB bonus. Old tries fade with the recency half-life so a
// quiet action gets its optimism back and can be tried again.
export function effectiveTries(tries, last = '', now = null) {
  const t = Math.max(0, Number(tries) || 0);
  if (!t) return 0;
  const nowMs = now ? Date.parse(now) : NaN;
  const lastMs = Date.parse(last || '');
  if (!Number.isFinite(nowMs) || !Number.isFinite(lastMs) || nowMs <= lastMs) return t;
  return t * 0.5 ** ((nowMs - lastMs) / RECENCY_HALF_LIFE_MS);
}

// Context-aware rate: context wins with the kind rate as a prior.
export function contextRate(kind, memory, context = null) {
  const kindRate = rate(kind, memory);
  if (!context) return kindRate;
  const c = contextStats(memory, kind, context);
  const tries = c ? Number(c.tries) || 0 : 0;
  if (!tries) return kindRate;
  const wins = Number(c.wins) || 0;
  return (wins + CONTEXT_PRIOR * kindRate) / (tries + CONTEXT_PRIOR);
}

// Learned rate used for scoring: a blend of the long-run context rate and the
// recency rate. Early outcomes lean on recency; proven actions lean on the long run.
export function learnedRate(kind, memory, context = null, now = null) {
  const c = context ? contextStats(memory, kind, context) : null;
  const s = memory && memory.stats ? memory.stats[kind] : null;
  const tries = context ? (c ? Number(c.tries) || 0 : 0) : s ? Number(s.tries) || 0 : 0;
  const weight = tries / (tries + CONTEXT_PRIOR);
  const longRun = contextRate(kind, memory, context);
  const recent = recentRate(kind, memory, context, now);
  return Number((weight * longRun + (1 - weight) * recent).toFixed(4));
}

export function failureStreak(kind, memory, context = null, now = null) {
  const key = context ? contextKey(kind, context) : kind;
  const tr = memory && memory.trends ? memory.trends[key] : null;
  if (!tr) return 0;
  const streak = Number(tr.streak) || 0;
  if (!streak || !now) return streak;
  const nowMs = Date.parse(now);
  const lastMs = Date.parse(tr.last || '');
  if (Number.isFinite(nowMs) && Number.isFinite(lastMs) && nowMs - lastMs > STREAK_TTL_MS) return 0;
  return streak;
}

function confidenceFrom(tries, laplace, recent, streak) {
  if (!tries) return { tries: 0, score: 0, level: 'none', rate: Number(laplace.toFixed(4)), recent: Number(recent.toFixed(4)), streak };
  const agree = 1 - Math.min(1, Math.abs(laplace - recent));
  const penalty = 1 - STREAK_PENALTY * Math.min(streak, 3);
  const score = Number(((tries / (tries + 4)) * (0.5 + 0.5 * agree) * penalty).toFixed(4));
  const level = score >= 0.55 ? 'high' : score >= 0.3 ? 'medium' : 'low';
  return { tries, score, level, rate: Number(laplace.toFixed(4)), recent: Number(recent.toFixed(4)), streak };
}

export function confidence(kind, memory, now = null) {
  const s = memory && memory.stats ? memory.stats[kind] : null;
  const tries = s ? Number(s.tries) || 0 : 0;
  const laplace = rate(kind, memory);
  const recent = recentRate(kind, memory, null, now);
  return confidenceFrom(tries, laplace, recent, failureStreak(kind, memory, null, now));
}

export function contextConfidence(kind, memory, context, now = null) {
  const c = contextStats(memory, kind, context);
  const tries = c ? Number(c.tries) || 0 : 0;
  const laplace = tries ? laplaceOf(c) : rate(kind, memory);
  const recent = recentRate(kind, memory, context, now);
  return confidenceFrom(tries, laplace, recent, failureStreak(kind, memory, context, now));
}

export function hitRate(memory) {
  const t = totals(memory);
  return t.tries > 0 ? t.wins / t.tries : 0;
}

export function recentForm(memory, window = 10) {
  const list = Array.isArray(memory?.history) ? memory.history.slice(-Math.max(0, window)) : [];
  const tries = list.length;
  const wins = list.filter((h) => h.ok).length;
  return { wins, tries, rate: tries ? wins / tries : 0, percent: tries ? Math.round((wins / tries) * 100) : 0 };
}

export function blockedCount(memory) {
  return (memory?.blocked || []).filter((b) => (Number(b.failures) || 0) >= BLOCK_AT).length;
}

export function blockedEntry(memory, kind, context) {
  return (memory?.blocked || []).find((b) => b.kind === kind && b.context === context && (Number(b.failures) || 0) >= BLOCK_AT) || null;
}

export function cooldownMs(failures) {
  const steps = Math.max(0, (Number(failures) || BLOCK_AT) - BLOCK_AT);
  return Math.min(BLOCK_COOLDOWN_MS * 2 ** steps, BLOCK_COOLDOWN_MAX_MS);
}

export function isBlocked(memory, kind, context, now = null) {
  const b = blockedEntry(memory, kind, context);
  if (!b) return false;
  if (!now || !b.until) return true;
  const nowMs = Date.parse(now);
  const untilMs = Date.parse(b.until);
  if (!Number.isFinite(nowMs) || !Number.isFinite(untilMs)) return true;
  return nowMs < untilMs;
}

export function kindTitle(kind) {
  return KINDS[kind]?.title || kind;
}

export function formatPercent(ratio) {
  return Math.round(ratio * 100);
}

export function reportLine(lastTitle, memory) {
  const t = totals(memory);
  const pct = formatPercent(hitRate(memory));
  return `agent: ${lastTitle || 'nothing to do'} · hit rate ${pct}% (${t.wins}/${t.tries}) · ${blockedCount(memory)} blocked`;
}

export function memorySummary(memory, now = null) {
  const mem = normalizeMemory(memory);
  const t = totals(mem);
  const hr = t.tries > 0 ? t.wins / t.tries : 0;
  const conf = {};
  const recent = {};
  const streaks = {};
  const contextConf = {};
  for (const kind of Object.keys(mem.stats)) {
    conf[kind] = confidence(kind, mem, now);
    recent[kind] = Number(recentRate(kind, mem, null, now).toFixed(4));
    streaks[kind] = failureStreak(kind, mem, null, now);
  }
  for (const key of Object.keys(mem.contexts)) {
    const bar = key.indexOf('|');
    if (bar < 0) continue;
    contextConf[key] = contextConfidence(key.slice(0, bar), mem, key.slice(bar + 1), now);
  }
  let nextRetry = null;
  for (const b of mem.blocked) {
    if ((Number(b.failures) || 0) < BLOCK_AT || !b.until) continue;
    if (!nextRetry || b.until < nextRetry) nextRetry = b.until;
  }
  return {
    hit_rate: hr,
    hit_rate_percent: formatPercent(hr),
    wins: t.wins,
    losses: t.losses,
    tries: t.tries,
    recent_form: recentForm(mem),
    per_kind: mem.stats,
    contexts: mem.contexts,
    recent,
    confidence: conf,
    context_confidence: contextConf,
    streaks,
    blocked: mem.blocked,
    blocked_count: blockedCount(mem),
    next_retry: nextRetry,
    cycles: mem.cycles || 0,
    last_cycle: mem.last_cycle || null,
    last_history: mem.history.length ? mem.history[mem.history.length - 1] : null,
  };
}

export function lineFromSummary(summary) {
  const last = summary.last_history ? kindTitle(summary.last_history.kind) : 'nothing to do';
  return `agent: ${last} · hit rate ${summary.hit_rate_percent}% (${summary.wins}/${summary.tries}) · ${summary.blocked_count} blocked`;
}

export function applyLearning(memory, candidate, result, now = new Date().toISOString()) {
  const mem = normalizeMemory(memory);
  const ok = !!result?.ok;
  const detail = String(result?.detail ?? '');
  const rec = {
    ts: now,
    kind: candidate.kind,
    context: candidate.context,
    score: Number(candidate.score) || 0,
    ok,
    detail,
  };
  if (candidate.explored) rec.explored = true;
  if (candidate.retry) rec.retry = true;
  if (typeof result?.changed === 'boolean') rec.changed = result.changed;
  mem.history.push(rec);
  if (mem.history.length > HISTORY_CAP) mem.history = mem.history.slice(-HISTORY_CAP);

  const nowMs = Date.parse(now);
  const bump = (map, key) => {
    const s = map[key] || (map[key] = { wins: 0, losses: 0, tries: 0, last: '' });
    const oldTrend = mem.trends[key] || {};
    let oldEwma = Number.isFinite(Number(oldTrend.ewma)) ? Number(oldTrend.ewma) : laplaceOf(s);
    let oldStreak = Number(oldTrend.streak) || 0;
    const oldLastMs = Date.parse(oldTrend.last || '');
    if (Number.isFinite(oldLastMs) && Number.isFinite(nowMs) && nowMs > oldLastMs) {
      const elapsed = nowMs - oldLastMs;
      oldEwma = 0.5 + (oldEwma - 0.5) * 0.5 ** (elapsed / RECENCY_HALF_LIFE_MS);
      if (elapsed > STREAK_TTL_MS) oldStreak = 0;
    }
    s.tries += 1;
    if (ok) s.wins += 1;
    else s.losses += 1;
    s.last = now;
    const oldLastOk = typeof oldTrend.lastOk === 'boolean' ? oldTrend.lastOk : null;
    const alpha = oldLastOk !== null && oldLastOk !== ok ? FLIP_ALPHA : RECENCY_ALPHA;
    const nextEwma = alpha * (ok ? 1 : 0) + (1 - alpha) * oldEwma;
    mem.trends[key] = {
      ewma: Number(Math.min(1, Math.max(0, nextEwma)).toFixed(4)),
      streak: ok ? 0 : oldStreak + 1,
      last: now,
      lastOk: ok,
    };
  };
  bump(mem.stats, candidate.kind);
  if (candidate.context) bump(mem.contexts, contextKey(candidate.kind, candidate.context));

  const same = (b) => b.kind === candidate.kind && b.context === candidate.context;
  if (ok) {
    mem.blocked = mem.blocked.filter((b) => !same(b));
  } else {
    let failures = 0;
    for (let i = mem.history.length - 1; i >= 0; i--) {
      const h = mem.history[i];
      if (h.kind !== candidate.kind || h.context !== candidate.context) continue;
      if (h.ok) break;
      const tsMs = Date.parse(h.ts || '');
      if (Number.isFinite(nowMs) && Number.isFinite(tsMs) && nowMs - tsMs > STREAK_TTL_MS) break;
      failures += 1;
    }
    const existing = mem.blocked.find(same);
    if (failures >= BLOCK_AT) {
      const baseMs = Date.parse(now);
      const until = Number.isFinite(baseMs) ? new Date(baseMs + cooldownMs(failures)).toISOString() : '';
      if (existing) {
        existing.failures = failures;
        if (until) existing.until = until;
      } else {
        mem.blocked.push({ kind: candidate.kind, context: candidate.context, failures, since: now, until });
      }
    }
  }
  return mem;
}

// ---------- environment ----------

function embeddedMemory() {
  try {
    if (typeof __AGENT_MEMORY__ !== 'undefined' && __AGENT_MEMORY__) return normalizeMemory(__AGENT_MEMORY__);
  } catch {}
  return null;
}

export function createStaticEnv(memory = null) {
  let store = memory ? JSON.stringify(normalizeMemory(memory)) : null;
  return {
    root: '.',
    static: true,
    read(rel) {
      return rel === MEMORY_PATH ? store : null;
    },
    write(rel, content) {
      if (rel === MEMORY_PATH) store = content;
    },
    exists(rel) {
      return rel === MEMORY_PATH ? !!store : false;
    },
    list() {
      return [];
    },
    stat() {
      return null;
    },
    hash() {
      return '';
    },
    hashFile() {
      return '';
    },
    run() {
      return { status: 1, stdout: '', stderr: 'no command runner in this environment', error: null };
    },
  };
}

let cachedDefaultEnv = null;
function defaultEnv() {
  if (!cachedDefaultEnv) cachedDefaultEnv = createStaticEnv(embeddedMemory());
  return cachedDefaultEnv;
}

function readText(env, rel) {
  if (!env || !env.read) return null;
  try {
    const v = env.read(rel);
    return typeof v === 'string' ? v : null;
  } catch {
    return null;
  }
}

function readJson(env, rel) {
  const text = readText(env, rel);
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function listFiles(env, dir) {
  if (!env || !env.list) return [];
  try {
    const v = env.list(dir);
    return Array.isArray(v) ? v.slice() : [];
  } catch {
    return [];
  }
}

function exists(env, rel) {
  if (!env || !env.exists) return false;
  try {
    return !!env.exists(rel);
  } catch {
    return false;
  }
}

// Cache file reads, listings and text hashes for one observation so shared files
// (src/*.js, docs, index.html) are read and hashed from disk only once per cycle.
function cachedEnv(env) {
  if (!env || typeof env.read !== 'function') return env;
  const reads = new Map();
  const lists = new Map();
  const hashes = new Map();
  return {
    ...env,
    read(rel) {
      if (!reads.has(rel)) reads.set(rel, env.read(rel));
      return reads.get(rel);
    },
    list(dir) {
      if (!lists.has(dir)) lists.set(dir, env.list ? env.list(dir) : []);
      return lists.get(dir);
    },
    hash(text) {
      if (typeof env.hash !== 'function') return '';
      const key = typeof text === 'string' ? text : String(text);
      if (!hashes.has(key)) hashes.set(key, env.hash(text));
      return hashes.get(key);
    },
  };
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------- observe ----------

function testsFingerprint(env) {
  if (!env || !env.hash) return '';
  const files = ['package.json', 'tests/unit.test.mjs', 'tests/helpers.mjs'];
  for (const f of listFiles(env, 'src')) if (f.endsWith('.js') && !files.includes(f)) files.push(f);
  files.sort();
  let acc = '';
  for (const f of files) {
    const text = readText(env, f);
    if (text === null) continue;
    acc += `${f}\n${env.hash(text)}\n`;
  }
  return acc ? env.hash(acc) : '';
}

function runUnitTests(env, options = {}) {
  const out = { total: 0, passed: 0, failed: 0, skipped: 0, command: TEST_COMMAND, error: null, failLines: [], cached: false, ms: 0 };
  if (!env || !env.run) {
    out.error = 'no command runner';
    return out;
  }
  const key = options.useCache ? testsFingerprint(env) : '';
  if (key) {
    const cache = readJson(env, TEST_CACHE_PATH);
    if (cache && cache.key === key && cache.result && Number(cache.result.total) > 0) {
      return {
        total: Number(cache.result.total) || 0,
        passed: Number(cache.result.passed) || 0,
        failed: Number(cache.result.failed) || 0,
        skipped: Number(cache.result.skipped) || 0,
        command: TEST_COMMAND,
        error: null,
        failLines: Array.isArray(cache.result.failLines) ? cache.result.failLines : [],
        cached: true,
        ms: 0,
      };
    }
  }
  const started = Date.now();
  const res = env.run(env.nodePath || 'node', ['--test', '--test-reporter=tap', ...TEST_FILES], { timeout: 60000 }) || {};
  const text = `${res.stdout || ''}\n${res.stderr || ''}`;
  const num = (label) => {
    const m = text.match(new RegExp(`^# ${label} (\\d+)`, 'm'));
    return m ? Number(m[1]) : 0;
  };
  out.total = num('tests');
  out.passed = num('pass');
  out.failed = num('fail');
  out.skipped = num('skipped');
  out.failLines = (text.match(/^not ok \d+ - .+$/gm) || []).slice(0, 3).map((l) => l.replace(/^not ok \d+ - /, ''));
  out.ms = Date.now() - started;
  if (res.error) out.error = String(res.error);
  else if (res.status !== 0 && out.total === 0) {
    out.error = (res.stderr || res.stdout || `exit ${res.status}`).trim().split('\n').slice(-2).join(' ').slice(0, 160);
  }
  if (key && options.allowCacheWrite !== false && env.write && out.total > 0 && !out.error) {
    try {
      env.write(
        TEST_CACHE_PATH,
        JSON.stringify(
          {
            key,
            at: options.now || new Date().toISOString(),
            result: { total: out.total, passed: out.passed, failed: out.failed, skipped: out.skipped, failLines: out.failLines },
          },
          null,
          2
        ) + '\n'
      );
    } catch {}
  }
  return out;
}

function parseChecksums(text) {
  const map = new Map();
  for (const line of String(text).split(/\r?\n/)) {
    const m = line.match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/);
    if (m) map.set(m[2].trim(), m[1].toLowerCase());
  }
  return map;
}

export function fingerprintFiles(env) {
  const files = [];
  for (const f of ['index.html', 'public/evolution.html', 'src/styles.css']) {
    if (exists(env, f)) files.push(f);
  }
  for (const f of listFiles(env, 'src')) {
    if (f.endsWith('.js') && !files.includes(f)) files.push(f);
  }
  return files.sort();
}

export function computeFingerprint(env) {
  if (!env || !env.hash) return '';
  const files = fingerprintFiles(env);
  if (!files.length) return '';
  let acc = '';
  for (const f of files) {
    const text = readText(env, f);
    if (text === null) continue;
    acc += `${f}\n${env.hash(text)}\n`;
  }
  return env.hash(acc);
}

function agentSection(text) {
  const m = text.match(/^## Repo agent\s*$/m);
  if (!m) return null;
  const start = m.index;
  const rest = text.slice(start + m[0].length);
  const next = rest.search(/^## /m);
  return next === -1 ? text.slice(start) : text.slice(start, start + m[0].length + next);
}

function layoutBlock(text) {
  const blocks = [...text.matchAll(/```[a-zA-Z]*\r?\n([\s\S]*?)```/g)];
  const b = blocks.find((m) => m[1].includes('index.html') && m[1].includes('src/'));
  return b ? { full: b[0], body: b[1], start: b.index, end: b.index + b[0].length } : null;
}

function spanishHits(env) {
  const hits = [];
  for (const f of ENGLISH_FILES) {
    const text = readText(env, f);
    if (!text) continue;
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (SPANISH_WORDS.test(lines[i]) || SPANISH_CHARS.test(lines[i])) hits.push(`${f}:${i + 1}`);
    }
  }
  return hits;
}

function licenseSection(readme) {
  const m = readme.match(/^## License[ \t]*$/m);
  if (!m) return null;
  const start = m.index + m[0].length;
  const rest = readme.slice(start);
  const next = rest.search(/^## /m);
  const end = next === -1 ? readme.length : start + next;
  return { start, end, body: readme.slice(start, end) };
}

function licenseProblemsOf(licenseText, readme) {
  const problems = [];
  const sec = licenseSection(readme || '');
  if (!sec) problems.push('README has no License section');
  else {
    if (!/\bMIT\b/.test(sec.body)) problems.push('README License section does not say MIT');
    if (!/\[LICENSE\]\(LICENSE\)/.test(sec.body)) problems.push('README License section does not link LICENSE');
  }
  if (!licenseText || !licenseText.trim()) problems.push('LICENSE file is missing');
  else {
    if (!/MIT License/.test(licenseText)) problems.push('LICENSE is not the MIT license');
    if (!/Permission is hereby granted, free of charge/.test(licenseText)) problems.push('LICENSE is missing the MIT permission grant');
    if (!/Copyright \(c\) \d{4}/.test(licenseText)) problems.push('LICENSE has no copyright line');
  }
  return problems;
}

function missingDistFiles(env) {
  return DIST_REQUIRED.filter((f) => !exists(env, `dist/${f}`));
}

function gitignoreMissing(env) {
  const text = readText(env, '.gitignore') || '';
  const lines = new Set(text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean));
  return GITIGNORE_RULES.filter((r) => !lines.has(r));
}

function editorconfigState(env) {
  const text = readText(env, EDITORCONFIG_PATH);
  if (text === null) return { ok: false, present: false, missing: EDITORCONFIG_RULES.slice() };
  const set = new Set(
    text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && !l.startsWith(';'))
  );
  const missing = EDITORCONFIG_RULES.filter((r) => !set.has(r));
  return { ok: missing.length === 0, present: true, missing };
}

function packageLicenseState(env) {
  const raw = readText(env, 'package.json');
  if (raw === null) return { ok: false, license: null, reason: 'package.json is missing' };
  let pkg;
  try {
    pkg = JSON.parse(raw);
  } catch {
    return { ok: false, license: null, reason: 'package.json is not valid JSON' };
  }
  const lic = typeof pkg.license === 'string' ? pkg.license.trim() : '';
  if (lic === 'MIT') return { ok: true, license: lic, reason: null };
  return { ok: false, license: lic || null, reason: lic ? `package.json license is ${lic} but the repo uses MIT` : 'package.json has no license field' };
}

function deploySection(readme) {
  const m = readme.match(/^## Deploy[ \t]*$/m);
  if (!m) return null;
  const start = m.index + m[0].length;
  const rest = readme.slice(start);
  const next = rest.search(/^## /m);
  return next === -1 ? readme.slice(start) : readme.slice(start, start + next);
}

function workerDocsState(env) {
  const worker = readText(env, 'worker/index.js');
  const readme = readText(env, 'README.md');
  if (worker === null) return { ok: false, missingWorker: WORKER_ROUTES.slice(), missingReadme: [], reason: 'worker/index.js is missing' };
  if (readme === null) return { ok: false, missingWorker: [], missingReadme: WORKER_ROUTES.slice(), reason: 'README.md is missing' };
  const deploy = deploySection(readme);
  if (deploy === null) return { ok: false, missingWorker: [], missingReadme: WORKER_ROUTES.slice(), reason: 'README has no Deploy section' };
  const missingWorker = WORKER_ROUTES.filter((r) => !worker.includes(`'${r}'`) && !worker.includes(`"${r}"`));
  const missingReadme = WORKER_ROUTES.filter((r) => !new RegExp(`${escapeRe(r)}(?![\\w/-])`).test(deploy));
  return { ok: missingWorker.length === 0 && missingReadme.length === 0, missingWorker, missingReadme, reason: null };
}

function nodeVersionState(env) {
  const nvm = readText(env, NVMRC_PATH);
  const nvmOk = nvm !== null && nvm.trim() === NODE_VERSION;
  const raw = readText(env, 'package.json');
  let engine = null;
  let pkgOk = false;
  let invalid = false;
  if (raw !== null) {
    try {
      const pkg = JSON.parse(raw);
      const node = pkg && pkg.engines && typeof pkg.engines === 'object' && !Array.isArray(pkg.engines) ? pkg.engines.node : null;
      engine = typeof node === 'string' && node.trim() ? node.trim() : null;
      pkgOk = engine === NODE_ENGINE;
    } catch {
      invalid = true;
    }
  }
  const problems = [];
  if (nvm === null) problems.push(`${NVMRC_PATH} is missing`);
  else if (!nvmOk) problems.push(`${NVMRC_PATH} is ${nvm.trim() || 'empty'} but Node ${NODE_VERSION} is expected`);
  if (raw === null) problems.push('package.json is missing');
  else if (invalid) problems.push('package.json is not valid JSON');
  else if (!pkgOk) problems.push(engine ? `package.json engines.node is ${engine} but ${NODE_ENGINE} is expected` : 'package.json has no engines.node field');
  return { ok: problems.length === 0, nvmOk, pkgOk, engine, problems };
}

function metaContent(html, attr, key) {
  const m = html.match(new RegExp(`<meta\\s+${attr}="${escapeRe(key)}"\\s+content="([^"]*)"`, 'i'));
  return m ? m[1] : null;
}

function pageMetaState(env, rel, tags) {
  const html = readText(env, rel);
  if (html === null) return { ok: false, missing: [], wrong: [], problems: [`${rel} is missing`], html: null };
  if (!/<\/head>/i.test(html)) return { ok: false, missing: [], wrong: [], problems: [`${rel} has no </head> tag`], html };
  const missing = [];
  const wrong = [];
  const problems = [];
  for (const tag of tags) {
    const cur = metaContent(html, tag.attr, tag.key);
    if (cur === null) missing.push(tag.key);
    else if (cur !== tag.value) {
      wrong.push(tag.key);
      problems.push(`${tag.key} is ${cur || 'empty'} but ${tag.value} is expected`);
    }
  }
  if (missing.length) problems.unshift(`${rel} is missing ${missing.join(', ')}`);
  return { ok: missing.length === 0 && wrong.length === 0, missing, wrong, problems, html };
}

function socialMetaState(env) {
  return pageMetaState(env, 'index.html', SOCIAL_META);
}

function evolutionMetaState(env) {
  return pageMetaState(env, EVOLUTION_PAGE, EVOLUTION_META);
}

function packageMetaState(env) {
  const raw = readText(env, 'package.json');
  if (raw === null) return { ok: false, missing: [], wrong: [], problems: ['package.json is missing'], raw };
  let pkg;
  try {
    pkg = JSON.parse(raw);
  } catch {
    return { ok: false, missing: [], wrong: [], problems: ['package.json is not valid JSON'], raw };
  }
  const missing = [];
  const wrong = [];
  const problems = [];
  const homepage = typeof pkg.homepage === 'string' ? pkg.homepage.trim() : '';
  if (!homepage) missing.push('homepage');
  else if (homepage !== SITE_URL) {
    wrong.push('homepage');
    problems.push(`package.json homepage is ${homepage} but ${SITE_URL} is expected`);
  }
  const repo = pkg.repository && typeof pkg.repository === 'object' && !Array.isArray(pkg.repository) ? pkg.repository : null;
  const repoUrl = repo && typeof repo.url === 'string' ? repo.url.trim() : typeof pkg.repository === 'string' ? pkg.repository.trim() : '';
  if (!repoUrl) missing.push('repository');
  else if (repoUrl !== REPO_GIT) {
    wrong.push('repository');
    problems.push(`package.json repository.url is ${repoUrl} but ${REPO_GIT} is expected`);
  } else if (!repo || repo.type !== 'git') {
    wrong.push('repository');
    problems.push(`package.json repository.type is ${repo && repo.type ? repo.type : 'empty'} but git is expected`);
  }
  const bugs = pkg.bugs && typeof pkg.bugs === 'object' && !Array.isArray(pkg.bugs) ? pkg.bugs : null;
  const bugsUrl = bugs && typeof bugs.url === 'string' ? bugs.url.trim() : typeof pkg.bugs === 'string' ? pkg.bugs.trim() : '';
  if (!bugsUrl) missing.push('bugs');
  else if (bugsUrl !== BUGS_URL) {
    wrong.push('bugs');
    problems.push(`package.json bugs.url is ${bugsUrl} but ${BUGS_URL} is expected`);
  }
  if (missing.length) problems.unshift(`package.json is missing metadata: ${missing.join(', ')}`);
  return { ok: missing.length === 0 && wrong.length === 0, missing, wrong, problems, raw };
}

export function observe(options = {}) {
  const started = Date.now();
  const env = cachedEnv(options.env || defaultEnv());
  const timestamp = options.now || new Date().toISOString();

  const pkg = readJson(env, 'package.json');
  const version = pkg && typeof pkg.version === 'string' ? pkg.version : '';
  const minor = version ? version.split('.').slice(0, 2).join('.') : '';
  const lock = readJson(env, 'package-lock.json');
  const readme = readText(env, 'README.md') || '';
  const changelog = readText(env, 'CHANGELOG.md') || '';
  const evolution = readText(env, 'docs/EVOLUTION.md') || '';

  const checks = [];

  // version spots
  const spots = [];
  const spot = (name, value) => spots.push({ name, value: value ?? null, ok: !!version && value === version });
  spot('package-lock.json', lock ? lock.version : null);
  if (lock && lock.packages && lock.packages['']) spot('package-lock.json packages[""]', lock.packages[''].version);
  spot('src/config.js', (readText(env, 'src/config.js')?.match(/export const VERSION = '([^']+)'/) || [])[1]);
  spot('index.html', (readText(env, 'index.html')?.match(/id="ver-tag">v([^<]+)</) || [])[1]);
  spot('public/evolution.html', (readText(env, 'public/evolution.html')?.match(/WRAITH FC · v([^ ·]+) ·/) || [])[1]);
  spot('wrangler.toml', (readText(env, 'wrangler.toml')?.match(/APP_VERSION = "([^"]+)"/) || [])[1]);
  const badSpots = spots.filter((s) => !s.ok);
  const versionSyncOk = !!version && badSpots.length === 0;
  const versionSyncDetail = !version
    ? 'package.json has no version'
    : versionSyncOk
      ? `${spots.length + 1} version spots match ${version}`
      : badSpots.slice(0, 3).map((s) => `${s.name} ${s.value ?? 'missing'} != ${version}`).join('; ');
  checks.push({ name: 'version_sync', ok: versionSyncOk, detail: versionSyncDetail });

  // changelog: current version present and newest (first version heading)
  const changelogVersions = [...changelog.matchAll(/^## (\d+\.\d+\.\d+)[ \t]*$/gm)].map((m) => m[1]);
  const changelogHas = !!version && changelogVersions.includes(version);
  const changelogOk = changelogHas && changelogVersions[0] === version;
  checks.push({
    name: 'changelog',
    ok: changelogOk,
    detail: changelogOk
      ? `CHANGELOG has ${version} at the top`
      : !changelogHas
        ? `CHANGELOG is missing ${version || 'the current version'}`
        : `CHANGELOG top entry is ${changelogVersions[0]} but current is ${version}`,
  });

  // readme version notes: current heading present and not empty
  const readmeVersionRe = version ? new RegExp(`^## What is new in v${escapeRe(version)}[ \\t]*$`, 'm') : null;
  const readmeVersionM = readmeVersionRe ? readme.match(readmeVersionRe) : null;
  let readmeBullets = 0;
  if (readmeVersionM) {
    const rest = readme.slice(readmeVersionM.index + readmeVersionM[0].length);
    const next = rest.search(/^## /m);
    const body = next === -1 ? rest : rest.slice(0, next);
    readmeBullets = (body.match(/^\s*[-*]\s+\S/gm) || []).length;
  }
  const readmeVersionOk = !!readmeVersionM && readmeBullets > 0;
  checks.push({
    name: 'readme_version',
    ok: readmeVersionOk,
    detail: readmeVersionOk
      ? `README has notes for v${version} (${readmeBullets} bullet${readmeBullets === 1 ? '' : 's'})`
      : readmeVersionM
        ? `README notes for v${version} have no bullets`
        : `README has no "What is new in v${version || '?'}" section`,
  });

  // readme repo agent section
  const section = agentSection(readme);
  const missingMarkers = section ? AGENT_MARKERS.filter((k) => !section.includes(k)) : AGENT_MARKERS;
  const readmeAgentOk = missingMarkers.length === 0;
  checks.push({
    name: 'readme_agent',
    ok: readmeAgentOk,
    detail: readmeAgentOk
      ? 'README Repo agent section is complete'
      : section
        ? `Repo agent section is missing: ${missingMarkers.slice(0, 3).join(', ')}`
        : 'README has no Repo agent section',
  });

  // readme project layout
  const layout = layoutBlock(readme);
  const layoutMarkers = ['agent.js', 'tools/agent-cli.mjs', '.agent/memory.json'];
  const missingLayout = !layout ? layoutMarkers : layoutMarkers.filter((k) => !layout.body.includes(k));
  const readmeLayoutOk = missingLayout.length === 0;
  checks.push({
    name: 'readme_layout',
    ok: readmeLayoutOk,
    detail: readmeLayoutOk ? 'README project layout lists the agent files' : `README layout is missing: ${missingLayout.join(', ')}`,
  });

  // docs stages
  const stageMatches = [...evolution.matchAll(/^## Stage (\d+)(?: \(v(\d+\.\d+)\))?/gm)].map((m) => ({
    n: Number(m[1]),
    minor: m[2] || null,
  }));
  const latestStage = stageMatches.reduce((a, s) => Math.max(a, s.n), 0);
  const currentStage = stageMatches.find((s) => s.minor === minor) || null;
  const docsStageOk = !!currentStage;
  checks.push({
    name: 'docs_stage',
    ok: docsStageOk,
    detail: docsStageOk
      ? `EVOLUTION has stage ${currentStage.n} (v${minor})`
      : `EVOLUTION has no stage for v${minor || '?'} (latest stage ${latestStage})`,
  });

  // docs index
  const rangeMatch = readme.match(/stage 1 to (\d+)/);
  const rangeOk = !!rangeMatch && Number(rangeMatch[1]) === latestStage && latestStage > 0;
  const evoRangeMatch = readme.match(/docs\/EVOLUTION\.md\s+how the game grew \(v1\.0 -> v([0-9.]+)\)/);
  const evoRangeOk = !!evoRangeMatch && evoRangeMatch[1] === minor && !!minor;
  const docsIndexOk = rangeOk && evoRangeOk;
  const indexProblems = [];
  if (!rangeOk) indexProblems.push(`README says stage 1 to ${rangeMatch ? rangeMatch[1] : '?'} but EVOLUTION has stage ${latestStage}`);
  if (!evoRangeOk) indexProblems.push(`README layout says v1.0 -> v${evoRangeMatch ? evoRangeMatch[1] : '?'} but current is v${minor || '?'}`);
  checks.push({
    name: 'docs_index',
    ok: docsIndexOk,
    detail: docsIndexOk ? `README docs index matches stage 1 to ${latestStage} and v${minor}` : indexProblems.join('; '),
  });

  // package scripts
  const pkgScripts = pkg && pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
  const scriptRules = [
    ['test', (v) => typeof v === 'string' && v.includes('tests/unit.test.mjs') && v.includes('tests/agent.test.mjs')],
    ['test:unit', (v) => v === 'node --test tests/unit.test.mjs'],
    ['test:agent', (v) => v === 'node --test tests/agent.test.mjs'],
    ['build', (v) => v === 'node scripts/build.mjs'],
    ['agent', (v) => v === 'node tools/agent-cli.mjs run'],
    ['agent:status', (v) => v === 'node tools/agent-cli.mjs status'],
  ];
  const badScripts = scriptRules.filter(([k, ok]) => !ok(pkgScripts[k])).map(([k]) => k);
  checks.push({
    name: 'test_script',
    ok: badScripts.length === 0,
    detail: badScripts.length === 0 ? 'package scripts are complete' : `package.json scripts missing or wrong: ${badScripts.join(', ')}`,
  });

  // evolution page
  const evolutionHtml = readText(env, 'public/evolution.html') || '';
  const pageStageM = evolutionHtml.match(new RegExp(`STAGE (\\d+) · v${escapeRe(minor)} ·`));
  const leadM = evolutionHtml.match(/<p class="lead">([\s\S]*?)<\/p>/);
  const leadText = leadM ? leadM[1] : '';
  const currentStageNo = currentStage ? currentStage.n : 0;
  const cardOk = !!pageStageM && (!currentStageNo || Number(pageStageM[1]) === currentStageNo);
  const leadOk = !!pageStageM && new RegExp(`Stage ${pageStageM[1]} \\(v${escapeRe(minor)}\\)`).test(leadText);
  const evolutionPageOk = !!minor && cardOk && leadOk;
  let evolutionPageDetail;
  if (!minor) evolutionPageDetail = 'package.json has no version';
  else if (!evolutionHtml) evolutionPageDetail = 'public/evolution.html is missing';
  else if (!pageStageM) evolutionPageDetail = `public/evolution.html has no stage card for v${minor}`;
  else if (!cardOk) evolutionPageDetail = `public/evolution.html card is STAGE ${pageStageM[1]} but EVOLUTION has stage ${currentStageNo}`;
  else if (!leadOk) evolutionPageDetail = `public/evolution.html lead does not mention Stage ${pageStageM[1]} (v${minor})`;
  else evolutionPageDetail = `public/evolution.html has Stage ${pageStageM[1]} (v${minor})`;
  checks.push({ name: 'evolution_page', ok: evolutionPageOk, detail: evolutionPageDetail });

  // evolution meta: the evolution page also needs social preview tags
  const emState = evolutionMetaState(env);
  checks.push({
    name: 'evolution_meta',
    ok: emState.ok,
    detail: emState.ok ? `${EVOLUTION_PAGE} has social meta tags (${EVOLUTION_META.map((t) => t.key).join(', ')})` : emState.problems.join('; '),
  });

  // menu agent line: the light paper strip in index.html and the panelLine hook in menu.js
  const indexHtml = readText(env, 'index.html') || '';
  const menuJs = readText(env, 'src/menu.js') || '';
  const menuTextM = indexHtml.match(/id="agent-line-text"[^>]*>([^<]*)</);
  const menuLineText = menuTextM ? menuTextM[1].trim() : '';
  const menuProblems = [];
  if (!/class="agent-line"[^>]*id="agent-line"|id="agent-line"[^>]*class="agent-line"/.test(indexHtml)) menuProblems.push('index.html has no agent line strip');
  if (!indexHtml.includes('class="agent-badge"')) menuProblems.push('index.html agent strip has no badge');
  if (!menuLineText) menuProblems.push('index.html has no agent line text');
  else if (!/^agent: .+ · hit rate \d+% \(\d+\/\d+\) · \d+ blocked$/.test(menuLineText)) menuProblems.push('index.html agent line text is not in the report format');
  if (!/import\s*\{[^}]*\bpanelLine\b[^}]*\}\s*from\s*['"]\.\/agent\.js['"]/.test(menuJs)) menuProblems.push('src/menu.js does not import panelLine');
  if (!menuJs.includes('agent-line-text') || !/\bpanelLine\s*\(/.test(menuJs)) menuProblems.push('src/menu.js does not fill the agent line');
  const menuLineOk = menuProblems.length === 0;
  checks.push({
    name: 'menu_line',
    ok: menuLineOk,
    detail: menuLineOk ? 'menu shows the repo agent line from memory' : menuProblems.slice(0, 3).join('; '),
  });

  // English docs
  const hits = spanishHits(env);
  checks.push({
    name: 'english_docs',
    ok: hits.length === 0,
    detail: hits.length === 0 ? 'docs are clean English' : `non-English lines: ${hits.slice(0, 4).join(', ')}${hits.length > 4 ? ` (+${hits.length - 4} more)` : ''}`,
  });

  // license: README License section and LICENSE file both say MIT
  const licenseText = readText(env, 'LICENSE') || '';
  const licenseProblems = licenseProblemsOf(licenseText, readme);
  const licenseOk = licenseProblems.length === 0;
  checks.push({
    name: 'license',
    ok: licenseOk,
    detail: licenseOk ? 'README and LICENSE file both match MIT' : licenseProblems.slice(0, 3).join('; '),
  });

  // package license: package.json license field matches the MIT license
  const pkgLic = packageLicenseState(env);
  checks.push({
    name: 'package_license',
    ok: pkgLic.ok,
    detail: pkgLic.ok ? 'package.json license is MIT' : pkgLic.reason,
  });

  // package meta: homepage, repository and bugs links for npm and GitHub
  const pmState = packageMetaState(env);
  checks.push({
    name: 'package_meta',
    ok: pmState.ok,
    detail: pmState.ok ? 'package.json has homepage, repository and bugs links' : pmState.problems.join('; '),
  });

  // gitignore: build output, logs, secrets and the agent cache stay out of git
  const giText = readText(env, '.gitignore');
  const giMissing = gitignoreMissing(env);
  const gitignoreOk = giMissing.length === 0;
  checks.push({
    name: 'gitignore',
    ok: gitignoreOk,
    detail: gitignoreOk
      ? `.gitignore has all ${GITIGNORE_RULES.length} ignore rules`
      : giText === null
        ? '.gitignore is missing'
        : `.gitignore is missing rules: ${giMissing.slice(0, 3).join(', ')}`,
  });

  // editorconfig: shared editor rules for every contributor and editor
  const ecState = editorconfigState(env);
  checks.push({
    name: 'editorconfig',
    ok: ecState.ok,
    detail: ecState.ok
      ? `.editorconfig has all ${EDITORCONFIG_RULES.length} editor rules`
      : ecState.present
        ? `.editorconfig is missing rules: ${ecState.missing.join(', ')}`
        : '.editorconfig is missing',
  });

  // worker docs: the README Deploy section lists every route the worker answers
  const wdState = workerDocsState(env);
  const wdProblems = [];
  if (wdState.missingWorker.length) wdProblems.push(`worker/index.js is missing ${wdState.missingWorker.join(', ')}`);
  if (wdState.missingReadme.length) wdProblems.push(`README Deploy section does not mention ${wdState.missingReadme.join(', ')}`);
  checks.push({
    name: 'worker_docs',
    ok: wdState.ok,
    detail: wdState.ok ? `README lists all ${WORKER_ROUTES.length} worker routes` : wdState.reason || wdProblems.join('; '),
  });

  // node version: .nvmrc and package.json engines pin the Node version the repo expects
  const nvState = nodeVersionState(env);
  checks.push({
    name: 'node_version',
    ok: nvState.ok,
    detail: nvState.ok ? `${NVMRC_PATH} and package.json engines pin Node ${NODE_VERSION}` : nvState.problems.join('; '),
  });

  // social meta: link previews need a canonical URL, an image and a large card
  const smState = socialMetaState(env);
  checks.push({
    name: 'social_meta',
    ok: smState.ok,
    detail: smState.ok ? 'index.html has social meta tags (og:url, og:image, twitter:card)' : smState.problems.join('; '),
  });

  // unit tests
  const tr = runUnitTests(env, { useCache: true, allowCacheWrite: options.allowCacheWrite !== false, now: timestamp });
  const tests = {
    total: tr.total,
    passed: tr.passed,
    failed: tr.failed,
    skipped: tr.skipped,
    command: TEST_COMMAND,
    cached: !!tr.cached,
    ms: Number(tr.ms) || 0,
  };
  const testsOk = tr.total > 0 && tr.failed === 0 && !tr.error;
  checks.push({
    name: 'tests_pass',
    ok: testsOk,
    detail: testsOk
      ? `${tests.passed}/${tests.total} unit tests pass`
      : tr.error
        ? `unit tests did not run: ${tr.error}`
        : tests.total === 0
          ? 'unit tests produced no result'
          : `${tests.failed} of ${tests.total} unit tests failed`,
  });

  // dist build
  const distVersion = readJson(env, 'dist/version.json');
  const expectedFp = computeFingerprint(env);
  let distOk = false;
  let distDetail = 'dist is not built';
  if (distVersion && exists(env, 'dist/app.js')) {
    const verOk = distVersion.version === version && !!version;
    const fpOk = !!expectedFp && distVersion.fingerprint === expectedFp;
    distOk = verOk && fpOk;
    if (!verOk) distDetail = `dist version ${distVersion.version || '?'} != ${version || '?'}`;
    else if (!fpOk) distDetail = distVersion.fingerprint ? 'dist is stale (source changed since the last build)' : 'dist has no source fingerprint (rebuild needed)';
    else distDetail = `dist is fresh at ${version} (${String(expectedFp).slice(0, 8)})`;
  }
  checks.push({ name: 'dist_build', ok: distOk, detail: distDetail });

  // dist assets: every file the built site needs is in dist/
  const distPresent = listFiles(env, 'dist');
  const distMissing = distPresent.length ? missingDistFiles(env) : DIST_REQUIRED;
  const distAssetsOk = distPresent.length > 0 && distMissing.length === 0;
  checks.push({
    name: 'dist_assets',
    ok: distAssetsOk,
    detail: distAssetsOk
      ? `dist has all ${DIST_REQUIRED.length} required files`
      : distPresent.length
        ? `dist is missing: ${distMissing.slice(0, 3).join(', ')}`
        : 'dist is not built',
  });

  // dist checksums
  const distFiles = listFiles(env, 'dist');
  let checksumsOk = false;
  let checksumsDetail = 'dist is not built';
  if (distFiles.length) {
    const sumText = readText(env, 'dist/SHA256SUMS');
    if (!sumText) {
      checksumsDetail = 'dist/SHA256SUMS is missing';
    } else {
      const entries = parseChecksums(sumText);
      const actual = distFiles.map((p) => p.replace(/^dist\//, '')).filter((p) => p !== 'SHA256SUMS').sort();
      const problems = [];
      for (const [p, h] of entries) {
        if (!actual.includes(p)) {
          problems.push(`${p} listed but missing`);
          continue;
        }
        const real = env.hashFile ? env.hashFile(`dist/${p}`) : '';
        if (real !== h) problems.push(`${p} hash mismatch`);
      }
      for (const p of actual) if (!entries.has(p)) problems.push(`${p} not listed`);
      checksumsOk = problems.length === 0 && entries.size === actual.length && actual.length > 0;
      checksumsDetail = checksumsOk ? `${actual.length} dist files match SHA256SUMS` : problems.slice(0, 3).join('; ');
    }
  }
  checks.push({ name: 'checksums', ok: checksumsOk, detail: checksumsDetail });

  // memory health
  const rawMem = readText(env, MEMORY_PATH);
  let memoryOk = false;
  let memoryDetail = 'memory file is missing';
  if (rawMem !== null) {
    try {
      const parsed = JSON.parse(rawMem);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) memoryDetail = 'memory file is not an object';
      else if (parsed.version !== 1) memoryDetail = `memory version ${parsed.version} != 1`;
      else if (!parsed.stats || typeof parsed.stats !== 'object') memoryDetail = 'memory stats are missing';
      else if (parsed.contexts !== undefined && (!parsed.contexts || typeof parsed.contexts !== 'object' || Array.isArray(parsed.contexts))) memoryDetail = 'memory contexts are not an object';
      else if (parsed.trends !== undefined && (!parsed.trends || typeof parsed.trends !== 'object' || Array.isArray(parsed.trends))) memoryDetail = 'memory trends are not an object';
      else if (!Array.isArray(parsed.blocked) || !Array.isArray(parsed.history)) memoryDetail = 'memory blocked or history is missing';
      else if (parsed.history.length > HISTORY_CAP) memoryDetail = `memory history has ${parsed.history.length} entries (max ${HISTORY_CAP})`;
      else {
        memoryOk = true;
        memoryDetail = `memory has ${Object.keys(parsed.stats).length} kinds and ${parsed.history.length} history entries`;
      }
    } catch {
      memoryDetail = 'memory file is not valid JSON';
    }
  }
  checks.push({ name: 'agent_memory', ok: memoryOk, detail: memoryDetail });

  // CI state
  const workflows = listFiles(env, '.github/workflows').filter((f) => /\.ya?ml$/.test(f));
  const ci = {
    state: 'unknown',
    workflows: workflows.map((f) => f.split('/').pop()),
    detail: workflows.length ? 'workflow files present' : 'no workflow files',
  };
  if (workflows.length && env.run && env.ghPath && exists(env, '.git')) {
    const res = env.run(env.ghPath, ['run', 'list', '--limit', '1', '--json', 'status,conclusion,name'], { timeout: 3000 });
    if (res && res.status === 0) {
      try {
        const runs = JSON.parse(res.stdout);
        if (Array.isArray(runs) && runs.length) {
          const r = runs[0];
          const state = r.conclusion === 'success' ? 'pass' : r.conclusion ? 'fail' : r.status || 'unknown';
          ci.state = state;
          ci.detail = `${r.name || 'workflow'}: ${r.status || 'unknown'}${r.conclusion ? ' / ' + r.conclusion : ''}`;
        }
      } catch {}
    }
  }

  // dependencies
  const depsDecl = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  const lockPkgs = lock?.packages || {};
  let missing = 0;
  let outdated = 0;
  let pinned = 0;
  for (const [name, spec] of Object.entries(depsDecl)) {
    const exact = EXACT_VERSION.test(String(spec));
    if (exact) pinned += 1;
    if (env.exists && !exists(env, `node_modules/${name}/package.json`)) missing += 1;
    const locked = lockPkgs[`node_modules/${name}`]?.version;
    if (locked && exact && locked !== spec) outdated += 1;
  }
  const deps = { missing, outdated, pinned, total: Object.keys(depsDecl).length };

  // dependencies pinned and in sync with the lockfile root
  const depProblems = [];
  let depTotal = 0;
  let depPinned = 0;
  const lockRoot = lock && lock.packages && lock.packages[''] && typeof lock.packages[''] === 'object' ? lock.packages[''] : null;
  for (const group of ['dependencies', 'devDependencies']) {
    const groupDeps = pkg && pkg[group] && typeof pkg[group] === 'object' ? pkg[group] : {};
    for (const [name, spec] of Object.entries(groupDeps)) {
      depTotal += 1;
      const exact = EXACT_VERSION.test(String(spec));
      if (exact) depPinned += 1;
      else depProblems.push(`${name} ${spec} is not pinned`);
      const locked = lockPkgs[`node_modules/${name}`]?.version;
      if (!locked) depProblems.push(`${name} has no locked version`);
      else if (exact && locked !== spec) depProblems.push(`${name} locked at ${locked} != ${spec}`);
      const rootSpec = lockRoot && lockRoot[group] && typeof lockRoot[group] === 'object' ? lockRoot[group][name] : undefined;
      if (rootSpec === undefined) depProblems.push(`package-lock root ${group} is missing ${name}`);
      else if (rootSpec !== spec) depProblems.push(`package-lock root ${group} has ${name} ${rootSpec} != ${spec}`);
    }
  }
  for (const group of ['dependencies', 'devDependencies']) {
    const rootDeps = lockRoot && lockRoot[group] && typeof lockRoot[group] === 'object' ? lockRoot[group] : {};
    const groupDeps = pkg && pkg[group] && typeof pkg[group] === 'object' ? pkg[group] : {};
    for (const name of Object.keys(rootDeps)) {
      if (!(name in groupDeps)) depProblems.push(`package-lock root ${group} has extra ${name}`);
    }
  }
  const depsPinnedOk = depProblems.length === 0;
  checks.push({
    name: 'deps_pinned',
    ok: depsPinnedOk,
    detail: depsPinnedOk
      ? depTotal === 0
        ? 'no dependencies to pin'
        : `${depPinned}/${depTotal} dependencies pinned and in sync with package-lock.json`
      : depProblems.slice(0, 3).join('; '),
  });

  // recent errors (max 10)
  const errorList = [];
  if (tests.failed > 0) {
    if (tr.failLines.length) for (const l of tr.failLines) errorList.push(`test: ${l}`);
    else errorList.push(`tests: ${tests.failed} failed`);
  }
  for (const c of checks) if (!c.ok && c.name !== 'tests_pass') errorList.push(`${c.name}: ${c.detail}`);
  const mem = loadMemory(env);
  for (const h of mem.history.slice(-5).reverse()) {
    if (!h.ok) errorList.push(`${h.kind}: ${h.detail}`);
  }
  const errors = [...new Set(errorList)].slice(0, 10);
  const failedChecks = checks.filter((c) => !c.ok).length;
  const check_summary = { total: checks.length, passed: checks.length - failedChecks, failed: failedChecks };

  return { version, tests, checks, check_summary, fingerprint: expectedFp, ci, errors, deps, timestamp, ms: Date.now() - started };
}

// ---------- decide ----------

export function tidyPlan(memory, now = new Date().toISOString()) {
  const mem = normalizeMemory(memory);
  const nowMs = Date.parse(now);
  const expiredBlocks = [];
  for (const b of mem.blocked) {
    if ((Number(b.failures) || 0) < BLOCK_AT) continue;
    if (b.until && Number.isFinite(nowMs) && Date.parse(b.until) <= nowMs) expiredBlocks.push(b);
  }
  const staleContexts = [];
  for (const [key, c] of Object.entries(mem.contexts)) {
    const t = Date.parse(c.last || '');
    if (Number.isFinite(nowMs) && Number.isFinite(t) && nowMs - t > CONTEXT_TTL_MS) staleContexts.push(key);
  }
  const staleSet = new Set(staleContexts);
  const orphanTrends = [];
  for (const [key, t] of Object.entries(mem.trends)) {
    if (staleSet.has(key)) continue;
    const hasContext = key.includes('|') && Object.prototype.hasOwnProperty.call(mem.contexts, key);
    const hasKind = !key.includes('|') && Object.prototype.hasOwnProperty.call(mem.stats, key);
    if (hasContext || hasKind) continue;
    const ts = Date.parse(t.last || '');
    if (Number.isFinite(nowMs) && Number.isFinite(ts) && nowMs - ts > CONTEXT_TTL_MS) orphanTrends.push(key);
  }
  return { expiredBlocks, staleContexts, orphanTrends };
}

export function decide(observation, memory = emptyMemory(), options = {}) {
  const mem = normalizeMemory(memory);
  const now = options.now || null;
  const map = new Map((observation?.checks || []).map((c) => [c.name, c]));
  const failed = (name) => map.has(name) && !map.get(name).ok;
  let totalTries = 0;
  for (const s of Object.values(mem.stats || {})) totalTries += Number(s?.tries) || 0;
  const cands = [];
  const add = (kind, context, reason, expected) => {
    const meta = KINDS[kind];
    if (!meta) return;
    const r = learnedRate(kind, mem, context, now);
    const base = meta.base;
    const streak = failureStreak(kind, mem, context, now);
    const penalty = 1 - STREAK_PENALTY * Math.min(streak, 3);
    const score = Number((base * (0.25 + 0.75 * r) * penalty).toFixed(4));
    const ctx = contextStats(mem, kind, context);
    const tries = ctx ? Number(ctx.tries) || 0 : 0;
    const trend = mem.trends[contextKey(kind, context)] || mem.trends[kind] || null;
    const effTries = effectiveTries(tries, trend ? trend.last : '', now);
    const ucb = Number((score + EXPLORE_C * base * Math.sqrt(Math.log(totalTries + 2) / (effTries + 1))).toFixed(4));
    const b = blockedEntry(mem, kind, context);
    const blocked = isBlocked(mem, kind, context, now);
    let cooldown = 0;
    if (blocked && b && b.until && now) {
      const nowMs = Date.parse(now);
      const untilMs = Date.parse(b.until);
      if (Number.isFinite(nowMs) && Number.isFinite(untilMs)) cooldown = Math.max(0, untilMs - nowMs);
    }
    cands.push({
      id: `${kind}:${context}`,
      kind,
      context,
      title: meta.title,
      reason,
      base,
      score,
      ucb,
      expected: expected || `check ${context} passes`,
      learned_rate: r,
      recent_rate: Number(recentRate(kind, mem, context, now).toFixed(4)),
      confidence: confidence(kind, mem, now).level,
      tries,
      streak,
      blocked,
      retry: !blocked && !!b,
      cooldown_ms: cooldown,
    });
  };

  if (failed('agent_memory')) add('repair_memory', 'agent_memory', map.get('agent_memory').detail, 'memory file is valid');
  if (failed('dist_build')) add('build_dist', 'dist_build', map.get('dist_build').detail, 'dist is fresh');
  if (failed('dist_assets')) add('build_dist', 'dist_assets', map.get('dist_assets').detail, 'dist has all required files');
  if (failed('version_sync')) add('sync_version', 'version_sync', map.get('version_sync').detail, 'all version spots match');
  if (failed('tests_pass')) add('run_tests', 'tests_pass', map.get('tests_pass').detail, 'unit tests pass');
  if (failed('test_script')) add('fix_test_script', 'test_script', map.get('test_script').detail, 'package scripts are complete');
  if (failed('deps_pinned')) add('pin_deps', 'deps_pinned', map.get('deps_pinned').detail, 'dependencies are pinned and in sync with package-lock.json');
  if (failed('readme_version')) add('fix_readme_version', 'readme_version', map.get('readme_version').detail, 'README has current version notes');
  if (failed('changelog')) add('add_changelog_entry', 'changelog', map.get('changelog').detail, 'CHANGELOG has current version at the top');
  if (failed('docs_stage')) add('add_evolution_stage', 'docs_stage', map.get('docs_stage').detail, 'EVOLUTION has current stage');
  if (failed('docs_index')) add('fix_docs_index', 'docs_index', map.get('docs_index').detail, 'README docs index matches EVOLUTION');
  if (failed('evolution_page')) add('add_evolution_page', 'evolution_page', map.get('evolution_page').detail, 'EVOLUTION page has current stage card and lead');
  if (failed('evolution_meta')) add('fix_evolution_meta', 'evolution_meta', map.get('evolution_meta').detail, `${EVOLUTION_PAGE} has social meta tags`);
  if (failed('menu_line')) add('fix_menu_line', 'menu_line', map.get('menu_line').detail, 'menu shows the repo agent line');
  if (failed('readme_agent')) add('fix_readme_agent', 'readme_agent', map.get('readme_agent').detail, 'README Repo agent section is complete');
  if (failed('readme_layout')) add('fix_readme_layout', 'readme_layout', map.get('readme_layout').detail, 'README layout lists agent files');
  if (failed('checksums')) add('refresh_checksums', 'checksums', map.get('checksums').detail, 'dist files match SHA256SUMS');
  if (failed('english_docs')) add('fix_english_docs', 'english_docs', map.get('english_docs').detail, 'docs are clean English');
  if (failed('license')) add('add_license', 'license', map.get('license').detail, 'README and LICENSE file both match MIT');
  if (failed('gitignore')) add('fix_gitignore', 'gitignore', map.get('gitignore').detail, '.gitignore has all ignore rules');
  if (failed('editorconfig')) add('add_editorconfig', 'editorconfig', map.get('editorconfig').detail, '.editorconfig has all editor rules');
  if (failed('package_license')) add('fix_package_license', 'package_license', map.get('package_license').detail, 'package.json license is MIT');
  if (failed('package_meta')) add('fix_package_meta', 'package_meta', map.get('package_meta').detail, 'package.json has homepage, repository and bugs links');
  if (failed('worker_docs')) add('fix_worker_docs', 'worker_docs', map.get('worker_docs').detail, 'README lists all worker routes');
  if (failed('node_version')) add('fix_node_version', 'node_version', map.get('node_version').detail, `${NVMRC_PATH} and package.json engines pin Node ${NODE_VERSION}`);
  if (failed('social_meta')) add('fix_social_meta', 'social_meta', map.get('social_meta').detail, 'index.html has social meta tags');

  if (!cands.length) {
    const plan = tidyPlan(mem, now || new Date().toISOString());
    if (plan.expiredBlocks.length || plan.staleContexts.length || plan.orphanTrends.length) {
      const parts = [];
      if (plan.expiredBlocks.length) parts.push(`${plan.expiredBlocks.length} expired block${plan.expiredBlocks.length === 1 ? '' : 's'}`);
      if (plan.staleContexts.length) parts.push(`${plan.staleContexts.length} old context${plan.staleContexts.length === 1 ? '' : 's'}`);
      if (plan.orphanTrends.length) parts.push(`${plan.orphanTrends.length} orphan trend${plan.orphanTrends.length === 1 ? '' : 's'}`);
      add('tidy_memory', 'agent_memory', `memory has ${parts.join(', ')}`, 'memory is tidy');
    }
  }

  cands.sort((a, b) => b.score - a.score || b.base - a.base || a.tries - b.tries || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
  return cands;
}

// ---------- act ----------

function writeIfChanged(env, rel, next, dryRun, changes) {
  const cur = readText(env, rel);
  if (cur === next) return false;
  if (!dryRun) env.write(rel, next);
  changes.push(rel);
  return true;
}

function actRepairMemory(env, dryRun) {
  const raw = readText(env, MEMORY_PATH);
  let next;
  if (raw === null) next = emptyMemory();
  else {
    try {
      next = normalizeMemory(JSON.parse(raw));
    } catch {
      next = emptyMemory();
    }
  }
  const text = JSON.stringify(next, null, 2) + '\n';
  if (raw === text) return { ok: true, changed: false, detail: 'memory file is already valid' };
  if (!dryRun) env.write(MEMORY_PATH, text);
  return { ok: true, changed: true, detail: `${dryRun ? 'would repair' : 'repaired'} ${MEMORY_PATH}` };
}

function actBuildDist(env, dryRun) {
  const version = readJson(env, 'package.json')?.version || '';
  const expectedFp = computeFingerprint(env);
  const dv = readJson(env, 'dist/version.json');
  const missingFiles = missingDistFiles(env);
  const fresh = !!dv && dv.version === version && !!expectedFp && dv.fingerprint === expectedFp && exists(env, 'dist/app.js') && missingFiles.length === 0;
  if (fresh) return { ok: true, changed: false, detail: `dist is already fresh at ${version}` };
  if (dryRun) {
    const why = !dv ? 'dist missing' : missingFiles.length ? 'dist missing files' : 'dist stale';
    return { ok: true, changed: true, detail: `would run node scripts/build.mjs (${why})` };
  }
  if (!exists(env, 'scripts/build.mjs')) return { ok: false, changed: false, detail: 'scripts/build.mjs is missing' };
  const res = env.run(env.nodePath || 'node', ['scripts/build.mjs'], { timeout: 120000 }) || {};
  const out = `${res.stdout || ''}${res.stderr || ''}`.trim();
  if (res.status !== 0) {
    const msg = (out || res.error || `exit ${res.status}`).split('\n').slice(-2).join(' ').slice(0, 200);
    return { ok: false, changed: false, detail: `build failed: ${msg}` };
  }
  const next = readJson(env, 'dist/version.json');
  const ok = !!next && next.version === version && next.fingerprint === expectedFp && exists(env, 'dist/app.js') && missingDistFiles(env).length === 0;
  if (!ok) return { ok: false, changed: true, detail: 'build ran but dist is not fresh' };
  return { ok: true, changed: true, detail: out.split('\n').filter(Boolean).pop() || `built v${version} -> dist/` };
}

function actSyncVersion(env, dryRun) {
  const version = readJson(env, 'package.json')?.version;
  if (!version) return { ok: false, changed: false, detail: 'package.json has no version' };
  const changes = [];
  const lockText = readText(env, 'package-lock.json');
  if (lockText !== null) {
    try {
      const lock = JSON.parse(lockText);
      let touched = false;
      if (lock.version !== version) {
        lock.version = version;
        touched = true;
      }
      if (lock.packages && lock.packages[''] && lock.packages[''].version !== version) {
        lock.packages[''].version = version;
        touched = true;
      }
      if (touched) writeIfChanged(env, 'package-lock.json', JSON.stringify(lock, null, 2) + '\n', dryRun, changes);
    } catch {}
  }
  const cfg = readText(env, 'src/config.js');
  if (cfg !== null) {
    const next = cfg.replace(/(export const VERSION = ')([^']*)(')/, `$1${version}$3`);
    if (next !== cfg) writeIfChanged(env, 'src/config.js', next, dryRun, changes);
  }
  const html = readText(env, 'index.html');
  if (html !== null) {
    const next = html.replace(/(id="ver-tag">v)([^<]*)(<)/, `$1${version}$3`);
    if (next !== html) writeIfChanged(env, 'index.html', next, dryRun, changes);
  }
  const evo = readText(env, 'public/evolution.html');
  if (evo !== null) {
    const next = evo.replace(/(WRAITH FC · v)([^ ·]*)( ·)/, `$1${version}$3`);
    if (next !== evo) writeIfChanged(env, 'public/evolution.html', next, dryRun, changes);
  }
  const toml = readText(env, 'wrangler.toml');
  if (toml !== null) {
    const next = toml.replace(/(APP_VERSION = ")([^"]*)(")/, `$1${version}$3`);
    if (next !== toml) writeIfChanged(env, 'wrangler.toml', next, dryRun, changes);
  }
  if (!changes.length) return { ok: true, changed: false, detail: `all version spots already match ${version}` };
  return { ok: true, changed: true, detail: `${dryRun ? 'would update' : 'updated'} ${changes.join(', ')} to ${version}` };
}

function actRunTests(env, dryRun) {
  if (dryRun) return { ok: true, changed: false, detail: `would run: ${TEST_COMMAND}` };
  const r = runUnitTests(env);
  if (r.error) return { ok: false, changed: false, detail: `unit tests did not run: ${r.error}` };
  if (r.total === 0) return { ok: false, changed: false, detail: 'unit tests produced no result' };
  if (r.failed > 0) {
    const first = r.failLines.length ? `: ${r.failLines[0]}` : '';
    return { ok: false, changed: false, detail: `${r.failed} of ${r.total} unit tests failed${first}` };
  }
  return { ok: true, changed: false, detail: `${r.passed}/${r.total} unit tests pass` };
}

function actFixReadmeVersion(env, dryRun) {
  const version = readJson(env, 'package.json')?.version;
  if (!version) return { ok: false, changed: false, detail: 'package.json has no version' };
  const readme = readText(env, 'README.md');
  if (readme === null) return { ok: false, changed: false, detail: 'README.md is missing' };
  const headingRe = new RegExp(`^## What is new in v${escapeRe(version)}[ \\t]*$`, 'm');
  const headingM = readme.match(headingRe);
  if (headingM) {
    const rest = readme.slice(headingM.index + headingM[0].length);
    const next = rest.search(/^## /m);
    const body = next === -1 ? rest : rest.slice(0, next);
    if ((body.match(/^\s*[-*]\s+\S/gm) || []).length > 0) {
      return { ok: true, changed: false, detail: `README already has notes for v${version}` };
    }
    const eol = readme.includes('\r\n') ? '\r\n' : '\n';
    const at = headingM.index + headingM[0].length;
    const after = readme.slice(at).replace(/^(?:[ \t]*\r?\n)+/, '');
    const nextText = `${readme.slice(0, at)}${eol}${eol}- See the [changelog](CHANGELOG.md) for the changes in this version.${eol}${eol}${after}`;
    writeIfChanged(env, 'README.md', nextText, dryRun, []);
    return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} a bullet to the v${version} README notes` };
  }
  let next = readme;
  const old = next.match(/^## What is new in v([0-9.]+)[ \t]*$/m);
  if (old) next = next.replace(old[0], `## What was new in v${old[1]}`);
  const block = `## What is new in v${version}\n\n- See the [changelog](CHANGELOG.md) for the changes in this version.\n\n`;
  if (/^## What was new in /m.test(next)) next = next.replace(/^## What was new in /m, `${block}## What was new in `);
  else if (/^## What is in the game[ \t]*$/m.test(next)) next = next.replace(/^## What is in the game[ \t]*$/m, `${block}## What is in the game`);
  else next = next.trimEnd() + '\n\n' + block.trimEnd() + '\n';
  writeIfChanged(env, 'README.md', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} v${version} notes to README` };
}

function actAddChangelogEntry(env, dryRun) {
  const version = readJson(env, 'package.json')?.version;
  if (!version) return { ok: false, changed: false, detail: 'package.json has no version' };
  const text = readText(env, 'CHANGELOG.md');
  if (text === null) return { ok: false, changed: false, detail: 'CHANGELOG.md is missing' };
  const headingRe = new RegExp(`^## ${escapeRe(version)}[ \\t]*$`, 'm');
  const headingM = text.match(headingRe);
  if (headingM) {
    const versions = [...text.matchAll(/^## (\d+\.\d+\.\d+)[ \t]*$/gm)].map((m) => m[1]);
    if (versions[0] === version) return { ok: true, changed: false, detail: `CHANGELOG already has ${version} at the top` };
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const rest = text.slice(headingM.index + headingM[0].length);
    const nextM = rest.search(/^## /m);
    const section = text.slice(headingM.index, nextM === -1 ? text.length : headingM.index + headingM[0].length + nextM);
    const joined = text.slice(0, headingM.index) + (nextM === -1 ? '' : text.slice(headingM.index + headingM[0].length + nextM));
    const without = eol === '\r\n' ? joined.replace(/(?:\r\n){3,}/g, '\r\n\r\n') : joined.replace(/\n{3,}/g, '\n\n');
    const first = without.match(/^## /m);
    const trimmed = section.replace(/\s+$/, '') + eol + eol;
    const moved = first ? without.slice(0, first.index) + trimmed + without.slice(first.index) : without.trimEnd() + eol + eol + trimmed;
    writeIfChanged(env, 'CHANGELOG.md', moved, dryRun, []);
    return { ok: true, changed: true, detail: `${dryRun ? 'would move' : 'moved'} CHANGELOG ${version} to the top` };
  }
  const entry = `## ${version}\n\n### Changed\n\n- Version ${version}.\n\n`;
  const first = text.match(/^## /m);
  const next = first ? text.slice(0, first.index) + entry + text.slice(first.index) : text.trimEnd() + '\n\n' + entry;
  writeIfChanged(env, 'CHANGELOG.md', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} CHANGELOG entry for ${version}` };
}

function actAddEvolutionStage(env, dryRun) {
  const version = readJson(env, 'package.json')?.version;
  if (!version) return { ok: false, changed: false, detail: 'package.json has no version' };
  const minor = version.split('.').slice(0, 2).join('.');
  const text = readText(env, 'docs/EVOLUTION.md');
  if (text === null) return { ok: false, changed: false, detail: 'docs/EVOLUTION.md is missing' };
  const stages = [...text.matchAll(/^## Stage (\d+)(?: \(v(\d+\.\d+)\))?/gm)];
  if (stages.some((m) => m[2] === minor)) return { ok: true, changed: false, detail: `EVOLUTION already has v${minor}` };
  const nextN = stages.reduce((a, m) => Math.max(a, Number(m[1])), 0) + 1;
  const block = `## Stage ${nextN} (v${minor}) — Update\n\n- Version ${version}.\n\n`;
  const next = /^## Try it\s*$/m.test(text) ? text.replace(/^## Try it\s*$/m, `${block}## Try it`) : text.trimEnd() + '\n\n' + block.trimEnd() + '\n';
  writeIfChanged(env, 'docs/EVOLUTION.md', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} EVOLUTION stage ${nextN} (v${minor})` };
}

function actFixDocsIndex(env, dryRun) {
  const version = readJson(env, 'package.json')?.version || '';
  const minor = version ? version.split('.').slice(0, 2).join('.') : '';
  const readme = readText(env, 'README.md');
  if (readme === null) return { ok: false, changed: false, detail: 'README.md is missing' };
  const evolution = readText(env, 'docs/EVOLUTION.md') || '';
  const stages = [...evolution.matchAll(/^## Stage (\d+)(?: \(v(\d+\.\d+)\))?/gm)];
  const latest = stages.reduce((a, m) => Math.max(a, Number(m[1])), 0);
  if (!latest) return { ok: false, changed: false, detail: 'docs/EVOLUTION.md has no stages' };
  let next = readme;
  if (/stage 1 to \d+/.test(next)) next = next.replace(/stage 1 to \d+/, `stage 1 to ${latest}`);
  if (minor && /docs\/EVOLUTION\.md\s+how the game grew \(v1\.0 -> v[0-9.]+\)/.test(next)) {
    next = next.replace(/(docs\/EVOLUTION\.md\s+how the game grew \(v1\.0 -> v)[0-9.]+(\))/, `$1${minor}$2`);
  }
  if (next === readme) return { ok: false, changed: false, detail: 'README has no docs index lines to fix' };
  writeIfChanged(env, 'README.md', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would set' : 'set'} README docs index to stage 1 to ${latest} and v${minor || '?'}` };
}

function actFixReadmeAgent(env, dryRun) {
  const readme = readText(env, 'README.md');
  if (readme === null) return { ok: false, changed: false, detail: 'README.md is missing' };
  const startM = readme.match(/^## Repo agent\s*$/m);
  let next;
  if (startM) {
    const start = startM.index;
    const rest = readme.slice(start + startM[0].length);
    const nextM = rest.match(/^## /m);
    const end = nextM ? start + startM[0].length + nextM.index : readme.length;
    const existing = readme.slice(start, end);
    if (AGENT_MARKERS.every((k) => existing.includes(k))) {
      return { ok: true, changed: false, detail: 'README Repo agent section is complete' };
    }
    next = readme.slice(0, start) + AGENT_SECTION + '\n' + readme.slice(end);
  } else {
    const lic = readme.match(/^## License\s*$/m);
    if (lic) next = readme.slice(0, lic.index) + AGENT_SECTION + '\n' + readme.slice(lic.index);
    else next = readme.trimEnd() + '\n\n' + AGENT_SECTION;
  }
  writeIfChanged(env, 'README.md', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would update' : 'updated'} README Repo agent section` };
}

function actFixReadmeLayout(env, dryRun) {
  const readme = readText(env, 'README.md');
  if (readme === null) return { ok: false, changed: false, detail: 'README.md is missing' };
  const block = layoutBlock(readme);
  if (!block) return { ok: false, changed: false, detail: 'README project layout block not found' };
  const eol = block.body.includes('\r\n') ? '\r\n' : '\n';
  const lines = block.body.split(/\r?\n/);
  const has = (s) => lines.some((l) => l.includes(s));
  if (!has('agent.js')) {
    const line = '  agent.js          repo agent: observe, decide, act and learn';
    const i = lines.findIndex((l) => /^\s+config\.js\b/.test(l));
    if (i >= 0) lines.splice(i + 1, 0, line);
    else lines.push(line);
  }
  const add = [];
  if (!has('tools/agent-cli.mjs')) add.push('tools/agent-cli.mjs  repo agent command line (run, status, reset-memory)');
  if (!has('tools/agent-env.mjs')) add.push('tools/agent-env.mjs  repo agent file and command helpers');
  if (!has('.agent/memory.json')) add.push('.agent/memory.json  repo agent memory (scores and history)');
  if (add.length) {
    const i = lines.findIndex((l) => /^worker\/index\.js\b/.test(l));
    if (i >= 0) lines.splice(i, 0, ...add);
    else lines.push(...add);
  }
  const fixedBody = lines.join(eol);
  if (fixedBody === block.body) return { ok: true, changed: false, detail: 'README layout already lists the agent files' };
  const next = readme.slice(0, block.start) + block.full.replace(block.body, fixedBody) + readme.slice(block.end);
  writeIfChanged(env, 'README.md', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would update' : 'updated'} README project layout with agent files` };
}

function actRefreshChecksums(env, dryRun) {
  if (!env.hashFile) return { ok: false, changed: false, detail: 'no file hash in this environment' };
  const files = listFiles(env, 'dist').map((p) => p.replace(/^dist\//, '')).filter((p) => p !== 'SHA256SUMS').sort();
  if (!files.length) return { ok: false, changed: false, detail: 'dist is not built yet' };
  const next = files.map((p) => `${env.hashFile(`dist/${p}`)}  ${p}`).join('\n') + '\n';
  const cur = readText(env, 'dist/SHA256SUMS');
  if (cur === next) return { ok: true, changed: false, detail: `SHA256SUMS already matches ${files.length} dist files` };
  if (!dryRun) env.write('dist/SHA256SUMS', next);
  return { ok: true, changed: true, detail: `${dryRun ? 'would refresh' : 'refreshed'} SHA256SUMS for ${files.length} dist files` };
}

function actFixEnglishDocs(env) {
  const hits = spanishHits(env);
  if (!hits.length) return { ok: true, changed: false, detail: 'docs are clean English' };
  const more = hits.length > 5 ? ` (+${hits.length - 5} more)` : '';
  return { ok: false, changed: false, detail: `manual rewrite needed: ${hits.slice(0, 5).join(', ')}${more}` };
}

const REQUIRED_SCRIPTS = {
  test: 'node --test tests/unit.test.mjs tests/agent.test.mjs',
  'test:unit': 'node --test tests/unit.test.mjs',
  'test:agent': 'node --test tests/agent.test.mjs',
  build: 'node scripts/build.mjs',
  agent: 'node tools/agent-cli.mjs run',
  'agent:status': 'node tools/agent-cli.mjs status',
};

function scriptOk(name, value) {
  if (name === 'test') return typeof value === 'string' && value.includes('tests/unit.test.mjs') && value.includes('tests/agent.test.mjs');
  return value === REQUIRED_SCRIPTS[name];
}

function actFixTestScript(env, dryRun) {
  const raw = readText(env, 'package.json');
  if (raw === null) return { ok: false, changed: false, detail: 'package.json is missing' };
  let pkg;
  try {
    pkg = JSON.parse(raw);
  } catch {
    return { ok: false, changed: false, detail: 'package.json is not valid JSON' };
  }
  if (!pkg.scripts || typeof pkg.scripts !== 'object' || Array.isArray(pkg.scripts)) pkg.scripts = {};
  const fixed = [];
  for (const [name, value] of Object.entries(REQUIRED_SCRIPTS)) {
    if (scriptOk(name, pkg.scripts[name])) continue;
    pkg.scripts[name] = value;
    fixed.push(name);
  }
  if (!fixed.length) return { ok: true, changed: false, detail: 'package scripts are already complete' };
  writeIfChanged(env, 'package.json', JSON.stringify(pkg, null, 2) + '\n', dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would fix' : 'fixed'} package scripts: ${fixed.join(', ')}` };
}

function htmlEscape(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function plainBullet(line) {
  return String(line)
    .replace(/^\s*[-*]\s+/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function whatsNewBullets(readme, version) {
  const m = readme.match(new RegExp(`^## What is new in v${escapeRe(version)}[ \\t]*$`, 'm'));
  if (!m) return [];
  const rest = readme.slice(m.index + m[0].length);
  const next = rest.search(/^## /m);
  const body = next === -1 ? rest : rest.slice(0, next);
  const out = [];
  for (const line of body.split(/\r?\n/)) {
    if (!/^\s*[-*]\s+/.test(line)) continue;
    let text = plainBullet(line);
    if (!text) continue;
    if (text.length > 220) {
      const cut = text.slice(0, 220);
      const sp = cut.lastIndexOf(' ');
      text = (sp > 120 ? cut.slice(0, sp) : cut).replace(/[,:;.\s]+$/, '');
    }
    out.push(text);
  }
  return out;
}

function actAddEvolutionPage(env, dryRun) {
  const version = readJson(env, 'package.json')?.version;
  if (!version) return { ok: false, changed: false, detail: 'package.json has no version' };
  const minor = version.split('.').slice(0, 2).join('.');
  const html = readText(env, 'public/evolution.html');
  if (html === null) return { ok: false, changed: false, detail: 'public/evolution.html is missing' };
  const evolution = readText(env, 'docs/EVOLUTION.md') || '';
  const stages = [...evolution.matchAll(/^## Stage (\d+)(?: \(v(\d+\.\d+)\))?/gm)].map((m) => ({ n: Number(m[1]), minor: m[2] || null }));
  const cur = stages.find((s) => s.minor === minor);
  const pageStages = [...html.matchAll(/STAGE (\d+) · v([0-9.]+) ·/g)].map((m) => ({ n: Number(m[1]), minor: m[2] }));
  const existing = pageStages.find((s) => s.minor === minor);
  const n = existing ? existing.n : cur ? cur.n : pageStages.reduce((a, s) => Math.max(a, s.n), 0) + 1;
  const readme = readText(env, 'README.md') || '';
  const bullets = whatsNewBullets(readme, version).slice(0, 4);
  const first = bullets.length ? bullets[0] : `version ${version} is out now`;
  const firstSentence = (first.split(/(?<=\.)\s+/)[0] || first).replace(/\.$/, '');
  const eol = html.includes('\r\n') ? '\r\n' : '\n';
  let next = html;
  const changes = [];
  if (!existing) {
    const list = bullets.length ? bullets : [`Version ${version} is out now.`];
    const card = [
      '    <section class="stage">',
      '      <div class="shot">',
      `        <span class="tag">STAGE ${n} · v${minor} · WHAT IS NEW</span>`,
      `        <img src="./shots/01-menu.jpg" alt="WRAITH FC v${htmlEscape(version)}" />`,
      '      </div>',
      '      <div>',
      `        <div class="kicker">STAGE ${n} · v${minor}</div>`,
      `        <h2>WHAT IS NEW IN v${minor}</h2>`,
      `        <p>WRAITH FC v${htmlEscape(version)} is out. Here is what is new:</p>`,
      '        <ul>',
      ...list.map((b) => `          <li>${htmlEscape(b)}</li>`),
      '        </ul>',
      '      </div>',
      '    </section>',
      '',
      '',
    ].join(eol);
    const footM = next.match(/^[ \t]*<div class="foot">/m);
    if (!footM) return { ok: false, changed: false, detail: 'public/evolution.html has no footer block' };
    const foot = footM.index;
    next = next.slice(0, foot) + card + next.slice(foot);
    changes.push(`stage ${n} card`);
  }
  const leadRe = /<p class="lead">([\s\S]*?)<\/p>/;
  const leadM = next.match(leadRe);
  if (leadM && !new RegExp(`Stage ${n} \\(v${escapeRe(minor)}\\)`).test(leadM[1])) {
    const sentence = ` Stage ${n} (v${minor}) is the latest update: ${firstSentence}.`;
    next = next.replace(leadRe, `<p class="lead">${leadM[1].trimEnd()}${sentence}</p>`);
    changes.push('lead paragraph');
  }
  if (!changes.length) return { ok: true, changed: false, detail: `EVOLUTION page already has Stage ${n} (v${minor})` };
  writeIfChanged(env, 'public/evolution.html', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} Stage ${n} (v${minor}) to public/evolution.html (${changes.join(', ')})` };
}

function actTidyMemory(env, dryRun, now) {
  const raw = readText(env, MEMORY_PATH);
  if (raw === null) return { ok: false, changed: false, detail: 'memory file is missing' };
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, changed: false, detail: 'memory file is not valid JSON' };
  }
  const mem = normalizeMemory(parsed);
  const plan = tidyPlan(mem, now);
  if (!plan.expiredBlocks.length && !plan.staleContexts.length && !plan.orphanTrends.length) return { ok: true, changed: false, detail: 'memory is already tidy' };
  const expired = new Set(plan.expiredBlocks.map((b) => contextKey(b.kind, b.context)));
  mem.blocked = mem.blocked.filter((b) => !expired.has(contextKey(b.kind, b.context)));
  for (const key of plan.staleContexts) {
    delete mem.contexts[key];
    delete mem.trends[key];
  }
  for (const key of plan.orphanTrends) delete mem.trends[key];
  const parts = [];
  if (plan.expiredBlocks.length) parts.push(`cleared ${plan.expiredBlocks.length} expired block${plan.expiredBlocks.length === 1 ? '' : 's'}`);
  if (plan.staleContexts.length) parts.push(`pruned ${plan.staleContexts.length} old context${plan.staleContexts.length === 1 ? '' : 's'}`);
  if (plan.orphanTrends.length) parts.push(`pruned ${plan.orphanTrends.length} orphan trend${plan.orphanTrends.length === 1 ? '' : 's'}`);
  const nextText = JSON.stringify(mem, null, 2) + '\n';
  if (!dryRun) env.write(MEMORY_PATH, nextText);
  return { ok: true, changed: true, detail: `${dryRun ? 'would tidy' : 'tidied'} memory: ${parts.join(', ')}` };
}

function actPinDeps(env, dryRun) {
  const pkgRaw = readText(env, 'package.json');
  const lockRaw = readText(env, 'package-lock.json');
  if (pkgRaw === null) return { ok: false, changed: false, detail: 'package.json is missing' };
  if (lockRaw === null) return { ok: false, changed: false, detail: 'package-lock.json is missing' };
  let pkg;
  let lock;
  try {
    pkg = JSON.parse(pkgRaw);
  } catch {
    return { ok: false, changed: false, detail: 'package.json is not valid JSON' };
  }
  try {
    lock = JSON.parse(lockRaw);
  } catch {
    return { ok: false, changed: false, detail: 'package-lock.json is not valid JSON' };
  }
  if (!lock.packages || typeof lock.packages !== 'object' || Array.isArray(lock.packages)) lock.packages = {};
  if (!lock.packages[''] || typeof lock.packages[''] !== 'object' || Array.isArray(lock.packages[''])) {
    lock.packages[''] = { name: pkg.name || 'app', version: pkg.version || '' };
  }
  const root = lock.packages[''];
  const missing = [];
  const fixedNames = [];
  for (const group of ['dependencies', 'devDependencies']) {
    const deps = pkg[group];
    if (!deps || typeof deps !== 'object' || Array.isArray(deps)) continue;
    for (const [name, spec] of Object.entries(deps)) {
      const locked = lock.packages[`node_modules/${name}`] && lock.packages[`node_modules/${name}`].version;
      if (!locked) {
        missing.push(name);
        continue;
      }
      if (String(spec) !== locked) {
        deps[name] = locked;
        fixedNames.push(`${name} ${spec} -> ${locked}`);
      }
    }
  }
  if (missing.length) return { ok: false, changed: false, detail: `no locked version for ${missing.join(', ')}` };
  let rootTouched = false;
  for (const group of ['dependencies', 'devDependencies']) {
    const deps = pkg[group] && typeof pkg[group] === 'object' && !Array.isArray(pkg[group]) ? pkg[group] : {};
    const cur = root[group] && typeof root[group] === 'object' && !Array.isArray(root[group]) ? root[group] : {};
    const names = Object.keys(deps);
    const same = names.length === Object.keys(cur).length && names.every((name) => cur[name] === deps[name]);
    if (!names.length) {
      if (group in root) {
        delete root[group];
        rootTouched = true;
      }
      continue;
    }
    if (!same) {
      root[group] = Object.fromEntries(Object.entries(deps).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
      rootTouched = true;
    }
  }
  if (!fixedNames.length && !rootTouched) return { ok: true, changed: false, detail: 'dependencies are already pinned and in sync' };
  const changes = [];
  if (fixedNames.length) writeIfChanged(env, 'package.json', JSON.stringify(pkg, null, 2) + '\n', dryRun, changes);
  if (rootTouched) writeIfChanged(env, 'package-lock.json', JSON.stringify(lock, null, 2) + '\n', dryRun, changes);
  const done = [];
  if (fixedNames.length) done.push(`pinned ${fixedNames.join(', ')}`);
  if (rootTouched) done.push('synced package-lock.json root specs');
  if (dryRun) {
    const verbs = [];
    if (fixedNames.length) verbs.push(`pin ${fixedNames.join(', ')}`);
    if (rootTouched) verbs.push('sync package-lock.json root specs');
    return { ok: true, changed: true, detail: `would ${verbs.join(' and ')}` };
  }
  return { ok: true, changed: true, detail: done.join(' and ') };
}

function actFixMenuLine(env, dryRun) {
  const html = readText(env, 'index.html');
  const menuJs = readText(env, 'src/menu.js');
  if (html === null) return { ok: false, changed: false, detail: 'index.html is missing' };
  if (menuJs === null) return { ok: false, changed: false, detail: 'src/menu.js is missing' };
  const done = [];
  const changes = [];
  const eol = html.includes('\r\n') ? '\r\n' : '\n';
  const strip = [
    '          <div class="agent-line" id="agent-line" aria-label="Repo agent status" title="Repo agent: last decision, hit rate and blocked actions">',
    '            <span class="agent-badge">REPO AGENT</span>',
    '            <span class="agent-text" id="agent-line-text">agent: nothing to do · hit rate 0% (0/0) · 0 blocked</span>',
    '          </div>',
  ].join(eol);
  const textM = html.match(/id="agent-line-text"[^>]*>([^<]*)</);
  const lineText = textM ? textM[1].trim() : '';
  const stripOk =
    /class="agent-line"[^>]*id="agent-line"/.test(html) &&
    html.includes('class="agent-badge"') &&
    /^agent: .+ · hit rate \d+% \(\d+\/\d+\) · \d+ blocked$/.test(lineText);
  if (!stripOk) {
    let nextHtml;
    const blockRe = /[ \t]*<div class="agent-line" id="agent-line"[\s\S]*?<\/div>\r?\n?/;
    if (blockRe.test(html)) nextHtml = html.replace(blockRe, `${strip}${eol}`);
    else {
      const tagLine = /([ \t]*<span class="brand-tag">[^\n]*<\/span>\r?\n)/;
      if (!tagLine.test(html)) return { ok: false, changed: false, detail: 'index.html has no brand row to hold the agent line' };
      nextHtml = html.replace(tagLine, `$1${strip}${eol}`);
    }
    writeIfChanged(env, 'index.html', nextHtml, dryRun, changes);
    done.push('index.html');
  }
  const eolJs = menuJs.includes('\r\n') ? '\r\n' : '\n';
  let nextJs = menuJs;
  const importRe = /import\s*\{[^}]*\bpanelLine\b[^}]*\}\s*from\s*['"]\.\/agent\.js['"]/;
  if (!importRe.test(nextJs)) {
    const imports = [...nextJs.matchAll(/^import .*$/gm)];
    if (imports.length) {
      const last = imports[imports.length - 1];
      const at = last.index + last[0].length;
      nextJs = nextJs.slice(0, at) + `${eolJs}import { panelLine } from './agent.js';` + nextJs.slice(at);
    } else {
      nextJs = `import { panelLine } from './agent.js';${eolJs}${nextJs}`;
    }
  }
  if (!nextJs.includes('agent-line-text') || !/\bpanelLine\s*\(/.test(nextJs)) {
    const setter = ["  const agentEl = $('agent-line-text');", '  if (agentEl) agentEl.textContent = panelLine();'].join(eolJs) + eolJs;
    const verLine = /([ \t]*\$\('ver-tag'\)\.textContent = `v\$\{VERSION\}`;\r?\n)/;
    if (verLine.test(nextJs)) nextJs = nextJs.replace(verLine, `$1${setter}`);
    else if (/export function initMenu\(app\) \{\r?\n/.test(nextJs)) nextJs = nextJs.replace(/(export function initMenu\(app\) \{\r?\n)/, `$1${setter}`);
    else return { ok: false, changed: false, detail: 'src/menu.js has no initMenu to fill the agent line' };
  }
  if (nextJs !== menuJs) {
    writeIfChanged(env, 'src/menu.js', nextJs, dryRun, changes);
    done.push('src/menu.js');
  }
  if (!done.length) return { ok: true, changed: false, detail: 'menu agent line is already wired' };
  return { ok: true, changed: true, detail: `${dryRun ? 'would fix' : 'fixed'} the menu agent line in ${done.join(', ')}` };
}

function actAddLicense(env, dryRun) {
  const readme = readText(env, 'README.md');
  if (readme === null) return { ok: false, changed: false, detail: 'README.md is missing' };
  const licenseText = readText(env, 'LICENSE');
  const problems = licenseProblemsOf(licenseText, readme);
  if (!problems.length) return { ok: true, changed: false, detail: 'MIT license and README section are already in place' };
  if (licenseText && licenseText.trim() && !/MIT License/.test(licenseText)) {
    return { ok: false, changed: false, detail: 'LICENSE exists but is not the MIT license' };
  }
  if (licenseText && licenseText.trim() && (!/Permission is hereby granted, free of charge/.test(licenseText) || !/Copyright \(c\) \d{4}/.test(licenseText))) {
    return { ok: false, changed: false, detail: 'LICENSE is not the full MIT license' };
  }
  const sec = licenseSection(readme);
  if (sec && !/\bMIT\b/.test(sec.body)) {
    return { ok: false, changed: false, detail: 'README License section does not say MIT' };
  }
  const changes = [];
  const done = [];
  if (!licenseText || !licenseText.trim()) {
    writeIfChanged(env, 'LICENSE', MIT_LICENSE, dryRun, changes);
    done.push('LICENSE');
  }
  if (!sec || !/\[LICENSE\]\(LICENSE\)/.test(sec.body)) {
    const eol = readme.includes('\r\n') ? '\r\n' : '\n';
    let next;
    if (!sec) next = `${readme.trimEnd()}${eol}${eol}## License${eol}${eol}MIT. See [LICENSE](LICENSE).${eol}`;
    else {
      const fixedBody = `${sec.body.replace(/\s+$/, '')} See [LICENSE](LICENSE).`;
      next = readme.slice(0, sec.start) + fixedBody + eol + eol + readme.slice(sec.end);
    }
    if (next !== readme) {
      writeIfChanged(env, 'README.md', next, dryRun, changes);
      done.push('README.md');
    }
  }
  if (!done.length) return { ok: true, changed: false, detail: 'MIT license and README section are already in place' };
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} ${done.join(' and ')}` };
}

function actFixGitignore(env, dryRun) {
  const raw = readText(env, '.gitignore');
  const missing = gitignoreMissing(env);
  if (!missing.length) return { ok: true, changed: false, detail: '.gitignore already has all ignore rules' };
  const cur = raw === null ? '' : raw;
  const eol = cur.includes('\r\n') ? '\r\n' : '\n';
  const base = cur.replace(/\s+$/, '');
  const next = `${base ? base + eol : ''}${missing.join(eol)}${eol}`;
  if (!dryRun) env.write('.gitignore', next);
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} .gitignore rules: ${missing.join(', ')}` };
}

function actAddEditorconfig(env, dryRun) {
  const state = editorconfigState(env);
  if (state.ok) return { ok: true, changed: false, detail: `.editorconfig already has all ${EDITORCONFIG_RULES.length} editor rules` };
  if (state.present) {
    return { ok: false, changed: false, detail: `.editorconfig exists but is missing rules: ${state.missing.join(', ')}` };
  }
  if (!dryRun) env.write(EDITORCONFIG_PATH, EDITORCONFIG);
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} ${EDITORCONFIG_PATH} (root, utf-8, lf, 2 spaces)` };
}

function actFixPackageLicense(env, dryRun) {
  const raw = readText(env, 'package.json');
  if (raw === null) return { ok: false, changed: false, detail: 'package.json is missing' };
  let pkg;
  try {
    pkg = JSON.parse(raw);
  } catch {
    return { ok: false, changed: false, detail: 'package.json is not valid JSON' };
  }
  const prev = typeof pkg.license === 'string' && pkg.license.trim() ? pkg.license.trim() : null;
  if (prev === 'MIT') return { ok: true, changed: false, detail: 'package.json license is already MIT' };
  const licenseText = readText(env, 'LICENSE') || '';
  if (!/MIT License/.test(licenseText)) return { ok: false, changed: false, detail: 'LICENSE is not the MIT license' };
  let next = pkg;
  if (prev === null) {
    next = {};
    let inserted = false;
    for (const [k, v] of Object.entries(pkg)) {
      next[k] = v;
      if (!inserted && k === 'description') {
        next.license = 'MIT';
        inserted = true;
      }
    }
    if (!inserted) next.license = 'MIT';
  } else {
    next.license = 'MIT';
  }
  if (!dryRun) env.write('package.json', JSON.stringify(next, null, 2) + '\n');
  return { ok: true, changed: true, detail: `${dryRun ? 'would set' : 'set'} package.json license to MIT${prev ? ` (was ${prev})` : ''}` };
}

function actFixWorkerDocs(env, dryRun) {
  const state = workerDocsState(env);
  if (state.reason) return { ok: false, changed: false, detail: state.reason };
  if (state.missingWorker.length) {
    return { ok: false, changed: false, detail: `worker/index.js is missing ${state.missingWorker.join(', ')}` };
  }
  if (!state.missingReadme.length) return { ok: true, changed: false, detail: `README already lists all ${WORKER_ROUTES.length} worker routes` };
  const readme = readText(env, 'README.md') || '';
  const eol = readme.includes('\r\n') ? '\r\n' : '\n';
  const lines = readme.split(/\r?\n/);
  const idx = lines.findIndex((l) => l.includes('The worker serves') && l.includes('`dist/`'));
  if (idx < 0) return { ok: false, changed: false, detail: 'README Deploy section has no worker routes line' };
  const list = state.missingReadme.map((r) => `\`${r}\``).join(', ');
  const suffix = state.missingReadme.length === 1 && state.missingReadme[0] === '/api/health' ? ' for health checks' : '';
  const sentence = `It also answers ${list}${suffix}.`;
  let line = lines[idx];
  const at = line.indexOf(' The worker has');
  if (at >= 0) line = `${line.slice(0, at)} ${sentence}${line.slice(at)}`;
  else line = `${line.trimEnd()} ${sentence}`;
  lines[idx] = line;
  const next = lines.join(eol);
  writeIfChanged(env, 'README.md', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} worker routes to README: ${state.missingReadme.join(', ')}` };
}

function actFixNodeVersion(env, dryRun) {
  const raw = readText(env, 'package.json');
  if (raw === null) return { ok: false, changed: false, detail: 'package.json is missing' };
  let pkg;
  try {
    pkg = JSON.parse(raw);
  } catch {
    return { ok: false, changed: false, detail: 'package.json is not valid JSON' };
  }
  const nvm = readText(env, NVMRC_PATH);
  const nvmOk = nvm !== null && nvm.trim() === NODE_VERSION;
  const engines = pkg && pkg.engines && typeof pkg.engines === 'object' && !Array.isArray(pkg.engines) ? pkg.engines : null;
  const engineOk = !!engines && engines.node === NODE_ENGINE;
  if (nvmOk && engineOk) return { ok: true, changed: false, detail: `${NVMRC_PATH} and package.json engines already pin Node ${NODE_VERSION}` };
  const done = [];
  if (!nvmOk) {
    writeIfChanged(env, NVMRC_PATH, `${NODE_VERSION}\n`, dryRun, []);
    done.push(NVMRC_PATH);
  }
  if (!engineOk) {
    let next = pkg;
    if (engines) {
      next.engines = { ...engines, node: NODE_ENGINE };
    } else {
      next = {};
      let inserted = false;
      for (const [k, v] of Object.entries(pkg)) {
        next[k] = v;
        if (!inserted && (k === 'license' || (!('license' in pkg) && k === 'description'))) {
          next.engines = { node: NODE_ENGINE };
          inserted = true;
        }
      }
      if (!inserted) next.engines = { node: NODE_ENGINE };
    }
    writeIfChanged(env, 'package.json', JSON.stringify(next, null, 2) + '\n', dryRun, []);
    done.push('package.json engines.node');
  }
  return { ok: true, changed: true, detail: `${dryRun ? 'would pin' : 'pinned'} Node ${NODE_VERSION} in ${done.join(' and ')}` };
}

function fixPageMeta(env, dryRun, rel, tags) {
  const state = pageMetaState(env, rel, tags);
  if (state.ok) return { ok: true, changed: false, detail: `${rel} already has social meta tags` };
  if (state.html === null) return { ok: false, changed: false, detail: `${rel} is missing` };
  if (!/<\/head>/i.test(state.html)) return { ok: false, changed: false, detail: `${rel} has no </head> tag` };
  let html = state.html;
  const added = [];
  const fixed = [];
  const pending = [];
  for (const tag of tags) {
    const cur = metaContent(html, tag.attr, tag.key);
    if (cur === null) {
      pending.push(tag);
      added.push(tag.key);
    } else if (cur !== tag.value) {
      const re = new RegExp(`(<meta\\s+${tag.attr}="${escapeRe(tag.key)}"\\s+content=")[^"]*(")`, 'i');
      html = html.replace(re, `$1${tag.value}$2`);
      fixed.push(tag.key);
    }
  }
  if (pending.length) {
    const eol = html.includes('\r\n') ? '\r\n' : '\n';
    const lines = html.split(/\r?\n/);
    const isSocial = (l) => /<meta\s+(property|name)="(og:|twitter:)/i.test(l);
    let anchor = -1;
    for (let i = 0; i < lines.length; i++) if (isSocial(lines[i])) anchor = i;
    if (anchor < 0) anchor = lines.findIndex((l) => /<meta\s+name="description"/i.test(l));
    if (anchor < 0) anchor = lines.findIndex((l) => /<title>/i.test(l));
    if (anchor < 0) anchor = lines.findIndex((l) => /<head>/i.test(l));
    if (anchor < 0) anchor = lines.findIndex((l) => /<\/head>/i.test(l)) - 1;
    if (anchor < 0) return { ok: false, changed: false, detail: `${rel} has no head tag to hold social meta tags` };
    const indent = (lines[anchor].match(/^\s*/) || ['  '])[0] || '  ';
    const newLines = pending.map((t) => `${indent}<meta ${t.attr}="${t.key}" content="${t.value}" />`);
    lines.splice(anchor + 1, 0, ...newLines);
    html = lines.join(eol);
  }
  if (!dryRun) env.write(rel, html);
  let detail;
  if (added.length && !fixed.length) detail = `${dryRun ? 'would add' : 'added'} social meta tags to ${rel}: ${added.join(', ')}`;
  else if (!added.length) detail = `${dryRun ? 'would fix' : 'fixed'} social meta tags in ${rel}: ${fixed.join(', ')}`;
  else detail = `${dryRun ? 'would update' : 'updated'} social meta tags in ${rel}: ${[...added, ...fixed].join(', ')}`;
  return { ok: true, changed: true, detail };
}

function actFixSocialMeta(env, dryRun) {
  return fixPageMeta(env, dryRun, 'index.html', SOCIAL_META);
}

function actFixEvolutionMeta(env, dryRun) {
  return fixPageMeta(env, dryRun, EVOLUTION_PAGE, EVOLUTION_META);
}

function actFixPackageMeta(env, dryRun) {
  const state = packageMetaState(env);
  if (state.ok) return { ok: true, changed: false, detail: 'package.json metadata is already complete' };
  if (state.raw === null) return { ok: false, changed: false, detail: 'package.json is missing' };
  let pkg;
  try {
    pkg = JSON.parse(state.raw);
  } catch {
    return { ok: false, changed: false, detail: 'package.json is not valid JSON' };
  }
  const meta = { homepage: SITE_URL, repository: { type: 'git', url: REPO_GIT }, bugs: { url: BUGS_URL } };
  let next;
  if (['homepage', 'repository', 'bugs'].some((k) => Object.prototype.hasOwnProperty.call(pkg, k))) {
    next = { ...pkg, ...meta };
  } else {
    const anchor = 'engines' in pkg ? 'engines' : 'license' in pkg ? 'license' : 'description' in pkg ? 'description' : null;
    next = {};
    let inserted = false;
    for (const [k, v] of Object.entries(pkg)) {
      next[k] = v;
      if (!inserted && anchor && k === anchor) {
        Object.assign(next, meta);
        inserted = true;
      }
    }
    if (!inserted) Object.assign(next, meta);
  }
  const text = JSON.stringify(next, null, 2) + '\n';
  if (text === state.raw) return { ok: true, changed: false, detail: 'package.json metadata is already complete' };
  if (!dryRun) env.write('package.json', text);
  const keys = [...state.missing, ...state.wrong];
  return { ok: true, changed: true, detail: `${dryRun ? 'would set' : 'set'} package.json metadata: ${keys.join(', ')}` };
}

export function act(candidate, options = {}) {
  const env = options.env || defaultEnv();
  const dryRun = !!options.dryRun;
  if (!candidate || !candidate.kind) return { ok: false, changed: false, detail: 'no candidate to act on' };
  if (!env || env.static) return { ok: false, changed: false, detail: 'this environment has no repo access (use the Node CLI)' };
  switch (candidate.kind) {
    case 'repair_memory':
      return actRepairMemory(env, dryRun);
    case 'build_dist':
      return actBuildDist(env, dryRun);
    case 'sync_version':
      return actSyncVersion(env, dryRun);
    case 'run_tests':
      return actRunTests(env, dryRun);
    case 'fix_test_script':
      return actFixTestScript(env, dryRun);
    case 'pin_deps':
      return actPinDeps(env, dryRun);
    case 'fix_readme_version':
      return actFixReadmeVersion(env, dryRun);
    case 'add_changelog_entry':
      return actAddChangelogEntry(env, dryRun);
    case 'add_evolution_stage':
      return actAddEvolutionStage(env, dryRun);
    case 'add_evolution_page':
      return actAddEvolutionPage(env, dryRun);
    case 'fix_menu_line':
      return actFixMenuLine(env, dryRun);
    case 'fix_docs_index':
      return actFixDocsIndex(env, dryRun);
    case 'fix_readme_agent':
      return actFixReadmeAgent(env, dryRun);
    case 'fix_readme_layout':
      return actFixReadmeLayout(env, dryRun);
    case 'refresh_checksums':
      return actRefreshChecksums(env, dryRun);
    case 'fix_english_docs':
      return actFixEnglishDocs(env, dryRun);
    case 'add_license':
      return actAddLicense(env, dryRun);
    case 'fix_gitignore':
      return actFixGitignore(env, dryRun);
    case 'add_editorconfig':
      return actAddEditorconfig(env, dryRun);
    case 'fix_package_license':
      return actFixPackageLicense(env, dryRun);
    case 'fix_worker_docs':
      return actFixWorkerDocs(env, dryRun);
    case 'fix_node_version':
      return actFixNodeVersion(env, dryRun);
    case 'fix_social_meta':
      return actFixSocialMeta(env, dryRun);
    case 'fix_evolution_meta':
      return actFixEvolutionMeta(env, dryRun);
    case 'fix_package_meta':
      return actFixPackageMeta(env, dryRun);
    case 'tidy_memory':
      return actTidyMemory(env, dryRun, options.now || new Date().toISOString());
    default:
      return { ok: false, changed: false, detail: `unknown action kind: ${candidate.kind}` };
  }
}

// ---------- learn ----------

export function learn(candidate, result, options = {}) {
  const env = options.env || defaultEnv();
  const now = options.now || new Date().toISOString();
  const memory = loadMemory(env);
  const next = applyLearning(memory, candidate, result, now);
  if (env && env.write) saveMemory(env, next);
  return memorySummary(next);
}

// ---------- cycle and status ----------

function bestUcb(cands) {
  return (
    cands
      .slice()
      .sort((a, b) => b.ucb - a.ucb || b.score - a.score || a.tries - b.tries || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0))[0] || null
  );
}

export function run_cycle(options = {}) {
  const env = options.env || defaultEnv();
  const dryRun = !!options.dryRun;
  const now = options.now || new Date().toISOString();
  const observation = observe({ env, now, allowCacheWrite: !dryRun && options.allowCacheWrite !== false });
  const memory = loadMemory(env);
  const candidates = decide(observation, memory, { now });
  const blocked = candidates.filter((c) => c.blocked);
  const available = candidates.filter((c) => !c.blocked);
  const clean = available.filter((c) => c.streak === 0);
  let chosen = null;
  let explored = false;
  if (available.length) {
    const top = available[0];
    chosen = top;
    if (blocked.length) {
      chosen = bestUcb(clean) || top;
      explored = true;
    } else if (top.streak > 0) {
      const alt = bestUcb(clean.filter((c) => c.kind !== top.kind));
      if (alt) {
        chosen = alt;
        explored = true;
      }
    }
    if (explored) chosen = { ...chosen, explored: true };
  }
  let result = null;
  let summary = memorySummary(memory);
  if (chosen) {
    result = act(chosen, { env, dryRun, now });
    if (!dryRun) summary = learn(chosen, result, { env, now });
  }
  if (!dryRun) {
    const mem = loadMemory(env);
    const failed = observation.checks.filter((c) => !c.ok).map((c) => c.name);
    mem.cycles = (Number(mem.cycles) || 0) + 1;
    mem.last_cycle = {
      ts: now,
      version: observation.version,
      passed: observation.checks.length - failed.length,
      failed: failed.length,
      failing: failed,
    };
    const saved = saveMemory(env, mem);
    summary = memorySummary(saved);
  }
  const report_line = `agent: ${chosen ? chosen.title : 'nothing to do'} · hit rate ${summary.hit_rate_percent}% (${summary.wins}/${summary.tries}) · ${summary.blocked_count} blocked`;
  return {
    observation,
    candidates,
    chosen,
    result,
    memory: summary,
    report_line,
    dry_run: dryRun,
    explored,
    retry: !!(chosen && chosen.retry),
    skipped: blocked.map((c) => ({ id: c.id, kind: c.kind, context: c.context, title: c.title })),
  };
}

export function status(options = {}) {
  const env = options.env || defaultEnv();
  return memorySummary(loadMemory(env), options.now || null);
}

export function panelLine(memory = null) {
  const mem = memory ? normalizeMemory(memory) : loadMemory(defaultEnv());
  return lineFromSummary(memorySummary(mem));
}

export function createAgent(env) {
  return {
    observe: () => observe({ env }),
    decide: (observation, options = {}) => decide(observation, loadMemory(env), options),
    act: (candidate, options = {}) => act(candidate, { ...options, env }),
    learn: (candidate, result, options = {}) => learn(candidate, result, { ...options, env }),
    run_cycle: (options = {}) => run_cycle({ ...options, env }),
    status: () => status({ env }),
  };
}
