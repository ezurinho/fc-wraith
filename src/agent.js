// Repo agent core for WRAITH FC. No LLM and no network: observe, decide, act, learn.
// Pure JS so the same module runs in Node (tools/agent-cli.mjs) and in the game bundle.

export const MEMORY_PATH = '.agent/memory.json';
export const HISTORY_CAP = 200;
export const BLOCK_AT = 2;
export const TEST_COMMAND = 'node --test tests/unit.test.mjs';
export const TEST_FILES = ['tests/unit.test.mjs'];

export const KINDS = {
  repair_memory: { title: 'repair agent memory', base: 0.98 },
  sync_version: { title: 'sync version files', base: 0.96 },
  build_dist: { title: 'build dist', base: 0.95 },
  run_tests: { title: 're-run unit tests', base: 0.9 },
  fix_readme_version: { title: 'update README release notes', base: 0.85 },
  add_changelog_entry: { title: 'add CHANGELOG entry', base: 0.84 },
  add_evolution_stage: { title: 'add EVOLUTION stage', base: 0.82 },
  fix_docs_index: { title: 'fix README docs index', base: 0.8 },
  fix_readme_agent: { title: 'update README Repo agent section', base: 0.78 },
  fix_readme_layout: { title: 'update README project layout', base: 0.76 },
  refresh_checksums: { title: 'refresh dist checksums', base: 0.72 },
  fix_english_docs: { title: 'fix English docs', base: 0.6 },
};

export const CHECK_NAMES = [
  'agent_memory',
  'dist_build',
  'version_sync',
  'tests_pass',
  'readme_version',
  'changelog',
  'docs_stage',
  'docs_index',
  'readme_agent',
  'readme_layout',
  'checksums',
  'english_docs',
];

const AGENT_MARKERS = [
  'OBSERVE',
  'DECIDE',
  'ACT',
  'LEARN',
  'node tools/agent-cli.mjs run',
  'node tools/agent-cli.mjs status',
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

- **OBSERVE**: read the repo signals: version spots, tests, docs, dist build, checksums, dependencies and memory.
- **DECIDE**: rank safe actions with rules. Each score is \`base * (0.25 + 0.75 * success rate)\`, so actions that worked before move up.
- **ACT**: run the best action (sync version files, build dist, refresh checksums, fix docs, re-run tests). Actions are idempotent and safe.
- **LEARN**: save every outcome in \`.agent/memory.json\`. An action that fails twice for the same check is blocked and left alone until a success clears it.

CLI:

\`\`\`bash
node tools/agent-cli.mjs run             # one cycle: observe, decide, act, learn
node tools/agent-cli.mjs run --dry-run   # show what it would do, no writes
node tools/agent-cli.mjs status          # hit rate, per-kind stats and blocked list
node tools/agent-cli.mjs reset-memory    # archive memory and start fresh
\`\`\`

Add \`--json\` to \`run\`, \`status\` or \`observe\` for machine output.

The memory file is \`.agent/memory.json\` (stats, blocked list and the last 200 actions). The main menu shows the same line in the game:

\`\`\`
agent: build dist · hit rate 100% (2/2) · 0 blocked
\`\`\`
`;

// ---------- memory ----------

export function emptyMemory() {
  return { version: 1, stats: {}, blocked: [], history: [] };
}

export function normalizeMemory(raw) {
  const mem = emptyMemory();
  if (!raw || typeof raw !== 'object') return mem;
  if (raw.stats && typeof raw.stats === 'object') {
    for (const [kind, s] of Object.entries(raw.stats)) {
      if (!s || typeof s !== 'object') continue;
      mem.stats[kind] = {
        wins: Number(s.wins) || 0,
        losses: Number(s.losses) || 0,
        tries: Number(s.tries) || 0,
        last: typeof s.last === 'string' ? s.last : '',
      };
    }
  }
  if (Array.isArray(raw.blocked)) {
    for (const b of raw.blocked) {
      if (!b || typeof b.kind !== 'string' || typeof b.context !== 'string') continue;
      mem.blocked.push({
        kind: b.kind,
        context: b.context,
        failures: Number(b.failures) || BLOCK_AT,
        since: typeof b.since === 'string' ? b.since : '',
      });
    }
  }
  if (Array.isArray(raw.history)) {
    for (const h of raw.history) {
      if (!h || typeof h.kind !== 'string') continue;
      mem.history.push({
        ts: typeof h.ts === 'string' ? h.ts : '',
        kind: h.kind,
        context: typeof h.context === 'string' ? h.context : '',
        score: Number(h.score) || 0,
        ok: !!h.ok,
        detail: typeof h.detail === 'string' ? h.detail : '',
      });
    }
    if (mem.history.length > HISTORY_CAP) mem.history = mem.history.slice(-HISTORY_CAP);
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

export function hitRate(memory) {
  const t = totals(memory);
  return t.tries > 0 ? t.wins / t.tries : 0;
}

export function blockedCount(memory) {
  return (memory?.blocked || []).filter((b) => (Number(b.failures) || 0) >= BLOCK_AT).length;
}

export function isBlocked(memory, kind, context) {
  return (memory?.blocked || []).some((b) => b.kind === kind && b.context === context && (Number(b.failures) || 0) >= BLOCK_AT);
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

export function memorySummary(memory) {
  const mem = normalizeMemory(memory);
  const t = totals(mem);
  const hr = t.tries > 0 ? t.wins / t.tries : 0;
  return {
    hit_rate: hr,
    hit_rate_percent: formatPercent(hr),
    wins: t.wins,
    losses: t.losses,
    tries: t.tries,
    per_kind: mem.stats,
    blocked: mem.blocked,
    blocked_count: blockedCount(mem),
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
  mem.history.push({
    ts: now,
    kind: candidate.kind,
    context: candidate.context,
    score: Number(candidate.score) || 0,
    ok,
    detail,
  });
  if (mem.history.length > HISTORY_CAP) mem.history = mem.history.slice(-HISTORY_CAP);

  const s = mem.stats[candidate.kind] || (mem.stats[candidate.kind] = { wins: 0, losses: 0, tries: 0, last: '' });
  s.tries += 1;
  if (ok) s.wins += 1;
  else s.losses += 1;
  s.last = now;

  const same = (b) => b.kind === candidate.kind && b.context === candidate.context;
  if (ok) {
    mem.blocked = mem.blocked.filter((b) => !same(b));
  } else {
    let failures = 0;
    for (let i = mem.history.length - 1; i >= 0; i--) {
      const h = mem.history[i];
      if (h.kind !== candidate.kind || h.context !== candidate.context) continue;
      if (h.ok) break;
      failures += 1;
    }
    const existing = mem.blocked.find(same);
    if (failures >= BLOCK_AT) {
      if (existing) existing.failures = failures;
      else mem.blocked.push({ kind: candidate.kind, context: candidate.context, failures, since: now });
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

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------- observe ----------

function runUnitTests(env) {
  const out = { total: 0, passed: 0, failed: 0, skipped: 0, command: TEST_COMMAND, error: null, failLines: [] };
  if (!env || !env.run) {
    out.error = 'no command runner';
    return out;
  }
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
  if (res.error) out.error = String(res.error);
  else if (res.status !== 0 && out.total === 0) {
    out.error = (res.stderr || res.stdout || `exit ${res.status}`).trim().split('\n').slice(-2).join(' ').slice(0, 160);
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

export function observe(options = {}) {
  const env = options.env || defaultEnv();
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
  const badSpots = spots.filter((s) => !s.ok);
  const versionSyncOk = !!version && badSpots.length === 0;
  const versionSyncDetail = !version
    ? 'package.json has no version'
    : versionSyncOk
      ? `${spots.length + 1} version spots match ${version}`
      : badSpots.slice(0, 3).map((s) => `${s.name} ${s.value ?? 'missing'} != ${version}`).join('; ');
  checks.push({ name: 'version_sync', ok: versionSyncOk, detail: versionSyncDetail });

  // changelog
  const changelogOk = !!version && new RegExp(`^## ${escapeRe(version)}\\s*$`, 'm').test(changelog);
  checks.push({
    name: 'changelog',
    ok: changelogOk,
    detail: changelogOk ? `CHANGELOG has ${version}` : `CHANGELOG is missing ${version || 'the current version'}`,
  });

  // readme version notes
  const readmeVersionOk = !!version && new RegExp(`^## What is new in v${escapeRe(version)}\\s*$`, 'm').test(readme);
  checks.push({
    name: 'readme_version',
    ok: readmeVersionOk,
    detail: readmeVersionOk ? `README has notes for v${version}` : `README has no "What is new in v${version || '?'}" section`,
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

  // English docs
  const hits = spanishHits(env);
  checks.push({
    name: 'english_docs',
    ok: hits.length === 0,
    detail: hits.length === 0 ? 'docs are clean English' : `non-English lines: ${hits.slice(0, 4).join(', ')}${hits.length > 4 ? ` (+${hits.length - 4} more)` : ''}`,
  });

  // unit tests
  const tr = runUnitTests(env);
  const tests = { total: tr.total, passed: tr.passed, failed: tr.failed, skipped: tr.skipped, command: TEST_COMMAND };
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
  if (workflows.length && env.run && env.ghPath) {
    const res = env.run(env.ghPath, ['run', 'list', '--limit', '1', '--json', 'status,conclusion,name'], { timeout: 8000 });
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

  return { version, tests, checks, ci, errors, deps, timestamp };
}

// ---------- decide ----------

export function decide(observation, memory = emptyMemory()) {
  const mem = normalizeMemory(memory);
  const map = new Map((observation?.checks || []).map((c) => [c.name, c]));
  const failed = (name) => map.has(name) && !map.get(name).ok;
  const cands = [];
  const add = (kind, context, reason, expected) => {
    const meta = KINDS[kind];
    if (!meta) return;
    const r = rate(kind, mem);
    const base = meta.base;
    const score = Number((base * (0.25 + 0.75 * r)).toFixed(4));
    cands.push({
      id: `${kind}:${context}`,
      kind,
      context,
      title: meta.title,
      reason,
      base,
      score,
      expected: expected || `check ${context} passes`,
    });
  };

  if (failed('agent_memory')) add('repair_memory', 'agent_memory', map.get('agent_memory').detail, 'memory file is valid');
  if (failed('dist_build')) add('build_dist', 'dist_build', map.get('dist_build').detail, 'dist is fresh');
  if (failed('version_sync')) add('sync_version', 'version_sync', map.get('version_sync').detail, 'all version spots match');
  if (failed('tests_pass')) add('run_tests', 'tests_pass', map.get('tests_pass').detail, 'unit tests pass');
  if (failed('readme_version')) add('fix_readme_version', 'readme_version', map.get('readme_version').detail, 'README has current version notes');
  if (failed('changelog')) add('add_changelog_entry', 'changelog', map.get('changelog').detail, 'CHANGELOG has current version');
  if (failed('docs_stage')) add('add_evolution_stage', 'docs_stage', map.get('docs_stage').detail, 'EVOLUTION has current stage');
  if (failed('docs_index')) add('fix_docs_index', 'docs_index', map.get('docs_index').detail, 'README docs index matches EVOLUTION');
  if (failed('readme_agent')) add('fix_readme_agent', 'readme_agent', map.get('readme_agent').detail, 'README Repo agent section is complete');
  if (failed('readme_layout')) add('fix_readme_layout', 'readme_layout', map.get('readme_layout').detail, 'README layout lists agent files');
  if (failed('checksums')) add('refresh_checksums', 'checksums', map.get('checksums').detail, 'dist files match SHA256SUMS');
  if (failed('english_docs')) add('fix_english_docs', 'english_docs', map.get('english_docs').detail, 'docs are clean English');

  cands.sort((a, b) => b.score - a.score || b.base - a.base || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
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
  const fresh = !!dv && dv.version === version && !!expectedFp && dv.fingerprint === expectedFp && exists(env, 'dist/app.js');
  if (fresh) return { ok: true, changed: false, detail: `dist is already fresh at ${version}` };
  if (dryRun) return { ok: true, changed: true, detail: `would run node scripts/build.mjs (dist ${dv ? 'stale' : 'missing'})` };
  if (!exists(env, 'scripts/build.mjs')) return { ok: false, changed: false, detail: 'scripts/build.mjs is missing' };
  const res = env.run(env.nodePath || 'node', ['scripts/build.mjs'], { timeout: 120000 }) || {};
  const out = `${res.stdout || ''}${res.stderr || ''}`.trim();
  if (res.status !== 0) {
    const msg = (out || res.error || `exit ${res.status}`).split('\n').slice(-2).join(' ').slice(0, 200);
    return { ok: false, changed: false, detail: `build failed: ${msg}` };
  }
  const next = readJson(env, 'dist/version.json');
  const ok = !!next && next.version === version && next.fingerprint === expectedFp && exists(env, 'dist/app.js');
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
  if (new RegExp(`^## What is new in v${escapeRe(version)}\\s*$`, 'm').test(readme)) {
    return { ok: true, changed: false, detail: `README already has notes for v${version}` };
  }
  let next = readme;
  const old = next.match(/^## What is new in v([0-9.]+)\s*$/m);
  if (old) next = next.replace(old[0], `## What was new in v${old[1]}`);
  const block = `## What is new in v${version}\n\n- See the [changelog](CHANGELOG.md) for the changes in this version.\n\n`;
  if (/^## What was new in /m.test(next)) next = next.replace(/^## What was new in /m, `${block}## What was new in `);
  else if (/^## What is in the game\s*$/m.test(next)) next = next.replace(/^## What is in the game\s*$/m, `${block}## What is in the game`);
  else next = next.trimEnd() + '\n\n' + block.trimEnd() + '\n';
  writeIfChanged(env, 'README.md', next, dryRun, []);
  return { ok: true, changed: true, detail: `${dryRun ? 'would add' : 'added'} v${version} notes to README` };
}

function actAddChangelogEntry(env, dryRun) {
  const version = readJson(env, 'package.json')?.version;
  if (!version) return { ok: false, changed: false, detail: 'package.json has no version' };
  const text = readText(env, 'CHANGELOG.md');
  if (text === null) return { ok: false, changed: false, detail: 'CHANGELOG.md is missing' };
  if (new RegExp(`^## ${escapeRe(version)}\\s*$`, 'm').test(text)) {
    return { ok: true, changed: false, detail: `CHANGELOG already has ${version}` };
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
    case 'fix_readme_version':
      return actFixReadmeVersion(env, dryRun);
    case 'add_changelog_entry':
      return actAddChangelogEntry(env, dryRun);
    case 'add_evolution_stage':
      return actAddEvolutionStage(env, dryRun);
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

export function run_cycle(options = {}) {
  const env = options.env || defaultEnv();
  const dryRun = !!options.dryRun;
  const now = options.now || new Date().toISOString();
  const observation = observe({ env, now });
  const memory = loadMemory(env);
  const candidates = decide(observation, memory);
  const blocked = candidates.filter((c) => isBlocked(memory, c.kind, c.context));
  const available = candidates.filter((c) => !isBlocked(memory, c.kind, c.context));
  const chosen = available.length ? available[0] : null;
  let result = null;
  let summary = memorySummary(memory);
  if (chosen) {
    result = act(chosen, { env, dryRun });
    if (!dryRun) summary = learn(chosen, result, { env, now });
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
    skipped: blocked.map((c) => ({ id: c.id, kind: c.kind, context: c.context, title: c.title })),
  };
}

export function status(options = {}) {
  const env = options.env || defaultEnv();
  return memorySummary(loadMemory(env));
}

export function panelLine(memory = null) {
  const mem = memory ? normalizeMemory(memory) : loadMemory(defaultEnv());
  return lineFromSummary(memorySummary(mem));
}

export function createAgent(env) {
  return {
    observe: () => observe({ env }),
    decide: (observation) => decide(observation, loadMemory(env)),
    act: (candidate, options = {}) => act(candidate, { ...options, env }),
    learn: (candidate, result, options = {}) => learn(candidate, result, { ...options, env }),
    run_cycle: (options = {}) => run_cycle({ ...options, env }),
    status: () => status({ env }),
  };
}
