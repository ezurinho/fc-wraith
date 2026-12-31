// Tests for the WRAITH FC repo agent: learning, memory, actions, CLI and the real cycle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createNodeEnv } from '../tools/agent-env.mjs';
import {
  emptyMemory,
  normalizeMemory,
  rate,
  recentRate,
  contextRate,
  learnedRate,
  failureStreak,
  confidence,
  contextConfidence,
  cooldownMs,
  blockedEntry,
  hitRate,
  totals,
  blockedCount,
  isBlocked,
  decide,
  act,
  learn,
  run_cycle,
  status,
  observe,
  panelLine,
  lineFromSummary,
  memorySummary,
  applyLearning,
  computeFingerprint,
  loadMemory,
  tidyPlan,
  KINDS,
  CHECK_NAMES,
  MEMORY_PATH,
  TEST_CACHE_PATH,
  HISTORY_CAP,
  BLOCK_AT,
  BLOCK_COOLDOWN_MS,
  BLOCK_COOLDOWN_MAX_MS,
  CONTEXT_TTL_MS,
  STREAK_TTL_MS,
  RECENCY_ALPHA,
  FLIP_ALPHA,
  RECENCY_HALF_LIFE_MS,
  GITIGNORE_RULES,
  DIST_REQUIRED,
  EXPLORE_C,
  EDITORCONFIG_PATH,
  EDITORCONFIG_RULES,
  EDITORCONFIG,
  WORKER_ROUTES,
  NODE_VERSION,
  NODE_ENGINE,
  NVMRC_PATH,
  SITE_URL,
  OG_IMAGE,
  SOCIAL_META,
  REPO_URL,
  REPO_GIT,
  BUGS_URL,
  STREAK_PENALTY,
  EVOLUTION_PAGE,
  EVOLUTION_TITLE,
  EVOLUTION_DESCRIPTION,
  EVOLUTION_META,
  effectiveTries,
  recentForm,
} from '../src/agent.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TAP_PASS = '# tests 111\n# pass 111\n# fail 0\n# skipped 0\n';

function memEnv(initial = {}) {
  const files = new Map(Object.entries(initial));
  return {
    files,
    read: (p) => (files.has(p) ? files.get(p) : null),
    write: (p, c) => { files.set(p, c); },
    exists: (p) => files.has(p),
    list: (dir) => [...files.keys()].filter((p) => p.startsWith(`${dir.replace(/\/+$/, '')}/`)).sort(),
    hash: (s) => createHash('sha256').update(String(s)).digest('hex'),
    hashFile: (p) => createHash('sha256').update(files.get(p) || '').digest('hex'),
    run: () => ({ status: 1, stdout: '', stderr: 'no runner' }),
  };
}

function sha256(data) {
  return createHash('sha256').update(data).digest('hex');
}

function writeChecksums(dist) {
  const files = [];
  const walk = (dir, prefix) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), rel);
      else if (rel !== 'SHA256SUMS') files.push(rel);
    }
  };
  walk(dist, '');
  files.sort();
  writeFileSync(path.join(dist, 'SHA256SUMS'), files.map((rel) => `${sha256(readFileSync(path.join(dist, rel)))}  ${rel}`).join('\n') + '\n');
}

function writeDist(dir, version, fingerprint) {
  const dist = path.join(dir, 'dist');
  mkdirSync(path.join(dist, 'fonts'), { recursive: true });
  writeFileSync(path.join(dist, 'app.js'), '// test build\n');
  writeFileSync(path.join(dist, 'index.html'), readFileSync(path.join(dir, 'index.html')));
  writeFileSync(path.join(dist, 'styles.css'), 'body {}\n');
  writeFileSync(path.join(dist, 'evolution.html'), readFileSync(path.join(dir, 'public/evolution.html')));
  writeFileSync(path.join(dist, 'fonts/fonts.css'), '/* fonts */\n');
  writeFileSync(path.join(dist, 'version.json'), JSON.stringify({ name: 'WRAITH FC', version, built: '2026-12-29T00:00:00.000Z', fingerprint }));
  writeChecksums(dist);
}

const COPY = ['package.json', 'package-lock.json', 'CHANGELOG.md', 'README.md', 'LICENSE', '.gitignore', '.editorconfig', '.nvmrc', 'wrangler.toml', 'index.html', 'public/evolution.html', 'docs/EVOLUTION.md', 'worker/index.js', 'src', 'tests/unit.test.mjs'];

function makeFixture(opts = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'fcw-agent-'));
  for (const rel of COPY) {
    const src = path.join(ROOT, rel);
    const dst = path.join(dir, rel);
    mkdirSync(path.dirname(dst), { recursive: true });
    cpSync(src, dst, { recursive: true });
  }
  const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const lockPath = path.join(dir, 'package-lock.json');
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  lock.version = pkg.version;
  if (lock.packages && lock.packages['']) {
    lock.packages[''].version = pkg.version;
    const pkgDeps = pkg.dependencies && typeof pkg.dependencies === 'object' ? pkg.dependencies : {};
    const pkgDev = pkg.devDependencies && typeof pkg.devDependencies === 'object' ? pkg.devDependencies : {};
    if (Object.keys(pkgDeps).length) lock.packages[''].dependencies = { ...pkgDeps };
    else delete lock.packages[''].dependencies;
    if (Object.keys(pkgDev).length) lock.packages[''].devDependencies = { ...pkgDev };
    else delete lock.packages[''].devDependencies;
  }
  writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
  const baseEnv = createNodeEnv(dir);
  if (opts.dist !== false) writeDist(dir, pkg.version, computeFingerprint(baseEnv));
  mkdirSync(path.join(dir, '.agent'), { recursive: true });
  writeFileSync(path.join(dir, MEMORY_PATH), JSON.stringify(emptyMemory(), null, 2) + '\n');
  if (opts.mutate) opts.mutate(dir);
  let runResult = { status: 0, stdout: TAP_PASS, stderr: '', error: null };
  const env = opts.realTests ? baseEnv : {
    ...baseEnv,
    run: () => ({ ...runResult }),
  };
  return {
    dir,
    env,
    setRunResult(r) { runResult = r; },
    cleanup() { rmSync(dir, { recursive: true, force: true }); },
  };
}

function snapshot(dir) {
  const out = {};
  const walk = (d, prefix) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(d, e.name), rel);
      else out[rel] = sha256(readFileSync(path.join(d, e.name)));
    }
  };
  walk(dir, '');
  return out;
}

function check(name, ok, detail = 'x') {
  return { name, ok, detail };
}

function allPassingChecks() {
  return CHECK_NAMES.map((n) => check(n, true, 'ok'));
}

// ---------- learning loop ----------

test('agent: initial rate is 0.5 and candidate scores use it', () => {
  const mem = emptyMemory();
  assert.equal(rate('build_dist', mem), 0.5);
  assert.equal(rate('anything_new', mem), 0.5);
  assert.equal(hitRate(mem), 0);
  assert.equal(blockedCount(mem), 0);

  const obs = { checks: [check('dist_build', false, 'dist is not built'), ...allPassingChecks().filter((c) => c.name !== 'dist_build')] };
  const cands = decide(obs, mem);
  assert.equal(cands.length, 1);
  const c = cands[0];
  assert.equal(c.kind, 'build_dist');
  assert.equal(c.context, 'dist_build');
  assert.equal(c.title, KINDS.build_dist.title);
  assert.equal(c.base, 0.95);
  assert.ok(Math.abs(c.score - 0.95 * (0.25 + 0.75 * 0.5)) < 1e-3, 'score uses the 0.5 prior');
  assert.ok(c.id && c.reason && c.expected);
});

test('agent: successes raise the rate and change the chosen candidate', () => {
  const env = memEnv();
  const obs = {
    checks: [
      check('readme_version', false, 'missing notes'),
      check('docs_index', false, 'stage range is old'),
      ...allPassingChecks().filter((c) => c.name !== 'readme_version' && c.name !== 'docs_index'),
    ],
  };
  const before = decide(obs, loadMemory(env));
  assert.deepEqual(before.map((c) => c.kind), ['fix_readme_version', 'fix_docs_index']);
  const scoreBefore = before.find((c) => c.kind === 'fix_docs_index').score;
  assert.ok(Math.abs(scoreBefore - 0.8 * 0.625) < 1e-3);

  const cand = before.find((c) => c.kind === 'fix_docs_index');
  learn(cand, { ok: true, changed: true, detail: 'fixed' }, { env, now: '2026-12-29T20:00:00Z' });
  learn(cand, { ok: true, changed: true, detail: 'fixed' }, { env, now: '2026-12-29T20:01:00Z' });
  const mem = loadMemory(env);
  assert.equal(rate('fix_docs_index', mem), 0.75, '(2 wins + 1) / (2 + 2) = 0.75');
  assert.equal(hitRate(mem), 1);
  assert.ok(recentRate('fix_docs_index', mem, 'docs_index') > 0.75, 'recency rate reacts faster than Laplace');
  assert.ok(contextRate('fix_docs_index', mem, 'docs_index') > 0.75, 'context rate climbs with wins on the same check');
  assert.ok(learnedRate('fix_docs_index', mem, 'docs_index') > 0.75, 'learned rate mixes context and recency');
  const after = decide(obs, mem);
  assert.equal(after[0].kind, 'fix_docs_index', 'the learned action moves to the top');
  assert.ok(after[0].score > scoreBefore, 'score went up');
  assert.ok(after[0].score > 0.8 * (0.25 + 0.75 * 0.75), 'recency and context push the score above the plain Laplace score');
  assert.equal(after[0].score, Number((0.8 * (0.25 + 0.75 * learnedRate('fix_docs_index', mem, 'docs_index'))).toFixed(4)));
});

test('agent: two failures of the same kind and context block the action', () => {
  const env = memEnv();
  const cand = { kind: 'fix_readme_version', context: 'readme_version', score: 0.5313 };
  learn(cand, { ok: false, detail: 'first failure' }, { env, now: '2026-12-29T20:00:00Z' });
  let mem = loadMemory(env);
  assert.equal(blockedCount(mem), 0, 'one failure is not blocked yet');
  assert.equal(isBlocked(mem, 'fix_readme_version', 'readme_version'), false);
  assert.equal(rate('fix_readme_version', mem), (0 + 1) / (0 + 1 + 2));

  learn(cand, { ok: false, detail: 'second failure' }, { env, now: '2026-12-29T20:01:00Z' });
  mem = loadMemory(env);
  assert.equal(blockedCount(mem), 1);
  assert.equal(isBlocked(mem, 'fix_readme_version', 'readme_version'), true);
  assert.equal(mem.blocked[0].failures, BLOCK_AT);
  assert.equal(mem.blocked[0].since, '2026-12-29T20:01:00Z');
  assert.equal(mem.blocked[0].until, '2026-12-30T02:01:00.000Z', 'block gets a 6 hour cooldown');
  assert.equal(failureStreak('fix_readme_version', mem, 'readme_version'), 2, 'failure streak counts consecutive failures');
  assert.equal(mem.contexts['fix_readme_version|readme_version'].losses, 2, 'context stats track the same check');
  assert.equal(rate('fix_readme_version', mem), (0 + 1) / (0 + 2 + 2));
  assert.equal(mem.history.length, 2);

  const obs = { checks: [check('readme_version', false, 'missing notes'), check('docs_index', false, 'old'), ...allPassingChecks().filter((c) => c.name !== 'readme_version' && c.name !== 'docs_index')] };
  const cands = decide(obs, mem);
  assert.equal(cands.length, 2, 'decide still ranks every failing check');
  assert.equal(cands[0].kind, 'fix_docs_index', 'the action with no failures moves up');
  const blockedCand = cands.find((c) => c.kind === 'fix_readme_version');
  assert.equal(isBlocked(mem, blockedCand.kind, blockedCand.context), true);
  assert.ok(blockedCand.score < 0.8 * 0.625, 'failed action score drops below the untried action');
});

test('agent: a success clears a block', () => {
  const env = memEnv();
  const cand = { kind: 'run_tests', context: 'tests_pass', score: 0.5625 };
  learn(cand, { ok: false, detail: 'fail 1' }, { env, now: '2026-12-29T20:00:00Z' });
  learn(cand, { ok: false, detail: 'fail 2' }, { env, now: '2026-12-29T20:01:00Z' });
  assert.equal(isBlocked(loadMemory(env), 'run_tests', 'tests_pass'), true);
  learn(cand, { ok: true, detail: 'pass' }, { env, now: '2026-12-29T20:02:00Z' });
  const mem = loadMemory(env);
  assert.equal(isBlocked(mem, 'run_tests', 'tests_pass'), false);
  assert.equal(blockedCount(mem), 0);
  assert.deepEqual(mem.stats.run_tests, { wins: 1, losses: 2, tries: 3, last: '2026-12-29T20:02:00Z' });
  assert.equal(rate('run_tests', mem), (1 + 1) / (1 + 2 + 2));
  assert.equal(failureStreak('run_tests', mem, 'tests_pass'), 0, 'a success resets the failure streak');
  assert.equal(mem.trends.run_tests.streak, 0);
  assert.ok(recentRate('run_tests', mem) > 0.4, 'the recency rate bounces back after a success');
});

test('agent: blocked candidates are skipped and the next action runs', () => {
  const fx = makeFixture();
  try {
    // README notes missing + docs index old
    let readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    readme = readme.replace(/^## What is new in v1\.23\.0[\s\S]*?(?=^## What was new in v1\.22\.0)/m, '');
    readme = readme.replace('## What was new in v1.22.0', '## What is new in v1.22.0');
    readme = readme.replace('stage 1 to 26', 'stage 1 to 17').replace('(v1.0 -> v1.23)', '(v1.0 -> v1.15)');
    writeFileSync(path.join(fx.dir, 'README.md'), readme);

    const blockedCand = { kind: 'fix_readme_version', context: 'readme_version', score: 0.5313 };
    learn(blockedCand, { ok: false, detail: 'fail 1' }, { env: fx.env, now: '2026-12-29T20:00:00Z' });
    learn(blockedCand, { ok: false, detail: 'fail 2' }, { env: fx.env, now: '2026-12-29T20:01:00Z' });

    const report = run_cycle({ env: fx.env, now: '2026-12-29T20:02:00Z' });
    assert.ok(report.candidates.some((c) => c.kind === 'fix_readme_version'), 'blocked action is still ranked');
    assert.equal(report.skipped.length, 1, 'blocked action is skipped');
    assert.equal(report.skipped[0].kind, 'fix_readme_version');
    assert.equal(report.chosen.kind, 'fix_docs_index', 'the next action runs');
    assert.equal(report.explored, true, 'the cycle is marked as explored when the top action is blocked');
    assert.equal(report.chosen.explored, true);
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.report_line, 'agent: fix README docs index · hit rate 33% (1/3) · 1 blocked');
    const readmeNow = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.ok(readmeNow.includes('stage 1 to 26'));
    assert.ok(readmeNow.includes('(v1.0 -> v1.23)'));
    assert.ok(!readmeNow.includes('## What is new in v1.23.0'), 'blocked action did not run');
    const savedHistory = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8')).history;
    assert.equal(savedHistory[savedHistory.length - 1].explored, true, 'history keeps the explore flag');

    // Block the second action too: nothing runs.
    learn({ kind: 'fix_docs_index', context: 'docs_index', score: 0.5 }, { ok: false, detail: 'fail 1' }, { env: fx.env, now: '2026-12-29T20:03:00Z' });
    learn({ kind: 'fix_docs_index', context: 'docs_index', score: 0.5 }, { ok: false, detail: 'fail 2' }, { env: fx.env, now: '2026-12-29T20:04:00Z' });
    const again = run_cycle({ env: fx.env, now: '2026-12-29T20:05:00Z' });
    assert.equal(again.chosen, null);
    assert.equal(again.result, null);
    assert.equal(again.skipped.length, 1, 'only the still-failing check is a candidate');
    assert.equal(again.skipped[0].kind, 'fix_readme_version');
    assert.equal(again.report_line, 'agent: nothing to do · hit rate 20% (1/5) · 2 blocked');
  } finally {
    fx.cleanup();
  }
});

test('agent: memory persists across runs and history is capped at 200', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'fcw-mem-'));
  try {
    const env1 = createNodeEnv(dir);
    const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
    learn(cand, { ok: true, detail: 'built' }, { env: env1, now: '2026-12-29T20:00:00Z' });
    learn(cand, { ok: false, detail: 'stale' }, { env: env1, now: '2026-12-29T20:01:00Z' });
    assert.ok(existsSync(path.join(dir, MEMORY_PATH)));
    assert.deepEqual(readdirSync(path.join(dir, '.agent')), ['memory.json'], 'atomic write leaves no temp files');

    const env2 = createNodeEnv(dir);
    const mem = loadMemory(env2);
    assert.deepEqual(mem.stats.build_dist, { wins: 1, losses: 1, tries: 2, last: '2026-12-29T20:01:00Z' });
    assert.equal(mem.history.length, 2);
    assert.equal(mem.history[0].ts, '2026-12-29T20:00:00Z');
    const s = status({ env: env2 });
    assert.equal(s.wins, 1);
    assert.equal(s.tries, 2);
    assert.equal(s.hit_rate, 0.5);
    assert.equal(s.hit_rate_percent, 50);
    assert.equal(s.last_history.detail, 'stale');

    let m = emptyMemory();
    for (let i = 0; i < HISTORY_CAP + 5; i++) {
      m = applyLearning(m, cand, { ok: i % 2 === 0, detail: `try ${i}` }, `2026-12-29T20:${String(i % 60).padStart(2, '0')}:00Z`);
    }
    assert.equal(m.history.length, HISTORY_CAP, 'history keeps the newest 200 entries');
    assert.equal(m.history[0].detail, 'try 5');
    assert.equal(m.history[m.history.length - 1].detail, `try ${HISTORY_CAP + 4}`);
    assert.equal(m.stats.build_dist.tries, HISTORY_CAP + 5);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('agent: panel line and report line share the same format', () => {
  const mem = normalizeMemory({
    version: 1,
    stats: {
      build_dist: { wins: 3, losses: 1, tries: 4, last: '2026-12-29T20:00:00Z' },
      sync_version: { wins: 1, losses: 1, tries: 2, last: '2026-12-29T19:00:00Z' },
    },
    blocked: [{ kind: 'fix_english_docs', context: 'english_docs', failures: 2, since: '2026-12-29T18:00:00Z' }],
    history: [{ ts: '2026-12-29T20:00:00Z', kind: 'build_dist', context: 'dist_build', score: 0.6, ok: true, detail: 'built' }],
  });
  assert.equal(panelLine(mem), 'agent: build dist · hit rate 67% (4/6) · 1 blocked');
  assert.equal(lineFromSummary(memorySummary(mem)), 'agent: build dist · hit rate 67% (4/6) · 1 blocked');
  assert.equal(panelLine(emptyMemory()), 'agent: nothing to do · hit rate 0% (0/0) · 0 blocked');
  assert.equal(totals(mem).wins, 4);
  assert.equal(blockedCount(mem), 1);
});

// ---------- dry run ----------

test('agent: dry run does not write files or change memory', () => {
  const fx = makeFixture();
  try {
    const lockPath = path.join(fx.dir, 'package-lock.json');
    const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
    lock.version = '1.12.0';
    lock.packages[''].version = '1.12.0';
    writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
    const before = snapshot(fx.dir);
    const report = run_cycle({ env: fx.env, dryRun: true, now: '2026-12-29T20:00:00Z' });
    assert.equal(report.dry_run, true);
    assert.equal(report.chosen.kind, 'sync_version');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.match(report.result.detail, /^would update package-lock\.json to 1\.23\.0$/);
    assert.equal(report.report_line, 'agent: sync version files · hit rate 0% (0/0) · 0 blocked');
    assert.deepEqual(snapshot(fx.dir), before, 'dry run leaves every file untouched');
    assert.deepEqual(JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8')), emptyMemory());
  } finally {
    fx.cleanup();
  }
});

// ---------- real actions ----------

test('agent: sync_version fixes version drift and is idempotent', () => {
  const fx = makeFixture({
    mutate(dir) {
      const lockPath = path.join(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
      lock.version = '1.12.0';
      lock.packages[''].version = '1.12.0';
      writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
      const cfg = path.join(dir, 'src/config.js');
      writeFileSync(cfg, readFileSync(cfg, 'utf8').replace("export const VERSION = '1.23.0'", "export const VERSION = '1.12.0'"));
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const checkSync = obs.checks.find((c) => c.name === 'version_sync');
    assert.equal(checkSync.ok, false);
    assert.match(checkSync.detail, /package-lock\.json 1\.12\.0 != 1\.23\.0/);
    assert.match(checkSync.detail, /src\/config\.js 1\.12\.0 != 1\.23\.0/);
    const cand = decide(obs, loadMemory(fx.env)).find((c) => c.kind === 'sync_version');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.match(r1.detail, /updated package-lock\.json, src\/config\.js to 1\.23\.0/);
    const lock = JSON.parse(readFileSync(path.join(fx.dir, 'package-lock.json'), 'utf8'));
    assert.equal(lock.version, '1.23.0');
    assert.equal(lock.packages[''].version, '1.23.0');
    assert.ok(readFileSync(path.join(fx.dir, 'src/config.js'), 'utf8').includes("export const VERSION = '1.23.0'"));
    const r2 = act(cand, { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((c) => c.name === 'version_sync').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: docs actions fix README notes, CHANGELOG, EVOLUTION, docs index, agent section and layout', () => {
  const fx = makeFixture({
    mutate(dir) {
      let readme = readFileSync(path.join(dir, 'README.md'), 'utf8');
      readme = readme.replace(/^## What is new in v1\.23\.0[\s\S]*?(?=^## What was new in v1\.22\.0)/m, '');
      readme = readme.replace('## What was new in v1.22.0', '## What is new in v1.22.0');
      readme = readme.replace('stage 1 to 26', 'stage 1 to 17').replace('(v1.0 -> v1.23)', '(v1.0 -> v1.15)');
      readme = readme.replace(/^## Repo agent[\s\S]*?(?=^## Project layout)/m, '');
      readme = readme.split('\n').filter((l) => !/^(  agent\.js|tools\/agent-cli\.mjs|tools\/agent-env\.mjs|\.agent\/memory\.json)/.test(l)).join('\n');
      writeFileSync(path.join(dir, 'README.md'), readme);
      let log = readFileSync(path.join(dir, 'CHANGELOG.md'), 'utf8');
      log = log.replace(/^## 1\.23\.0[\s\S]*?(?=^## 1\.22\.0)/m, '');
      writeFileSync(path.join(dir, 'CHANGELOG.md'), log);
      let evo = readFileSync(path.join(dir, 'docs/EVOLUTION.md'), 'utf8');
      evo = evo.replace(/^## Stage 26 \(v1\.23\)[\s\S]*?(?=^## Try it)/m, '');
      writeFileSync(path.join(dir, 'docs/EVOLUTION.md'), evo);
    },
  });
  try {
    const obs = observe({ env: fx.env });
    for (const name of ['readme_version', 'changelog', 'docs_stage', 'docs_index', 'readme_agent', 'readme_layout']) {
      assert.equal(obs.checks.find((c) => c.name === name).ok, false, `${name} fails before the fix`);
    }
    const cands = decide(obs, loadMemory(fx.env));
    const byKind = Object.fromEntries(cands.map((c) => [c.kind, c]));

    const a1 = act(byKind.fix_readme_version, { env: fx.env });
    assert.equal(a1.ok, true);
    assert.equal(a1.changed, true);
    let readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.ok(readme.includes('## What is new in v1.23.0'));
    assert.ok(readme.includes('## What was new in v1.22.0'));
    assert.ok(!readme.includes('## What is new in v1.22.0'));
    assert.equal(act(byKind.fix_readme_version, { env: fx.env }).changed, false);

    const a2 = act(byKind.add_changelog_entry, { env: fx.env });
    assert.equal(a2.ok, true);
    assert.equal(a2.changed, true);
    const log = readFileSync(path.join(fx.dir, 'CHANGELOG.md'), 'utf8');
    assert.ok(log.startsWith('# Changelog'));
    assert.ok(log.indexOf('## 1.23.0') < log.indexOf('## 1.22.0'));
    assert.equal(act(byKind.add_changelog_entry, { env: fx.env }).changed, false);

    const a3 = act(byKind.add_evolution_stage, { env: fx.env });
    assert.equal(a3.ok, true);
    assert.equal(a3.changed, true);
    const evo = readFileSync(path.join(fx.dir, 'docs/EVOLUTION.md'), 'utf8');
    assert.ok(evo.includes('## Stage 26 (v1.23)'));
    assert.ok(evo.indexOf('## Stage 26 (v1.23)') < evo.indexOf('## Try it'));
    assert.equal(act(byKind.add_evolution_stage, { env: fx.env }).changed, false);

    const a4 = act(byKind.fix_docs_index, { env: fx.env });
    assert.equal(a4.ok, true);
    assert.equal(a4.changed, true);
    readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.ok(readme.includes('stage 1 to 26'));
    assert.ok(readme.includes('(v1.0 -> v1.23)'));
    assert.equal(act(byKind.fix_docs_index, { env: fx.env }).changed, false);

    const a5 = act(byKind.fix_readme_agent, { env: fx.env });
    assert.equal(a5.ok, true);
    assert.equal(a5.changed, true);
    readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.ok(readme.includes('## Repo agent'));
    assert.ok(readme.indexOf('## Repo agent') < readme.indexOf('## License'));
    assert.equal(act(byKind.fix_readme_agent, { env: fx.env }).changed, false);

    const a6 = act(byKind.fix_readme_layout, { env: fx.env });
    assert.equal(a6.ok, true);
    assert.equal(a6.changed, true);
    readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.ok(readme.includes('  agent.js'));
    assert.ok(readme.includes('tools/agent-cli.mjs'));
    assert.ok(readme.includes('tools/agent-env.mjs'));
    assert.ok(readme.includes('.agent/memory.json'));
    assert.equal(act(byKind.fix_readme_layout, { env: fx.env }).changed, false);

    const after = observe({ env: fx.env });
    for (const name of ['readme_version', 'changelog', 'docs_stage', 'docs_index', 'readme_agent', 'readme_layout']) {
      assert.equal(after.checks.find((c) => c.name === name).ok, true, `${name} passes after the fix`);
    }
  } finally {
    fx.cleanup();
  }
});

test('agent: refresh_checksums fixes SHA256SUMS and is idempotent', () => {
  const fx = makeFixture({
    mutate(dir) {
      writeFileSync(path.join(dir, 'dist/SHA256SUMS'), 'deadbeef  app.js\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'checksums');
    assert.equal(c.ok, false);
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'refresh_checksums');
    assert.ok(cand, 'checksums check emits refresh_checksums');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(readFileSync(path.join(fx.dir, 'dist/SHA256SUMS'), 'utf8'), 'deadbeef  app.js\n', 'dry run keeps the file');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    const sums = readFileSync(path.join(fx.dir, 'dist/SHA256SUMS'), 'utf8');
    assert.match(sums, /^[0-9a-f]{64}  app\.js$/m);
    assert.match(sums, /^[0-9a-f]{64}  version\.json$/m);
    const r2 = act(cand, { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'checksums').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: build_dist dry run, honest failure and fresh check', () => {
  const fresh = makeFixture();
  try {
    const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
    const r = act(cand, { env: fresh.env });
    assert.equal(r.ok, true);
    assert.equal(r.changed, false);
    assert.match(r.detail, /dist is already fresh/);
  } finally {
    fresh.cleanup();
  }

  const stale = makeFixture({ dist: false });
  try {
    const obs = observe({ env: stale.env });
    assert.equal(obs.checks.find((c) => c.name === 'dist_build').ok, false);
    assert.equal(obs.checks.find((c) => c.name === 'dist_build').detail, 'dist is not built');
    assert.equal(decide(obs, loadMemory(stale.env))[0].kind, 'build_dist', 'build comes first when dist is missing');
    const cand = decide(obs, loadMemory(stale.env))[0];
    const dry = act(cand, { env: stale.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.match(dry.detail, /would run node scripts\/build\.mjs \(dist missing\)/);
    assert.equal(existsSync(path.join(stale.dir, 'dist')), false, 'dry run does not build');
    const r = act(cand, { env: stale.env });
    assert.equal(r.ok, false, 'no build script in the fixture: honest failure');
    assert.match(r.detail, /scripts\/build\.mjs is missing/);
  } finally {
    stale.cleanup();
  }
});

test('agent: repair_memory creates, repairs and trims memory', () => {
  const fx = makeFixture({ mutate(dir) { rmSync(path.join(dir, MEMORY_PATH)); } });
  try {
    const obs = observe({ env: fx.env });
    assert.equal(obs.checks.find((c) => c.name === 'agent_memory').ok, false);
    assert.equal(decide(obs, loadMemory(fx.env))[0].kind, 'repair_memory', 'memory repair comes first');
    const cand = { kind: 'repair_memory', context: 'agent_memory', score: 0.6 };
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(existsSync(path.join(fx.dir, MEMORY_PATH)), false);
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.deepEqual(JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8')), emptyMemory());
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((c) => c.name === 'agent_memory').ok, true);

    writeFileSync(path.join(fx.dir, MEMORY_PATH), '{not json');
    assert.equal(observe({ env: fx.env }).checks.find((c) => c.name === 'agent_memory').detail, 'memory file is not valid JSON');
    assert.equal(act(cand, { env: fx.env }).ok, true);
    assert.deepEqual(JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8')), emptyMemory());

    const big = emptyMemory();
    for (let i = 0; i < HISTORY_CAP + 3; i++) big.history.push({ ts: 't', kind: 'run_tests', context: 'tests_pass', score: 0.5, ok: true, detail: String(i) });
    writeFileSync(path.join(fx.dir, MEMORY_PATH), JSON.stringify(big));
    const obsBig = observe({ env: fx.env });
    assert.match(obsBig.checks.find((c) => c.name === 'agent_memory').detail, /over|entries/);
    assert.equal(act(cand, { env: fx.env }).ok, true);
    const trimmed = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(trimmed.history.length, HISTORY_CAP);
    assert.equal(trimmed.history[0].detail, '3');
  } finally {
    fx.cleanup();
  }
});

test('agent: run_tests reports pass and failure honestly', () => {
  const fx = makeFixture();
  try {
    const cand = { kind: 'run_tests', context: 'tests_pass', score: 0.6 };
    fx.setRunResult({ status: 1, stdout: '# tests 2\n# pass 1\n# fail 1\nnot ok 1 - ball bounces\n', stderr: '', error: null });
    const bad = act(cand, { env: fx.env });
    assert.equal(bad.ok, false);
    assert.equal(bad.changed, false);
    assert.match(bad.detail, /1 of 2 unit tests failed: ball bounces/);
    fx.setRunResult({ status: 0, stdout: TAP_PASS, stderr: '', error: null });
    const good = act(cand, { env: fx.env });
    assert.equal(good.ok, true);
    assert.equal(good.changed, false);
    assert.equal(good.detail, '111/111 unit tests pass');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.match(dry.detail, /would run: node --test tests\/unit\.test\.mjs/);
  } finally {
    fx.cleanup();
  }
});

test('agent: English check flags Spanish leftovers and the fix reports an honest failure', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'README.md');
      writeFileSync(p, readFileSync(p, 'utf8') + '\nHola equipo, esto es una prueba para el juego.\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'english_docs');
    assert.equal(c.ok, false);
    assert.match(c.detail, /README\.md:\d+/);
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_english_docs');
    const r = act(cand, { env: fx.env });
    assert.equal(r.ok, false);
    assert.equal(r.changed, false);
    assert.match(r.detail, /^manual rewrite needed: README\.md:/);
    learn(cand, r, { env: fx.env, now: '2026-12-29T20:00:00Z' });
    learn(cand, r, { env: fx.env, now: '2026-12-29T20:01:00Z' });
    assert.equal(isBlocked(loadMemory(fx.env), 'fix_english_docs', 'english_docs'), true, 'left alone after 2 failures');
  } finally {
    fx.cleanup();
  }
});

test('agent: act fails honestly without repo access or for an unknown kind', () => {
  const noRepo = act({ kind: 'build_dist', context: 'dist_build', score: 0.6 }, {});
  assert.equal(noRepo.ok, false);
  assert.match(noRepo.detail, /no repo access/);
  const fx = makeFixture();
  try {
    const unknown = act({ kind: 'not_a_real_kind', context: 'x', score: 0.1 }, { env: fx.env });
    assert.equal(unknown.ok, false);
    assert.match(unknown.detail, /unknown action kind/);
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.14.0: sharper learning ----------

test('agent: recency-weighted rate reacts faster than the Laplace rate', () => {
  const mem = emptyMemory();
  assert.equal(recentRate('build_dist', mem), 0.5);
  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
  let m = applyLearning(mem, cand, { ok: false, detail: 'fail' }, '2026-12-29T20:00:00Z');
  assert.equal(m.trends.build_dist.ewma, Number(((1 - RECENCY_ALPHA) * 0.5).toFixed(4)));
  assert.ok(recentRate('build_dist', m) < rate('build_dist', m), 'a fresh loss pulls the recent rate below Laplace');
  m = applyLearning(m, cand, { ok: true, detail: 'win' }, '2026-12-29T20:01:00Z');
  assert.ok(recentRate('build_dist', m) > rate('build_dist', m), 'a fresh win lifts the recent rate above Laplace');
  const old = normalizeMemory({
    version: 1,
    stats: { build_dist: { wins: 8, losses: 2, tries: 10, last: '2026-12-20T00:00:00Z' } },
  });
  assert.equal(recentRate('build_dist', old), rate('build_dist', old), 'old memory falls back to the Laplace rate');
});

test('agent: context-aware rates separate outcomes by check', () => {
  const cand = { kind: 'fix_readme_version', context: 'readme_version', score: 0.5 };
  let m = applyLearning(emptyMemory(), cand, { ok: true, detail: 'ok' }, '2026-12-29T20:00:00Z');
  m = applyLearning(m, cand, { ok: true, detail: 'ok' }, '2026-12-29T20:01:00Z');
  assert.equal(m.contexts['fix_readme_version|readme_version'].wins, 2);
  assert.equal(contextRate('fix_readme_version', m, 'readme_version'), (2 + 2 * 0.75) / (2 + 2));
  assert.equal(contextRate('fix_readme_version', m, 'other_check'), rate('fix_readme_version', m), 'a new context starts at the kind rate');
  assert.ok(learnedRate('fix_readme_version', m, 'readme_version') > learnedRate('fix_readme_version', m, 'other_check'));
});

test('agent: failure streak resets on success and confidence grows with tries', () => {
  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.5 };
  let m = applyLearning(emptyMemory(), cand, { ok: false, detail: 'f1' }, '2026-12-29T20:00:00Z');
  m = applyLearning(m, cand, { ok: false, detail: 'f2' }, '2026-12-29T20:01:00Z');
  assert.equal(failureStreak('build_dist', m, 'dist_build'), 2);
  m = applyLearning(m, cand, { ok: true, detail: 'ok' }, '2026-12-29T20:02:00Z');
  assert.equal(failureStreak('build_dist', m, 'dist_build'), 0);
  assert.equal(failureStreak('build_dist', m), 0);
  assert.equal(confidence('build_dist', emptyMemory()).level, 'none');
  let c = emptyMemory();
  for (let i = 0; i < 10; i++) c = applyLearning(c, cand, { ok: true, detail: 'ok' }, `2026-12-29T20:${String(i).padStart(2, '0')}:00Z`);
  const conf = confidence('build_dist', c);
  assert.equal(conf.level, 'high');
  assert.ok(conf.score > 0.55);
});

test('agent: blocked action cools down, retries, and gets a longer cooldown on more failures', () => {
  const env = memEnv();
  const cand = { kind: 'run_tests', context: 'tests_pass', score: 0.5 };
  learn(cand, { ok: false, detail: 'f1' }, { env, now: '2026-12-29T20:00:00Z' });
  learn(cand, { ok: false, detail: 'f2' }, { env, now: '2026-12-29T20:01:00Z' });
  let mem = loadMemory(env);
  assert.equal(blockedEntry(mem, 'run_tests', 'tests_pass').failures, 2);
  assert.equal(isBlocked(mem, 'run_tests', 'tests_pass', '2026-12-29T21:00:00Z'), true, 'still blocked during cooldown');
  assert.equal(isBlocked(mem, 'run_tests', 'tests_pass', '2026-12-30T03:00:00Z'), false, 'retry allowed after 6 hours');
  assert.equal(cooldownMs(2), BLOCK_COOLDOWN_MS);
  assert.equal(cooldownMs(3), BLOCK_COOLDOWN_MS * 2);
  assert.equal(cooldownMs(30), BLOCK_COOLDOWN_MAX_MS, 'cooldown is capped at 7 days');
  const obs = { checks: [check('tests_pass', false, 'failed'), ...allPassingChecks().filter((c) => c.name !== 'tests_pass')] };
  const during = decide(obs, mem, { now: '2026-12-29T21:00:00Z' });
  assert.equal(during[0].blocked, true);
  const after = decide(obs, mem, { now: '2026-12-30T03:00:00Z' });
  assert.equal(after[0].blocked, false, 'cooldown expiry unblocks the candidate');
  learn(cand, { ok: false, detail: 'f3' }, { env, now: '2026-12-30T03:00:00Z' });
  mem = loadMemory(env);
  assert.equal(mem.blocked[0].failures, 3);
  assert.equal(mem.blocked[0].until, '2026-12-30T15:00:00.000Z', '3 failures double the cooldown to 12 hours');
});

test('agent: explores an untried lower-ranked action when the top action is shaky', () => {
  const fx = makeFixture({
    mutate(dir) {
      writeFileSync(path.join(dir, 'src/utils.js'), readFileSync(path.join(dir, 'src/utils.js'), 'utf8') + '\n// changed\n');
      const p = path.join(dir, 'README.md');
      writeFileSync(p, readFileSync(p, 'utf8') + '\nHola equipo, esto es una prueba para el juego.\n');
    },
  });
  try {
    const shaky = { kind: 'build_dist', context: 'dist_build', score: 0.5 };
    learn(shaky, { ok: false, detail: 'failed once' }, { env: fx.env, now: '2026-12-29T20:00:00Z' });
    const report = run_cycle({ env: fx.env, now: '2026-12-29T20:01:00Z' });
    assert.equal(report.explored, true, 'the agent explores because the top action failed last time');
    assert.equal(report.chosen.kind, 'fix_english_docs', 'the untried lower-ranked action runs');
    assert.equal(report.candidates[0].kind, 'build_dist', 'the shaky action was still ranked first');
    assert.ok(report.candidates[0].streak > 0);
    assert.equal(report.result.ok, false, 'the English fix reports an honest failure');
    const last = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8')).history.slice(-1)[0];
    assert.equal(last.explored, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: tidy_memory clears expired blocks and old context stats', () => {
  const now = '2026-12-29T22:00:00Z';
  const mem = normalizeMemory({
    version: 1,
    stats: { build_dist: { wins: 2, losses: 0, tries: 2, last: '2026-12-29T20:00:00Z' } },
    contexts: {
      'build_dist|dist_build': { wins: 2, losses: 0, tries: 2, last: '2026-12-29T20:00:00Z' },
      'run_tests|tests_pass': { wins: 0, losses: 2, tries: 2, last: '2026-10-01T00:00:00Z' },
    },
    trends: { 'run_tests|tests_pass': { ewma: 0.2, streak: 2, last: '2026-10-01T00:00:00Z' } },
    blocked: [
      { kind: 'run_tests', context: 'tests_pass', failures: 2, since: '2026-10-01T00:00:00Z', until: '2026-10-01T06:00:00Z' },
      { kind: 'build_dist', context: 'dist_build', failures: 2, since: '2026-12-29T21:00:00Z', until: '2026-12-30T03:00:00Z' },
    ],
    history: [],
  });
  const plan = tidyPlan(mem, now);
  assert.ok(Date.parse(now) - Date.parse('2026-10-01T00:00:00Z') > CONTEXT_TTL_MS, 'old context is older than the TTL');
  assert.equal(plan.expiredBlocks.length, 1);
  assert.equal(plan.staleContexts.length, 1);
  const env = memEnv({ [MEMORY_PATH]: JSON.stringify(mem) });
  const cands = decide({ checks: allPassingChecks() }, mem, { now });
  assert.equal(cands.length, 1);
  assert.equal(cands[0].kind, 'tidy_memory');
  const dry = act(cands[0], { env, dryRun: true, now });
  assert.equal(dry.ok, true);
  assert.equal(dry.changed, true);
  assert.equal(dry.detail, 'would tidy memory: cleared 1 expired block, pruned 1 old context');
  assert.equal(JSON.parse(env.read(MEMORY_PATH)).blocked.length, 2, 'dry run keeps memory');
  const r = act(cands[0], { env, now });
  assert.equal(r.ok, true);
  assert.equal(r.changed, true);
  const saved = JSON.parse(env.read(MEMORY_PATH));
  assert.equal(saved.blocked.length, 1, 'only the active block stays');
  assert.equal(saved.blocked[0].kind, 'build_dist');
  assert.equal(saved.contexts['run_tests|tests_pass'], undefined, 'old context is pruned');
  assert.equal(saved.trends['run_tests|tests_pass'], undefined);
  assert.ok(saved.contexts['build_dist|dist_build'], 'fresh context stays');
  assert.equal(act(cands[0], { env, now }).changed, false);
  assert.deepEqual(decide({ checks: allPassingChecks() }, emptyMemory(), { now }), [], 'nothing to do when memory is clean');
});

test('agent: test_script check and fix_test_script repair package scripts', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      pkg.scripts.test = 'node --test tests/unit.test.mjs';
      delete pkg.scripts.agent;
      pkg.scripts['agent:status'] = 'wrong';
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'test_script');
    assert.equal(c.ok, false);
    assert.match(c.detail, /test, agent, agent:status/);
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_test_script');
    assert.ok(cand, 'test_script failure emits fix_test_script');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8')).scripts.test, 'node --test tests/unit.test.mjs');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.match(r1.detail, /fixed package scripts: test, agent, agent:status/);
    const pkg = JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8'));
    assert.equal(pkg.scripts.test, 'node --test tests/unit.test.mjs tests/agent.test.mjs');
    assert.equal(pkg.scripts.agent, 'node tools/agent-cli.mjs run');
    assert.equal(pkg.scripts['agent:status'], 'node tools/agent-cli.mjs status');
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'test_script').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: evolution_page check and add_evolution_page add the stage card and lead line', () => {
  const fx = makeFixture({
    mutate(dir) {
      let html = readFileSync(path.join(dir, 'public/evolution.html'), 'utf8');
      html = html.replace(/    <section class="stage">\r?\n      <div class="shot">\r?\n        <span class="tag">STAGE 26[\s\S]*?<\/section>\r?\n\r?\n/, '');
      html = html.replace(/ Stage 26 \(v1\.23\)[^<]*/, '');
      writeFileSync(path.join(dir, 'public/evolution.html'), html);
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'evolution_page');
    assert.equal(c.ok, false);
    assert.match(c.detail, /no stage card for v1\.23/);
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'add_evolution_page');
    assert.ok(cand, 'evolution_page failure emits add_evolution_page');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.match(dry.detail, /would add Stage 26 \(v1\.23\) to public\/evolution\.html/);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'evolution_page').ok, false, 'dry run keeps the page');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.match(r1.detail, /added Stage 26 \(v1\.23\) to public\/evolution\.html \(stage 26 card, lead paragraph\)/);
    const html = readFileSync(path.join(fx.dir, 'public/evolution.html'), 'utf8');
    assert.match(html, /STAGE 26 · v1\.23 · WHAT IS NEW/);
    assert.match(html, /<h2>WHAT IS NEW IN v1\.23<\/h2>/);
    assert.match(html, /Stage 26 \(v1\.23\) is the latest update:/);
    assert.ok(html.includes('Evolution page meta tags.'), 'card bullets come from the README notes');
    assert.ok(html.indexOf('STAGE 26') < html.indexOf('<div class="foot">'), 'card sits before the footer');
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'evolution_page').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: test result cache speeds up observation and invalidates on source change', () => {
  const fx = makeFixture();
  try {
    let runs = 0;
    const realRun = fx.env.run;
    fx.env.run = (...args) => {
      runs += 1;
      return realRun(...args);
    };
    const first = observe({ env: fx.env, now: '2026-12-29T20:00:00Z' });
    assert.equal(runs, 1, 'first observation runs the unit tests');
    assert.equal(first.tests.cached, false);
    assert.equal(first.tests.total, 111);
    assert.equal(existsSync(path.join(fx.dir, TEST_CACHE_PATH)), true, 'cache file is written');
    const second = observe({ env: fx.env, now: '2026-12-29T20:01:00Z' });
    assert.equal(runs, 1, 'second observation reuses the cached result');
    assert.equal(second.tests.cached, true);
    assert.equal(second.tests.total, 111);
    writeFileSync(path.join(fx.dir, 'src/utils.js'), readFileSync(path.join(fx.dir, 'src/utils.js'), 'utf8') + '\n// changed\n');
    const third = observe({ env: fx.env, now: '2026-12-29T20:02:00Z' });
    assert.equal(runs, 2, 'source change invalidates the cache');
    assert.equal(third.tests.cached, false);
    const dry = observe({ env: fx.env, now: '2026-12-29T20:03:00Z', allowCacheWrite: false });
    assert.equal(dry.tests.cached, true, 'read-only observation can still read the cache');
  } finally {
    fx.cleanup();
  }
});

test('agent: status shows per-kind confidence, recent rate and cycles', () => {
  const env = memEnv();
  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
  for (let i = 0; i < 6; i++) learn(cand, { ok: true, detail: 'ok' }, { env, now: `2026-12-29T20:0${i}:00Z` });
  const s = status({ env });
  assert.equal(s.confidence.build_dist.level, 'high');
  assert.ok(s.confidence.build_dist.score > 0.55);
  assert.ok(s.recent.build_dist > 0.9);
  assert.equal(s.contexts['build_dist|dist_build'].wins, 6);
  assert.equal(s.per_kind.build_dist.tries, 6);
  const summary = memorySummary(loadMemory(env));
  assert.equal(summary.confidence.build_dist.tries, 6);
});

// ---------- 1.15.0: round three ----------

test('agent: learned rate leans on recency early and on the context rate later', () => {
  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.5 };
  let m = applyLearning(emptyMemory(), cand, { ok: true, detail: 'ok' }, '2026-12-29T20:00:00Z');
  const ctx1 = contextRate('build_dist', m, 'dist_build');
  const rec1 = recentRate('build_dist', m, 'dist_build');
  assert.equal(ctx1, (1 + 2 * (2 / 3)) / 3);
  assert.equal(learnedRate('build_dist', m, 'dist_build'), Number(((1 / 3) * ctx1 + (2 / 3) * rec1).toFixed(4)), 'one try leans on recency');
  for (let i = 1; i < 4; i++) m = applyLearning(m, cand, { ok: true, detail: 'ok' }, `2026-12-29T20:0${i}:00Z`);
  const ctx4 = contextRate('build_dist', m, 'dist_build');
  const rec4 = recentRate('build_dist', m, 'dist_build');
  assert.equal(learnedRate('build_dist', m, 'dist_build'), Number(((4 / 6) * ctx4 + (2 / 6) * rec4).toFixed(4)), 'four tries lean on the long run');
  assert.equal(learnedRate('fresh_kind', emptyMemory(), 'x'), 0.5);
});

test('agent: recent rate fades toward 0.5 with a 7 day half-life', () => {
  const mem = normalizeMemory({
    version: 1,
    stats: { build_dist: { wins: 4, losses: 0, tries: 4, last: '2026-12-01T00:00:00Z' } },
    trends: { build_dist: { ewma: 0.9, streak: 0, last: '2026-12-01T00:00:00Z' } },
  });
  assert.equal(RECENCY_HALF_LIFE_MS, 7 * 24 * 60 * 60 * 1000);
  assert.equal(recentRate('build_dist', mem), 0.9, 'without a clock the stored trend is used as is');
  assert.equal(Number(recentRate('build_dist', mem, null, '2026-12-01T00:00:00Z').toFixed(4)), 0.9);
  assert.equal(Number(recentRate('build_dist', mem, null, '2026-12-08T00:00:00Z').toFixed(4)), 0.7, 'one half-life fades half of the way to 0.5');
  assert.equal(Number(recentRate('build_dist', mem, null, '2026-12-15T00:00:00Z').toFixed(4)), 0.6, 'two half-lives fade three quarters');
  const obs = { checks: [check('dist_build', false, 'stale'), ...allPassingChecks().filter((c) => c.name !== 'dist_build')] };
  const fresh = decide(obs, mem, { now: '2026-12-01T00:00:00Z' })[0];
  const stale = decide(obs, mem, { now: '2026-12-29T00:00:00Z' })[0];
  assert.ok(stale.score < fresh.score, 'an old trend pulls the score down over time');
});

test('agent: expired blocks become retry probes and a failed probe doubles the cooldown', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'README.md');
      writeFileSync(p, readFileSync(p, 'utf8') + '\nHola equipo, esto es una prueba para el juego.\n');
    },
  });
  try {
    const cand = { kind: 'fix_english_docs', context: 'english_docs', score: 0.5 };
    learn(cand, { ok: false, detail: 'fail 1' }, { env: fx.env, now: '2026-12-29T20:00:00Z' });
    learn(cand, { ok: false, detail: 'fail 2' }, { env: fx.env, now: '2026-12-29T20:01:00Z' });
    const mem = loadMemory(fx.env);
    const obs = observe({ env: fx.env, now: '2026-12-29T21:00:00Z' });
    const during = decide(obs, mem, { now: '2026-12-29T21:00:00Z' }).find((c) => c.kind === 'fix_english_docs');
    assert.equal(during.blocked, true);
    assert.equal(during.retry, false);
    assert.equal(during.cooldown_ms, Date.parse('2026-12-30T02:01:00.000Z') - Date.parse('2026-12-29T21:00:00Z'), 'cooldown left is shown in ms');
    const after = decide(obs, mem, { now: '2026-12-30T03:00:00Z' }).find((c) => c.kind === 'fix_english_docs');
    assert.equal(after.blocked, false);
    assert.equal(after.retry, true, 'after the cooldown the action is a retry probe');
    assert.equal(after.cooldown_ms, 0);
    const report = run_cycle({ env: fx.env, now: '2026-12-30T03:00:00Z' });
    assert.equal(report.chosen.kind, 'fix_english_docs');
    assert.equal(report.chosen.retry, true);
    assert.equal(report.retry, true);
    assert.equal(report.result.ok, false, 'the English fix still fails honestly');
    const saved = loadMemory(fx.env);
    assert.equal(saved.blocked[0].failures, 3);
    assert.equal(saved.blocked[0].until, '2026-12-30T15:00:00.000Z', 'a failed retry doubles the cooldown to 12 hours');
    assert.equal(saved.history[saved.history.length - 1].retry, true);
    assert.equal(saved.history[saved.history.length - 1].changed, false);
  } finally {
    fx.cleanup();
  }
});

test('agent: exploration picks a clean alternative even when it was tried before', () => {
  const fx = makeFixture({
    mutate(dir) {
      const lockPath = path.join(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
      lock.version = '1.12.0';
      lock.packages[''].version = '1.12.0';
      writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      pkg.scripts.build = 'node wrong.mjs';
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    const shaky = { kind: 'sync_version', context: 'version_sync', score: 0.5 };
    const clean = { kind: 'fix_test_script', context: 'test_script', score: 0.5 };
    let m = applyLearning(emptyMemory(), shaky, { ok: false, detail: 'fail' }, '2026-12-29T20:00:00Z');
    for (const [i, ok] of [[1, false], [2, false], [3, false], [4, false], [5, false], [6, false], [7, true]]) {
      m = applyLearning(m, clean, { ok, detail: ok ? 'ok' : 'fail' }, `2026-12-29T20:0${i}:00Z`);
    }
    writeFileSync(path.join(fx.dir, MEMORY_PATH), JSON.stringify(m, null, 2) + '\n');
    const obs = observe({ env: fx.env, now: '2026-12-29T20:05:00Z' });
    const cands = decide(obs, loadMemory(fx.env), { now: '2026-12-29T20:05:00Z' });
    assert.equal(cands[0].kind, 'sync_version', 'the shaky action still ranks first');
    assert.equal(cands[0].streak, 1);
    const alt = cands.find((c) => c.kind === 'fix_test_script');
    assert.equal(alt.tries, 7);
    assert.equal(alt.streak, 0, 'the tried alternative is clean');
    assert.ok(alt.score < cands[0].score, 'the clean alternative scores lower than the shaky top action');
    const report = run_cycle({ env: fx.env, now: '2026-12-29T20:06:00Z' });
    assert.equal(report.explored, true, 'the agent explores a clean alternative');
    assert.equal(report.chosen.kind, 'fix_test_script');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    const fixedPkg = JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8'));
    assert.equal(fixedPkg.scripts.build, 'node scripts/build.mjs');
  } finally {
    fx.cleanup();
  }
});

test('agent: deps_pinned check and pin_deps action fix lock drift', () => {
  const fx = makeFixture({
    mutate(dir) {
      const lockPath = path.join(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
      lock.packages[''].dependencies = { esbuild: '^0.25.10', playwright: '^1.66.1', three: '^0.181.0', wrangler: '^4.42.0' };
      delete lock.packages[''].devDependencies;
      writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'deps_pinned');
    assert.equal(c.ok, false);
    assert.match(c.detail, /package-lock root dependencies has three \^0\.181\.0 != 0\.181\.0/);
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'pin_deps');
    assert.ok(cand, 'deps_pinned failure emits pin_deps');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would sync package-lock.json root specs');
    const lockBefore = JSON.parse(readFileSync(path.join(fx.dir, 'package-lock.json'), 'utf8'));
    assert.equal(lockBefore.packages[''].dependencies.three, '^0.181.0', 'dry run keeps the lock');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'synced package-lock.json root specs');
    const lock = JSON.parse(readFileSync(path.join(fx.dir, 'package-lock.json'), 'utf8'));
    assert.deepEqual(lock.packages[''].dependencies, { three: '0.181.0' });
    assert.deepEqual(lock.packages[''].devDependencies, { esbuild: '0.25.10', playwright: '1.66.1', wrangler: '4.42.0' });
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'deps_pinned').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: pin_deps pins loose specs to the locked version and fails honestly without a lock entry', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      pkg.dependencies.three = '^0.181.0';
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
      const lockPath = path.join(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
      lock.packages[''].dependencies.three = '^0.181.0';
      writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'deps_pinned');
    assert.equal(c.ok, false);
    assert.match(c.detail, /three \^0\.181\.0 is not pinned/);
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'pin_deps');
    const r = act(cand, { env: fx.env });
    assert.equal(r.ok, true);
    assert.equal(r.detail, 'pinned three ^0.181.0 -> 0.181.0 and synced package-lock.json root specs');
    const pkg = JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8'));
    assert.equal(pkg.dependencies.three, '0.181.0');
    const lock = JSON.parse(readFileSync(path.join(fx.dir, 'package-lock.json'), 'utf8'));
    assert.equal(lock.packages[''].dependencies.three, '0.181.0');
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'deps_pinned').ok, true);

    const lockPath = path.join(fx.dir, 'package-lock.json');
    const broken = JSON.parse(readFileSync(lockPath, 'utf8'));
    delete broken.packages['node_modules/three'];
    writeFileSync(lockPath, JSON.stringify(broken, null, 2) + '\n');
    const obs2 = observe({ env: fx.env });
    assert.equal(obs2.checks.find((x) => x.name === 'deps_pinned').ok, false);
    assert.match(obs2.checks.find((x) => x.name === 'deps_pinned').detail, /three has no locked version/);
    const r2 = act(decide(obs2, loadMemory(fx.env)).find((x) => x.kind === 'pin_deps'), { env: fx.env });
    assert.equal(r2.ok, false);
    assert.match(r2.detail, /no locked version for three/);
  } finally {
    fx.cleanup();
  }
});

test('agent: menu_line check and fix_menu_line action repair the menu strip', () => {
  const fx = makeFixture({
    mutate(dir) {
      let html = readFileSync(path.join(dir, 'index.html'), 'utf8');
      html = html.replace(/[ \t]*<div class="agent-line" id="agent-line"[\s\S]*?<\/div>\r?\n/, '');
      writeFileSync(path.join(dir, 'index.html'), html);
      let js = readFileSync(path.join(dir, 'src/menu.js'), 'utf8');
      js = js.replace(/^import \{ panelLine \} from '\.\/agent\.js';\r?\n/m, '');
      js = js.replace(/[ \t]*const agentEl = \$\('agent-line-text'\);\r?\n[ \t]*if \(agentEl\) agentEl\.textContent = panelLine\(\);\r?\n/, '');
      writeFileSync(path.join(dir, 'src/menu.js'), js);
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'menu_line');
    assert.equal(c.ok, false);
    assert.match(c.detail, /index\.html has no agent line strip/);
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_menu_line');
    assert.ok(cand, 'menu_line failure emits fix_menu_line');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would fix the menu agent line in index.html, src/menu.js');
    assert.ok(!readFileSync(path.join(fx.dir, 'index.html'), 'utf8').includes('agent-line'), 'dry run keeps index.html');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'fixed the menu agent line in index.html, src/menu.js');
    const html = readFileSync(path.join(fx.dir, 'index.html'), 'utf8');
    assert.match(html, /class="agent-line" id="agent-line"/);
    assert.match(html, /<span class="agent-badge">REPO AGENT<\/span>/);
    assert.match(html, /id="agent-line-text">agent: nothing to do · hit rate 0% \(0\/0\) · 0 blocked</);
    assert.ok(html.indexOf('brand-tag') < html.indexOf('agent-line'), 'strip sits in the brand row');
    const js = readFileSync(path.join(fx.dir, 'src/menu.js'), 'utf8');
    assert.ok(js.includes("import { panelLine } from './agent.js';"));
    assert.ok(js.includes("if (agentEl) agentEl.textContent = panelLine();"));
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'menu_line').ok, true);

    let js2 = readFileSync(path.join(fx.dir, 'src/menu.js'), 'utf8');
    js2 = js2.replace(/^import \{ panelLine \} from '\.\/agent\.js';\r?\n/m, '');
    writeFileSync(path.join(fx.dir, 'src/menu.js'), js2);
    const obs2 = observe({ env: fx.env });
    const c2 = obs2.checks.find((x) => x.name === 'menu_line');
    assert.equal(c2.ok, false);
    assert.match(c2.detail, /src\/menu\.js does not import panelLine/);
    const r2 = act(decide(obs2, loadMemory(fx.env)).find((x) => x.kind === 'fix_menu_line'), { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.detail, 'fixed the menu agent line in src/menu.js');
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'menu_line').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: changelog must be newest first and add_changelog_entry moves it to the top', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'CHANGELOG.md');
      let log = readFileSync(p, 'utf8');
      const m = log.match(/^## 1\.23\.0[\s\S]*?(?=^## 1\.22\.0)/m);
      assert.ok(m, 'fixture has a 1.23.0 entry');
      log = log.replace(m[0], '');
      log = log.replace(/(^## 1\.22\.0[\s\S]*?)(?=^## 1\.21\.0)/m, `$1${m[0]}`);
      writeFileSync(p, log);
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'changelog');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'CHANGELOG top entry is 1.22.0 but current is 1.23.0');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'add_changelog_entry');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would move CHANGELOG 1.23.0 to the top');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'moved CHANGELOG 1.23.0 to the top');
    const log = readFileSync(path.join(fx.dir, 'CHANGELOG.md'), 'utf8');
    assert.ok(log.indexOf('## 1.23.0') < log.indexOf('## 1.22.0'));
    assert.ok(log.indexOf('## 1.22.0') < log.indexOf('## 1.21.0'));
    assert.ok(log.startsWith('# Changelog'));
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'changelog').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: README notes need a bullet and fix_readme_version fills an empty section', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'README.md');
      let readme = readFileSync(p, 'utf8');
      const eol = readme.includes('\r\n') ? '\r\n' : '\n';
      readme = readme.replace(/^(## What is new in v1\.23\.0[ \t]*\r?\n)[\s\S]*?(?=^## What was new in v1\.22\.0)/m, `$1${eol}`);
      writeFileSync(p, readme);
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'readme_version');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'README notes for v1.23.0 have no bullets');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_readme_version');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added a bullet to the v1.23.0 README notes');
    const readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.match(readme, /## What is new in v1\.23\.0\r?\n\r?\n- See the \[changelog\]\(CHANGELOG\.md\) for the changes in this version\.\r?\n\r?\n## What was new in v1\.22\.0/);
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'readme_version').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: tidy_memory prunes old orphan trends', () => {
  const now = '2026-12-29T22:00:00Z';
  const mem = normalizeMemory({
    version: 1,
    stats: { build_dist: { wins: 1, losses: 0, tries: 1, last: '2026-12-29T20:00:00Z' } },
    contexts: { 'build_dist|dist_build': { wins: 1, losses: 0, tries: 1, last: '2026-12-29T20:00:00Z' } },
    trends: {
      build_dist: { ewma: 0.675, streak: 0, last: '2026-12-29T20:00:00Z' },
      'fix_docs_index|old_check': { ewma: 0.2, streak: 0, last: '2026-10-01T00:00:00Z' },
      old_kind: { ewma: 0.3, streak: 0, last: '2026-10-02T00:00:00Z' },
      fresh_orphan: { ewma: 0.4, streak: 0, last: '2026-12-29T21:00:00Z' },
    },
    blocked: [],
    history: [],
  });
  const plan = tidyPlan(mem, now);
  assert.deepEqual(plan.orphanTrends.slice().sort(), ['fix_docs_index|old_check', 'old_kind']);
  const env = memEnv({ [MEMORY_PATH]: JSON.stringify(mem) });
  const cands = decide({ checks: allPassingChecks() }, mem, { now });
  assert.equal(cands.length, 1);
  assert.equal(cands[0].kind, 'tidy_memory');
  assert.match(cands[0].reason, /2 orphan trends/);
  const dry = act(cands[0], { env, dryRun: true, now });
  assert.equal(dry.detail, 'would tidy memory: pruned 2 orphan trends');
  const r = act(cands[0], { env, now });
  assert.equal(r.detail, 'tidied memory: pruned 2 orphan trends');
  const saved = JSON.parse(env.read(MEMORY_PATH));
  assert.equal(saved.trends['fix_docs_index|old_check'], undefined);
  assert.equal(saved.trends.old_kind, undefined);
  assert.ok(saved.trends.build_dist);
  assert.ok(saved.trends.fresh_orphan, 'a fresh orphan trend is kept');
});

test('agent: status shows failure streaks and the next retry time', () => {
  const env = memEnv();
  const cand = { kind: 'run_tests', context: 'tests_pass', score: 0.5 };
  learn(cand, { ok: false, detail: 'f1' }, { env, now: '2026-12-29T20:00:00Z' });
  learn(cand, { ok: false, detail: 'f2' }, { env, now: '2026-12-29T20:01:00Z' });
  const s = status({ env });
  assert.equal(s.streaks.run_tests, 2);
  assert.equal(s.confidence.run_tests.streak, 2);
  assert.equal(s.next_retry, '2026-12-30T02:01:00.000Z');
  assert.equal(s.blocked_count, 1);
  const env2 = memEnv();
  learn({ kind: 'build_dist', context: 'dist_build', score: 0.5 }, { ok: true, detail: 'ok' }, { env: env2, now: '2026-12-29T20:00:00Z' });
  const s2 = status({ env: env2 });
  assert.equal(s2.streaks.build_dist, 0);
  assert.equal(s2.next_retry, null);
});

test('agent: observation caches file reads and reports its duration', () => {
  const fx = makeFixture();
  try {
    const counts = new Map();
    const realRead = fx.env.read.bind(fx.env);
    fx.env.read = (rel) => {
      counts.set(rel, (counts.get(rel) || 0) + 1);
      return realRead(rel);
    };
    const obs = observe({ env: fx.env, now: '2026-12-29T20:00:00Z' });
    assert.equal(typeof obs.ms, 'number');
    assert.ok(obs.ms >= 0);
    assert.equal(counts.get('src/utils.js'), 1, 'a source file is read once per observation');
    assert.equal(counts.get('README.md'), 1, 'README is read once per observation');
    assert.equal(counts.get('public/evolution.html'), 1, 'evolution page is read once per observation');
    assert.equal(obs.checks.every((c) => c.ok), true, 'the fixture passes every check');
  } finally {
    fx.cleanup();
  }
});

// ---------- real cycle and CLI ----------

test('agent: real run cycle uses the repo checks, fixes drift and writes .agent/memory.json', () => {
  const fx = makeFixture({
    realTests: true,
    mutate(dir) {
      const lockPath = path.join(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
      lock.version = '1.12.0';
      lock.packages[''].version = '1.12.0';
      writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
    },
  });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-29T20:10:00Z' });
    assert.equal(report.observation.tests.total >= 111, true, 'real unit tests ran in the fixture');
    assert.equal(report.observation.tests.failed, 0);
    assert.equal(report.chosen.kind, 'sync_version');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.report_line, 'agent: sync version files · hit rate 100% (1/1) · 0 blocked');
    assert.equal(report.memory.blocked_count, 0);

    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.version, 1);
    assert.deepEqual(saved.stats.sync_version, { wins: 1, losses: 0, tries: 1, last: '2026-12-29T20:10:00Z' });
    assert.equal(saved.history.length, 1);
    assert.equal(saved.history[0].kind, 'sync_version');
    assert.equal(saved.history[0].ok, true);

    // Reload from disk with a new environment: same stats.
    const reloaded = loadMemory(createNodeEnv(fx.dir));
    assert.deepEqual(reloaded.stats, saved.stats);
    assert.equal(reloaded.history.length, 1);

    // Second cycle: everything passes, nothing to do, memory stays the same.
    const second = run_cycle({ env: fx.env, now: '2026-12-29T20:11:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.result, null);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
    assert.equal(second.observation.checks.every((c) => c.ok), true, 'all checks pass after the fix');
    assert.equal(JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8')).history.length, 1);
  } finally {
    fx.cleanup();
  }
});

test('agent: observe reads the real repo signals', () => {
  const env = createNodeEnv(ROOT);
  const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const obs = observe({ env });
  assert.equal(obs.version, pkg.version);
  assert.ok(obs.tests.total >= 111, 'real unit tests ran');
  assert.equal(obs.tests.failed, 0);
  assert.equal(obs.tests.command, 'node --test tests/unit.test.mjs');
  assert.equal(typeof obs.tests.cached, 'boolean');
  assert.equal(typeof obs.tests.ms, 'number');
  for (const name of CHECK_NAMES) assert.ok(obs.checks.some((c) => c.name === name), `check ${name} present`);
  assert.equal(obs.checks.find((c) => c.name === 'test_script').ok, true, 'package scripts are complete');
  assert.equal(obs.checks.find((c) => c.name === 'evolution_page').ok, true, 'EVOLUTION page has the current stage');
  assert.equal(obs.checks.find((c) => c.name === 'deps_pinned').ok, true, 'dependencies are pinned and in sync');
  assert.equal(obs.checks.find((c) => c.name === 'menu_line').ok, true, 'menu agent line is wired');
  assert.equal(obs.checks.find((c) => c.name === 'editorconfig').ok, true, '.editorconfig has the shared editor rules');
  assert.equal(obs.checks.find((c) => c.name === 'package_license').ok, true, 'package.json license is MIT');
  assert.equal(obs.checks.find((c) => c.name === 'worker_docs').ok, true, 'README lists every worker route');
  assert.equal(obs.checks.find((c) => c.name === 'node_version').ok, true, 'Node 24 is pinned in .nvmrc and package.json');
  assert.equal(obs.checks.find((c) => c.name === 'evolution_meta').ok, true, 'evolution page has social meta tags');
  assert.equal(typeof obs.ms, 'number');
  assert.equal(obs.deps.total, 4);
  assert.equal(obs.deps.pinned, 4);
  assert.equal(obs.ci.state, 'unknown');
  assert.match(obs.timestamp, /^\d{4}-\d{2}-\d{2}T/);
  assert.ok(Array.isArray(obs.errors) && obs.errors.length <= 10);
});

test('agent: CLI status, dry run and reset-memory work with --root', () => {
  const fx = makeFixture({
    mutate(dir) {
      const lockPath = path.join(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
      lock.version = '1.12.0';
      lock.packages[''].version = '1.12.0';
      writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
    },
  });
  try {
    const cli = path.join(ROOT, 'tools/agent-cli.mjs');
    const runCli = (args) => spawnSync(process.execPath, [cli, ...args], { cwd: ROOT, encoding: 'utf8', windowsHide: true, timeout: 60000 });
    const st = runCli(['status', '--json', '--root', fx.dir]);
    assert.equal(st.status, 0, st.stderr);
    const summary = JSON.parse(st.stdout);
    assert.equal(summary.hit_rate, 0);
    assert.equal(summary.blocked_count, 0);
    assert.equal(typeof summary.confidence, 'object');
    assert.equal(typeof summary.recent, 'object');
    assert.equal(summary.cycles, 0);

    const stText = runCli(['status', '--root', fx.dir]);
    assert.equal(stText.status, 0, stText.stderr);
    assert.match(stText.stdout, /^agent: nothing to do · hit rate 0% \(0\/0\) · 0 blocked/m);
    assert.match(stText.stdout, /cycles: 0/);

    const before = snapshot(fx.dir);
    const dry = runCli(['run', '--dry-run', '--json', '--root', fx.dir]);
    assert.equal(dry.status, 0, dry.stderr);
    const report = JSON.parse(dry.stdout);
    assert.equal(report.dry_run, true);
    assert.equal(report.chosen.kind, 'sync_version');
    assert.equal(report.result.ok, true);
    assert.equal(report.report_line, 'agent: sync version files · hit rate 0% (0/0) · 0 blocked');
    assert.deepEqual(snapshot(fx.dir), before, 'CLI dry run changes nothing');

    const reset = runCli(['reset-memory', '--json', '--root', fx.dir]);
    assert.equal(reset.status, 0, reset.stderr);
    const out = JSON.parse(reset.stdout);
    assert.ok(out.archived && out.archived.startsWith('.agent/memory.archive-'));
    assert.ok(existsSync(path.join(fx.dir, out.archived)));
    assert.deepEqual(JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8')), emptyMemory());

    const help = runCli(['help']);
    assert.equal(help.status, 0);
    assert.match(help.stdout, /node tools\/agent-cli\.mjs run/);
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.16.0: round four ----------

test('agent: license check fails when LICENSE is missing and add_license creates the MIT file', () => {
  const fx = makeFixture({ mutate(dir) { rmSync(path.join(dir, 'LICENSE')); } });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'license');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'LICENSE file is missing');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'add_license');
    assert.ok(cand, 'license failure emits add_license');
    assert.equal(cand.context, 'license');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would add LICENSE');
    assert.equal(existsSync(path.join(fx.dir, 'LICENSE')), false, 'dry run keeps the repo without LICENSE');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added LICENSE');
    const text = readFileSync(path.join(fx.dir, 'LICENSE'), 'utf8');
    assert.match(text, /^MIT License/);
    assert.match(text, /Copyright \(c\) 2026 ezurinho/);
    assert.match(text, /Permission is hereby granted, free of charge/);
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(act(cand, { env: fx.env }).detail, 'MIT license and README section are already in place');
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'license').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: add_license repairs the README License section and rejects a non-MIT LICENSE', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'README.md');
      let readme = readFileSync(p, 'utf8');
      readme = readme.replace(/^## License[\s\S]*$/m, '');
      writeFileSync(p, readme.trimEnd() + '\n');
    },
  });
  try {
    let obs = observe({ env: fx.env });
    let c = obs.checks.find((x) => x.name === 'license');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'README has no License section');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'add_license');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added README.md');
    const readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.match(readme, /## License\r?\n\r?\nMIT\. See \[LICENSE\]\(LICENSE\)\.\r?\n$/);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'license').ok, true);

    let readme2 = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    readme2 = readme2.replace(/MIT\. See \[LICENSE\]\(LICENSE\)\./, 'MIT.');
    writeFileSync(path.join(fx.dir, 'README.md'), readme2);
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'license');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'README License section does not link LICENSE');
    const r2 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'add_license'), { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.detail, 'added README.md');
    assert.match(readFileSync(path.join(fx.dir, 'README.md'), 'utf8'), /MIT\. See \[LICENSE\]\(LICENSE\)\./);

    writeFileSync(path.join(fx.dir, 'LICENSE'), 'Apache License\nVersion 2.0\n');
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'license');
    assert.equal(c.ok, false);
    assert.match(c.detail, /LICENSE is not the MIT license/);
    const r3 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'add_license'), { env: fx.env });
    assert.equal(r3.ok, false);
    assert.equal(r3.changed, false);
    assert.equal(r3.detail, 'LICENSE exists but is not the MIT license');
  } finally {
    fx.cleanup();
  }
});

test('agent: old failure streaks expire after 7 days', () => {
  assert.equal(STREAK_TTL_MS, 7 * 24 * 60 * 60 * 1000);
  const cand = { kind: 'sync_version', context: 'version_sync', score: 0.5 };
  const oldMem = applyLearning(emptyMemory(), cand, { ok: false, detail: 'drift' }, '2026-12-01T00:00:00Z');
  assert.equal(failureStreak('sync_version', oldMem, 'version_sync'), 1);
  assert.equal(failureStreak('sync_version', oldMem, 'version_sync', '2026-12-05T00:00:00Z'), 1, 'a fresh streak still counts');
  assert.equal(failureStreak('sync_version', oldMem, 'version_sync', '2026-12-10T00:00:00Z'), 0, 'a streak older than 7 days expires');
  assert.equal(confidence('sync_version', oldMem, '2026-12-10T00:00:00Z').streak, 0, 'confidence ignores an expired streak');
  const memStore = memEnv({ [MEMORY_PATH]: JSON.stringify(oldMem) });
  assert.equal(status({ env: memStore }).streaks.sync_version, 1);
  assert.equal(status({ env: memStore, now: '2026-12-10T00:00:00Z' }).streaks.sync_version, 0);

  const fx = makeFixture({
    mutate(dir) {
      const lockPath = path.join(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
      lock.version = '1.12.0';
      lock.packages[''].version = '1.12.0';
      writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
      const p = path.join(dir, 'README.md');
      writeFileSync(p, readFileSync(p, 'utf8') + '\nHola equipo, esto es una prueba para el juego.\n');
      writeFileSync(path.join(dir, MEMORY_PATH), JSON.stringify(oldMem, null, 2) + '\n');
    },
  });
  try {
    const fresh = run_cycle({ env: fx.env, now: '2026-12-05T00:00:00Z' });
    assert.equal(fresh.explored, true, 'a fresh failure streak pushes the agent to explore');
    assert.equal(fresh.chosen.kind, 'fix_english_docs');
    writeFileSync(path.join(fx.dir, MEMORY_PATH), JSON.stringify(oldMem, null, 2) + '\n');
    const stale = run_cycle({ env: fx.env, now: '2026-12-10T00:00:00Z' });
    assert.equal(stale.candidates.find((c) => c.kind === 'sync_version').streak, 0, 'the expired streak is 0 in decide');
    assert.equal(stale.explored, false, 'an expired streak no longer forces exploration');
    assert.equal(stale.chosen.kind, 'sync_version', 'the top action runs normally');
    assert.equal(stale.result.ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: status shows per-context confidence and recent rates', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'fcw-ctx-'));
  try {
    const env = createNodeEnv(dir);
    const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
    for (let i = 0; i < 6; i++) learn(cand, { ok: true, detail: 'ok' }, { env, now: `2026-12-29T20:0${i}:00Z` });
    const s = status({ env });
    const cc = s.context_confidence['build_dist|dist_build'];
    assert.ok(cc, 'context confidence is present');
    assert.equal(cc.tries, 6);
    assert.equal(cc.level, 'high');
    assert.ok(cc.score > 0.55);
    assert.ok(cc.recent > 0.9);
    assert.equal(cc.streak, 0);
    const empty = contextConfidence('build_dist', emptyMemory(), 'dist_build');
    assert.equal(empty.level, 'none');
    assert.equal(empty.tries, 0);
    assert.equal(empty.rate, 0.5);
    assert.equal(empty.streak, 0);

    const bad = memEnv();
    const fail = { kind: 'run_tests', context: 'tests_pass', score: 0.5 };
    learn(fail, { ok: false, detail: 'f1' }, { env: bad, now: '2026-12-29T20:00:00Z' });
    const bs = status({ env: bad });
    assert.equal(bs.context_confidence['run_tests|tests_pass'].level, 'low');
    assert.equal(bs.context_confidence['run_tests|tests_pass'].streak, 1);
    assert.ok(bs.context_confidence['run_tests|tests_pass'].rate < 0.5);

    const cli = path.join(ROOT, 'tools/agent-cli.mjs');
    const res = spawnSync(process.execPath, [cli, 'status', '--root', dir], { cwd: ROOT, encoding: 'utf8', windowsHide: true, timeout: 60000 });
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, /^contexts:$/m);
    assert.match(res.stdout, /build_dist\|dist_build: 6 tries recent \d+% confidence high/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('agent: observation reports the fingerprint and check summary and hashes each text once', () => {
  const fx = makeFixture();
  try {
    const fp = computeFingerprint(fx.env);
    const hashed = new Map();
    const realHash = fx.env.hash.bind(fx.env);
    fx.env.hash = (text) => {
      const key = String(text);
      hashed.set(key, (hashed.get(key) || 0) + 1);
      return realHash(text);
    };
    const obs = observe({ env: fx.env, now: '2026-12-29T20:00:00Z' });
    assert.equal(obs.check_summary.total, CHECK_NAMES.length);
    assert.equal(obs.check_summary.passed, CHECK_NAMES.length);
    assert.equal(obs.check_summary.failed, 0);
    assert.equal(obs.fingerprint, fp, 'the observation keeps the source fingerprint');
    const utils = readFileSync(path.join(fx.dir, 'src/utils.js'), 'utf8');
    assert.equal(hashed.get(utils), 1, 'a shared source file is hashed once per observation');
    const readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.equal(hashed.has(readme), false, 'docs are not hashed for fingerprints');
  } finally {
    fx.cleanup();
  }
});

test('agent: ties go to the action with fewer tries and candidates show confidence', () => {
  const mem = normalizeMemory({
    version: 1,
    stats: { add_license: { wins: 1, losses: 1, tries: 2, last: '2026-12-29T20:00:00Z' } },
    contexts: { 'add_license|license': { wins: 1, losses: 1, tries: 2, last: '2026-12-29T20:00:00Z' } },
    blocked: [],
    history: [],
  });
  const obs = {
    checks: [check('license', false, 'missing'), check('docs_index', false, 'old'), ...allPassingChecks().filter((c) => c.name !== 'license' && c.name !== 'docs_index')],
  };
  const cands = decide(obs, mem, { now: '2026-12-29T20:05:00Z' });
  const lic = cands.find((c) => c.kind === 'add_license');
  const idx = cands.find((c) => c.kind === 'fix_docs_index');
  assert.equal(lic.base, idx.base, 'both actions share base 0.8');
  assert.equal(lic.tries, 2);
  assert.equal(idx.tries, 0);
  assert.equal(lic.score, idx.score, 'both actions tie on score');
  assert.equal(cands[0].kind, 'fix_docs_index', 'the untried action wins the tie');
  assert.equal(lic.confidence, 'medium');
  assert.equal(idx.confidence, 'none');

  const tried = decide(
    { checks: [check('license', false, 'missing'), ...allPassingChecks().filter((c) => c.name !== 'license')] },
    normalizeMemory({ version: 1, stats: { add_license: { wins: 3, losses: 0, tries: 3, last: '2026-12-29T20:00:00Z' } }, blocked: [], history: [] }),
    { now: '2026-12-29T20:05:00Z' }
  );
  assert.equal(tried[0].confidence, 'medium', 'a tried action shows its confidence level');
});

test('agent: real run cycle adds a missing LICENSE and records the win', () => {
  const fx = makeFixture({ mutate(dir) { rmSync(path.join(dir, 'LICENSE')); } });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-30T16:30:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'license').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'add_license');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'added LICENSE');
    assert.equal(report.report_line, 'agent: add MIT license · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.add_license.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'add_license');
    assert.equal(existsSync(path.join(fx.dir, 'LICENSE')), true);
    const second = run_cycle({ env: fx.env, now: '2026-12-30T16:31:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.21.0: round five ----------

test('agent: gitignore check fails when rules are missing and fix_gitignore adds them', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, '.gitignore');
      const lines = readFileSync(p, 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.trim() && l.trim() !== 'dist/' && l.trim() !== '.dev.vars' && l.trim() !== '.env');
      writeFileSync(p, lines.join('\n') + '\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'gitignore');
    assert.equal(c.ok, false);
    assert.equal(c.detail, '.gitignore is missing rules: dist/, .dev.vars, .env');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_gitignore');
    assert.ok(cand, 'gitignore failure emits fix_gitignore');
    assert.equal(cand.context, 'gitignore');
    assert.equal(cand.title, 'fix .gitignore rules');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would add .gitignore rules: dist/, .dev.vars, .env');
    assert.equal(readFileSync(path.join(fx.dir, '.gitignore'), 'utf8').includes('.dev.vars'), false, 'dry run keeps .gitignore');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added .gitignore rules: dist/, .dev.vars, .env');
    const text = readFileSync(path.join(fx.dir, '.gitignore'), 'utf8');
    assert.match(text, /^dist\/$/m);
    assert.match(text, /^\.dev\.vars$/m);
    assert.match(text, /^\.env$/m);
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(act(cand, { env: fx.env }).detail, '.gitignore already has all ignore rules');
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'gitignore').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: fix_gitignore creates a missing .gitignore with every rule', () => {
  const fx = makeFixture({ mutate(dir) { rmSync(path.join(dir, '.gitignore')); } });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'gitignore');
    assert.equal(c.ok, false);
    assert.equal(c.detail, '.gitignore is missing');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_gitignore');
    const r = act(cand, { env: fx.env });
    assert.equal(r.ok, true);
    assert.equal(r.changed, true);
    assert.equal(r.detail, `added .gitignore rules: ${GITIGNORE_RULES.join(', ')}`);
    const text = readFileSync(path.join(fx.dir, '.gitignore'), 'utf8');
    for (const rule of GITIGNORE_RULES) assert.ok(text.split(/\r?\n/).includes(rule), `rule ${rule} written`);
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'gitignore').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: dist_assets fails when a required dist file is missing and build_dist wants a rebuild', () => {
  const fx = makeFixture({ mutate(dir) { rmSync(path.join(dir, 'dist/evolution.html')); } });
  try {
    const obs = observe({ env: fx.env });
    assert.equal(obs.checks.find((x) => x.name === 'dist_build').ok, true, 'fingerprint is still fresh');
    const c = obs.checks.find((x) => x.name === 'dist_assets');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'dist is missing: evolution.html');
    const cands = decide(obs, loadMemory(fx.env));
    const assetCand = cands.find((x) => x.kind === 'build_dist' && x.context === 'dist_assets');
    assert.ok(assetCand, 'dist_assets failure emits build_dist for the dist_assets context');
    assert.equal(cands.some((x) => x.kind === 'refresh_checksums'), true, 'checksums also sees the missing file');
    assert.equal(DIST_REQUIRED.length, 7);
    const dry = act(assetCand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would run node scripts/build.mjs (dist missing files)');
    const r = act(assetCand, { env: fx.env });
    assert.equal(r.ok, false);
    assert.equal(r.changed, false);
    assert.equal(r.detail, 'scripts/build.mjs is missing');
  } finally {
    fx.cleanup();
  }
});

test('agent: recency rate decays over quiet time before the next outcome lands', () => {
  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
  const first = applyLearning(emptyMemory(), cand, { ok: true, detail: 'ok' }, '2026-12-01T00:00:00Z');
  const ewma1 = first.trends['build_dist|dist_build'].ewma;
  assert.equal(ewma1, 0.675);
  const decayed = 0.5 + (ewma1 - 0.5) * 0.25;
  const expected = Number((FLIP_ALPHA * decayed).toFixed(4));
  const later = applyLearning(first, cand, { ok: false, detail: 'fail' }, '2026-12-15T00:00:00Z');
  assert.equal(later.trends['build_dist|dist_build'].ewma, expected);
  assert.equal(later.trends['build_dist|dist_build'].ewma, 0.2719);
  const quick = applyLearning(first, cand, { ok: false, detail: 'fail' }, '2026-12-01T00:01:00Z');
  assert.ok(later.trends['build_dist|dist_build'].ewma < quick.trends['build_dist|dist_build'].ewma, 'a quiet gap fades the old win before the loss lands');
  assert.equal(later.trends['build_dist|dist_build'].streak, 1);
  assert.equal(quick.trends['build_dist|dist_build'].streak, 1);
});

test('agent: failures older than 7 days do not stack into a block', () => {
  const cand = { kind: 'fix_english_docs', context: 'english_docs', score: 0.5 };
  const first = applyLearning(emptyMemory(), cand, { ok: false, detail: 'f1' }, '2026-12-01T00:00:00Z');
  assert.equal(failureStreak('fix_english_docs', first, 'english_docs'), 1);
  const later = applyLearning(first, cand, { ok: false, detail: 'f2' }, '2026-12-10T00:00:00Z');
  assert.equal(isBlocked(later, 'fix_english_docs', 'english_docs'), false, 'a failure 9 days later starts a fresh streak');
  assert.equal(later.blocked.length, 0);
  assert.equal(failureStreak('fix_english_docs', later, 'english_docs'), 1, 'the streak restarts at 1 after the quiet gap');
  assert.equal(later.trends['fix_english_docs|english_docs'].streak, 1);
  const close = applyLearning(first, cand, { ok: false, detail: 'f2' }, '2026-12-02T00:00:00Z');
  assert.equal(isBlocked(close, 'fix_english_docs', 'english_docs'), true, 'two failures within 7 days still block');
  assert.equal(close.blocked[0].failures, 2);
  assert.equal(failureStreak('fix_english_docs', close, 'english_docs'), 2);
});

test('agent: real run cycle fixes missing gitignore rules and records the win', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, '.gitignore');
      const lines = readFileSync(p, 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.trim() && l.trim() !== '.dev.vars');
      writeFileSync(p, lines.join('\n') + '\n');
    },
  });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-30T17:00:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'gitignore').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'fix_gitignore');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'added .gitignore rules: .dev.vars');
    assert.equal(report.report_line, 'agent: fix .gitignore rules · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.fix_gitignore.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'fix_gitignore');
    assert.equal(existsSync(path.join(fx.dir, '.gitignore')), true);
    const second = run_cycle({ env: fx.env, now: '2026-12-30T17:01:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.23.0: round eleven ----------

test('agent: editorconfig check fails when missing and add_editorconfig creates the file', () => {
  const fx = makeFixture({ mutate(dir) { rmSync(path.join(dir, '.editorconfig')); } });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'editorconfig');
    assert.equal(c.ok, false);
    assert.equal(c.detail, '.editorconfig is missing');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'add_editorconfig');
    assert.ok(cand, 'editorconfig failure emits add_editorconfig');
    assert.equal(cand.context, 'editorconfig');
    assert.equal(cand.title, 'add .editorconfig');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would add .editorconfig (root, utf-8, lf, 2 spaces)');
    assert.equal(existsSync(path.join(fx.dir, EDITORCONFIG_PATH)), false, 'dry run keeps the repo without .editorconfig');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added .editorconfig (root, utf-8, lf, 2 spaces)');
    const text = readFileSync(path.join(fx.dir, EDITORCONFIG_PATH), 'utf8');
    assert.equal(text, EDITORCONFIG);
    for (const rule of EDITORCONFIG_RULES) assert.ok(text.split(/\r?\n/).includes(rule), `rule ${rule} written`);
    assert.equal(EDITORCONFIG_RULES.length, 6);
    const r2 = act(cand, { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.changed, false);
    assert.equal(r2.detail, '.editorconfig already has all 6 editor rules');
    const after = observe({ env: fx.env });
    assert.equal(after.checks.find((x) => x.name === 'editorconfig').ok, true);
    assert.equal(after.checks.find((x) => x.name === 'editorconfig').detail, '.editorconfig has all 6 editor rules');
  } finally {
    fx.cleanup();
  }
});

test('agent: add_editorconfig reports an honest failure for an incomplete file', () => {
  const fx = makeFixture({
    mutate(dir) {
      writeFileSync(path.join(dir, '.editorconfig'), 'root = true\n\n[*]\nindent_style = space\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'editorconfig');
    assert.equal(c.ok, false);
    assert.equal(c.detail, '.editorconfig is missing rules: charset = utf-8, end_of_line = lf, indent_size = 2, insert_final_newline = true');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'add_editorconfig');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, false);
    assert.equal(r1.changed, false);
    assert.equal(r1.detail, '.editorconfig exists but is missing rules: charset = utf-8, end_of_line = lf, indent_size = 2, insert_final_newline = true');
    assert.equal(readFileSync(path.join(fx.dir, '.editorconfig'), 'utf8'), 'root = true\n\n[*]\nindent_style = space\n', 'an existing file is left untouched');
  } finally {
    fx.cleanup();
  }
});

test('agent: ucb scores add a UCB1 optimism bonus that shrinks with tries', () => {
  assert.equal(EXPLORE_C, 0.25);
  const obs = { checks: [check('dist_build', false, 'stale'), ...allPassingChecks().filter((c) => c.name !== 'dist_build')] };
  const fresh = decide(obs, emptyMemory(), { now: '2026-12-29T20:05:00Z' }).find((c) => c.kind === 'build_dist');
  assert.equal(fresh.tries, 0);
  assert.equal(fresh.score, 0.5938);
  assert.equal(fresh.ucb, Number((fresh.score + EXPLORE_C * fresh.base * Math.sqrt(Math.log(2))).toFixed(4)));
  assert.equal(fresh.ucb, 0.7915);

  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
  let m = emptyMemory();
  for (const i of [1, 2, 3]) m = applyLearning(m, cand, { ok: true, detail: 'ok' }, `2026-12-29T20:0${i}:00Z`);
  const tried = decide(obs, m, { now: '2026-12-29T20:05:00Z' }).find((c) => c.kind === 'build_dist');
  assert.equal(tried.tries, 3);
  const eff = effectiveTries(3, '2026-12-29T20:03:00Z', '2026-12-29T20:05:00Z');
  assert.equal(tried.ucb, Number((tried.score + EXPLORE_C * tried.base * Math.sqrt(Math.log(5) / (eff + 1))).toFixed(4)));
  assert.ok(fresh.ucb - fresh.score > tried.ucb - tried.score, 'the optimism bonus shrinks as the action gets tried');

  let many = emptyMemory();
  const other = { kind: 'sync_version', context: 'version_sync', score: 0.5 };
  for (let i = 0; i < 12; i++) many = applyLearning(many, other, { ok: true, detail: 'ok' }, `2026-12-29T20:${String(i).padStart(2, '0')}:00Z`);
  const busy = decide(obs, many, { now: '2026-12-29T20:20:00Z' }).find((c) => c.kind === 'build_dist');
  assert.equal(busy.tries, 0);
  assert.equal(busy.score, fresh.score);
  assert.equal(busy.ucb, Number((busy.score + EXPLORE_C * busy.base * Math.sqrt(Math.log(14))).toFixed(4)));
  assert.ok(busy.ucb > fresh.ucb, 'the log term grows the bonus when other actions gather outcomes');
});

test('agent: UCB exploration picks an untried clean action over a tried one with a higher score', () => {
  const fx = makeFixture({
    mutate(dir) {
      const lockPath = path.join(dir, 'package-lock.json');
      const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
      lock.version = '1.12.0';
      lock.packages[''].version = '1.12.0';
      writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
      const readmePath = path.join(dir, 'README.md');
      let readme = readFileSync(readmePath, 'utf8');
      readme = readme.replace(/^## What is new in v1\.23\.0[\s\S]*?(?=^## What was new in v1\.22\.0)/m, '');
      writeFileSync(readmePath, readme);
      writeFileSync(path.join(dir, 'src/utils.js'), readFileSync(path.join(dir, 'src/utils.js'), 'utf8') + '\n// changed\n');
    },
  });
  try {
    const blocked = { kind: 'fix_readme_version', context: 'readme_version', score: 0.5 };
    learn(blocked, { ok: false, detail: 'fail 1' }, { env: fx.env, now: '2026-12-29T20:00:00Z' });
    learn(blocked, { ok: false, detail: 'fail 2' }, { env: fx.env, now: '2026-12-29T20:01:00Z' });
    const triedCand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
    learn(triedCand, { ok: true, detail: 'ok' }, { env: fx.env, now: '2026-12-29T20:02:00Z' });
    learn(triedCand, { ok: false, detail: 'fail' }, { env: fx.env, now: '2026-12-29T20:03:00Z' });
    learn(triedCand, { ok: true, detail: 'ok' }, { env: fx.env, now: '2026-12-29T20:04:00Z' });
    const obs = observe({ env: fx.env, now: '2026-12-29T20:05:00Z' });
    const failing = obs.checks.filter((c) => !c.ok).map((c) => c.name).sort();
    assert.deepEqual(failing, ['dist_build', 'readme_version', 'version_sync']);
    const cands = decide(obs, loadMemory(fx.env), { now: '2026-12-29T20:05:00Z' });
    assert.equal(cands.some((c) => c.kind === 'fix_readme_version' && c.blocked), true, 'the blocked action is skipped');
    assert.equal(cands[0].kind, 'build_dist', 'the tried clean action ranks first by plain score');
    const tried = cands.find((c) => c.kind === 'build_dist');
    const fresh = cands.find((c) => c.kind === 'sync_version');
    assert.equal(tried.tries, 3);
    assert.equal(tried.streak, 0, 'the tried alternative is clean');
    assert.equal(fresh.tries, 0);
    assert.ok(tried.score > fresh.score, 'the tried action has a higher plain score');
    assert.ok(fresh.ucb > tried.ucb, 'the untried action has a higher UCB score');
    const report = run_cycle({ env: fx.env, now: '2026-12-29T20:05:00Z' });
    assert.equal(report.explored, true);
    assert.equal(report.chosen.kind, 'sync_version');
    assert.equal(report.chosen.explored, true);
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    const lock = JSON.parse(readFileSync(path.join(fx.dir, 'package-lock.json'), 'utf8'));
    assert.equal(lock.version, '1.23.0');
  } finally {
    fx.cleanup();
  }
});

test('agent: real run cycle adds a missing .editorconfig and records the win', () => {
  const fx = makeFixture({ mutate(dir) { rmSync(path.join(dir, '.editorconfig')); } });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-30T18:00:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'editorconfig').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'add_editorconfig');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'added .editorconfig (root, utf-8, lf, 2 spaces)');
    assert.equal(report.report_line, 'agent: add .editorconfig · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.add_editorconfig.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'add_editorconfig');
    assert.equal(existsSync(path.join(fx.dir, EDITORCONFIG_PATH)), true);
    const second = run_cycle({ env: fx.env, now: '2026-12-30T18:01:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.23.0: round eleven ----------

test('agent: package_license check fails when missing and fix_package_license adds it', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      delete pkg.license;
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'package_license');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json has no license field');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_package_license');
    assert.ok(cand, 'package_license failure emits fix_package_license');
    assert.equal(cand.context, 'package_license');
    assert.equal(cand.title, 'add package license');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would set package.json license to MIT');
    assert.equal(JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8')).license, undefined, 'dry run keeps package.json');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'set package.json license to MIT');
    const pkg = JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8'));
    assert.equal(pkg.license, 'MIT');
    assert.equal(Object.keys(pkg).indexOf('license'), Object.keys(pkg).indexOf('description') + 1, 'license sits after description');
    const r2 = act(cand, { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.changed, false);
    assert.equal(r2.detail, 'package.json license is already MIT');
    const after = observe({ env: fx.env });
    assert.equal(after.checks.find((x) => x.name === 'package_license').ok, true);
    assert.equal(after.checks.find((x) => x.name === 'package_license').detail, 'package.json license is MIT');
  } finally {
    fx.cleanup();
  }
});

test('agent: fix_package_license replaces a wrong value and fails honestly without an MIT LICENSE', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      pkg.license = 'Apache-2.0';
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    let obs = observe({ env: fx.env });
    let c = obs.checks.find((x) => x.name === 'package_license');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json license is Apache-2.0 but the repo uses MIT');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_package_license');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'set package.json license to MIT (was Apache-2.0)');
    assert.equal(JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8')).license, 'MIT');

    writeFileSync(path.join(fx.dir, 'LICENSE'), 'Apache License\nVersion 2.0\n');
    const p = path.join(fx.dir, 'package.json');
    const pkg = JSON.parse(readFileSync(p, 'utf8'));
    pkg.license = 'BSD-3-Clause';
    writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'package_license');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json license is BSD-3-Clause but the repo uses MIT');
    const r2 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_package_license'), { env: fx.env });
    assert.equal(r2.ok, false);
    assert.equal(r2.changed, false);
    assert.equal(r2.detail, 'LICENSE is not the MIT license');
    assert.equal(JSON.parse(readFileSync(p, 'utf8')).license, 'BSD-3-Clause', 'package.json is left untouched');
  } finally {
    fx.cleanup();
  }
});

test('agent: worker_docs check fails when the README misses a route and fix_worker_docs adds it', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'README.md');
      let readme = readFileSync(p, 'utf8');
      assert.ok(readme.includes('It also answers `/api/health` for health checks and returns the deployed version from `wrangler.toml`.'), 'fixture has the worker route sentence');
      readme = readme.replace(' It also answers `/api/health` for health checks and returns the deployed version from `wrangler.toml`.', '');
      writeFileSync(p, readme);
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'worker_docs');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'README Deploy section does not mention /api/health');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_worker_docs');
    assert.ok(cand, 'worker_docs failure emits fix_worker_docs');
    assert.equal(cand.context, 'worker_docs');
    assert.equal(cand.title, 'update README worker routes');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would add worker routes to README: /api/health');
    assert.equal(readFileSync(path.join(fx.dir, 'README.md'), 'utf8').includes('It also answers `/api/health` for health checks.'), false, 'dry run keeps README');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added worker routes to README: /api/health');
    const readme = readFileSync(path.join(fx.dir, 'README.md'), 'utf8');
    assert.ok(readme.includes('It also answers `/api/health` for health checks. The worker has three Durable Objects'));
    const r2 = act(cand, { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.changed, false);
    assert.equal(r2.detail, 'README already lists all 5 worker routes');
    const after = observe({ env: fx.env });
    assert.equal(after.checks.find((x) => x.name === 'worker_docs').ok, true);
    assert.equal(after.checks.find((x) => x.name === 'worker_docs').detail, 'README lists all 5 worker routes');
    assert.deepEqual(WORKER_ROUTES, ['/api/room', '/ws', '/ws/quick', '/api/leaderboard', '/api/health']);
  } finally {
    fx.cleanup();
  }
});

test('agent: fix_worker_docs reports honest failures for a missing worker route or Deploy section', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'worker/index.js');
      writeFileSync(p, readFileSync(p, 'utf8').replace("url.pathname === '/api/health'", "url.pathname === '/api/healthz'"));
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'worker_docs');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'worker/index.js is missing /api/health');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_worker_docs');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, false);
    assert.equal(r1.changed, false);
    assert.equal(r1.detail, 'worker/index.js is missing /api/health');
  } finally {
    fx.cleanup();
  }

  const fx2 = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'README.md');
      writeFileSync(p, readFileSync(p, 'utf8').replace(/^## Deploy[\s\S]*?(?=^## How it is built)/m, ''));
    },
  });
  try {
    const obs = observe({ env: fx2.env });
    const c = obs.checks.find((x) => x.name === 'worker_docs');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'README has no Deploy section');
    const cand = decide(obs, loadMemory(fx2.env)).find((x) => x.kind === 'fix_worker_docs');
    const r = act(cand, { env: fx2.env });
    assert.equal(r.ok, false);
    assert.equal(r.changed, false);
    assert.equal(r.detail, 'README has no Deploy section');
  } finally {
    fx2.cleanup();
  }
});

test('agent: real run cycle adds a missing package license and records the win', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      delete pkg.license;
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-31T02:00:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'package_license').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'fix_package_license');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'set package.json license to MIT');
    assert.equal(report.report_line, 'agent: add package license · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.fix_package_license.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'fix_package_license');
    assert.equal(JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8')).license, 'MIT');
    const second = run_cycle({ env: fx.env, now: '2026-12-31T02:01:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});

test('agent: real run cycle adds a missing README worker route and records the win', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'README.md');
      writeFileSync(p, readFileSync(p, 'utf8').replace(' It also answers `/api/health` for health checks and returns the deployed version from `wrangler.toml`.', ''));
    },
  });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-31T02:00:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'worker_docs').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'fix_worker_docs');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'added worker routes to README: /api/health');
    assert.equal(report.report_line, 'agent: update README worker routes · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.fix_worker_docs.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'fix_worker_docs');
    assert.ok(readFileSync(path.join(fx.dir, 'README.md'), 'utf8').includes('It also answers `/api/health` for health checks.'));
    const second = run_cycle({ env: fx.env, now: '2026-12-31T02:01:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.23.0: node version and flip boost ----------

test('agent: node_version check fails when missing and fix_node_version pins Node 24', () => {
  const fx = makeFixture({
    mutate(dir) {
      rmSync(path.join(dir, '.nvmrc'), { force: true });
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      delete pkg.engines;
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    assert.equal(NODE_VERSION, '24');
    assert.equal(NODE_ENGINE, '>=24');
    assert.equal(NVMRC_PATH, '.nvmrc');
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'node_version');
    assert.equal(c.ok, false);
    assert.equal(c.detail, '.nvmrc is missing; package.json has no engines.node field');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_node_version');
    assert.ok(cand, 'node_version failure emits fix_node_version');
    assert.equal(cand.context, 'node_version');
    assert.equal(cand.title, 'pin Node version');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would pin Node 24 in .nvmrc and package.json engines.node');
    assert.equal(existsSync(path.join(fx.dir, '.nvmrc')), false, 'dry run keeps the repo without .nvmrc');
    assert.equal(JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8')).engines, undefined, 'dry run keeps package.json');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'pinned Node 24 in .nvmrc and package.json engines.node');
    assert.equal(readFileSync(path.join(fx.dir, '.nvmrc'), 'utf8'), '24\n');
    const pkg = JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8'));
    assert.deepEqual(pkg.engines, { node: '>=24' });
    assert.equal(Object.keys(pkg).indexOf('engines'), Object.keys(pkg).indexOf('license') + 1, 'engines sits after license');
    const r2 = act(cand, { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.changed, false);
    assert.equal(r2.detail, '.nvmrc and package.json engines already pin Node 24');
    const after = observe({ env: fx.env });
    assert.equal(after.checks.find((x) => x.name === 'node_version').ok, true);
    assert.equal(after.checks.find((x) => x.name === 'node_version').detail, '.nvmrc and package.json engines pin Node 24');
  } finally {
    fx.cleanup();
  }
});

test('agent: fix_node_version fixes wrong pins and reports honest failures', () => {
  const fx = makeFixture({
    mutate(dir) {
      writeFileSync(path.join(dir, '.nvmrc'), '18\n');
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      pkg.engines = { node: '>=18', npm: '>=10' };
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    const p = path.join(fx.dir, 'package.json');
    let obs = observe({ env: fx.env });
    let c = obs.checks.find((x) => x.name === 'node_version');
    assert.equal(c.ok, false);
    assert.equal(c.detail, '.nvmrc is 18 but Node 24 is expected; package.json engines.node is >=18 but >=24 is expected');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_node_version');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'pinned Node 24 in .nvmrc and package.json engines.node');
    assert.equal(readFileSync(path.join(fx.dir, '.nvmrc'), 'utf8'), '24\n');
    assert.deepEqual(JSON.parse(readFileSync(p, 'utf8')).engines, { node: '>=24', npm: '>=10' }, 'other engines fields are kept');

    writeFileSync(p, '{ not json');
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'node_version');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json is not valid JSON');
    const r2 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_node_version'), { env: fx.env });
    assert.equal(r2.ok, false);
    assert.equal(r2.changed, false);
    assert.equal(r2.detail, 'package.json is not valid JSON');
    assert.equal(readFileSync(p, 'utf8'), '{ not json', 'package.json is left untouched');

    rmSync(p);
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'node_version');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json is missing');
    const r3 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_node_version'), { env: fx.env });
    assert.equal(r3.ok, false);
    assert.equal(r3.changed, false);
    assert.equal(r3.detail, 'package.json is missing');
  } finally {
    fx.cleanup();
  }
});

test('agent: flip boost moves the recency rate faster when an outcome flips', () => {
  assert.equal(FLIP_ALPHA, 0.5);
  assert.equal(RECENCY_ALPHA, 0.35);
  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
  const first = applyLearning(emptyMemory(), cand, { ok: true, detail: 'ok' }, '2026-12-29T20:00:00Z');
  const t1 = first.trends['build_dist|dist_build'];
  assert.equal(t1.ewma, 0.675);
  assert.equal(t1.lastOk, true);
  const flipped = applyLearning(first, cand, { ok: false, detail: 'fail' }, '2026-12-29T20:01:00Z');
  const tf = flipped.trends['build_dist|dist_build'];
  const decayed = 0.5 + (0.675 - 0.5) * 0.5 ** (60000 / RECENCY_HALF_LIFE_MS);
  assert.equal(tf.ewma, Number((FLIP_ALPHA * decayed).toFixed(4)));
  assert.equal(tf.ewma, 0.3375);
  assert.equal(tf.lastOk, false);
  assert.equal(tf.streak, 1);
  const same = applyLearning(first, cand, { ok: true, detail: 'ok' }, '2026-12-29T20:01:00Z');
  const ts = same.trends['build_dist|dist_build'];
  assert.equal(ts.ewma, Number((RECENCY_ALPHA + (1 - RECENCY_ALPHA) * decayed).toFixed(4)));
  assert.equal(ts.ewma, 0.7887);
  assert.equal(ts.lastOk, true);
  assert.ok(Math.abs(tf.ewma - 0.675) > Math.abs(ts.ewma - 0.675), 'a flip moves the rate further than a repeat outcome');
  const saved = normalizeMemory(JSON.parse(JSON.stringify(flipped)));
  assert.equal(saved.trends['build_dist|dist_build'].lastOk, false, 'normalizeMemory keeps lastOk');
  const legacy = normalizeMemory({ version: 1, trends: { build_dist: { ewma: 0.7, streak: 0, last: '2026-12-01T00:00:00Z' } } });
  assert.equal('lastOk' in legacy.trends.build_dist, false, 'old trends without lastOk stay valid');
});

test('agent: real run cycle pins Node 24 in .nvmrc and package.json and records the win', () => {
  const fx = makeFixture({
    mutate(dir) {
      rmSync(path.join(dir, '.nvmrc'), { force: true });
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      delete pkg.engines;
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-31T02:30:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'node_version').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'fix_node_version');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'pinned Node 24 in .nvmrc and package.json engines.node');
    assert.equal(report.report_line, 'agent: pin Node version · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.fix_node_version.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'fix_node_version');
    assert.equal(readFileSync(path.join(fx.dir, '.nvmrc'), 'utf8'), '24\n');
    assert.deepEqual(JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8')).engines, { node: '>=24' });
    const second = run_cycle({ env: fx.env, now: '2026-12-31T02:31:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.23.0: social meta, ignore rules and discounted UCB ----------

test('agent: social_meta check fails when tags are missing and fix_social_meta adds them', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'index.html');
      let html = readFileSync(p, 'utf8');
      html = html.replace(/^[ \t]*<meta property="og:(?:url|image)"[^\r\n]*\r?\n/gm, '');
      writeFileSync(p, html);
    },
  });
  try {
    assert.equal(SITE_URL, 'https://fc-wraith.ezurinho.workers.dev/');
    assert.equal(OG_IMAGE, 'https://fc-wraith.ezurinho.workers.dev/shots/01-menu.jpg');
    assert.equal(SOCIAL_META.length, 3);
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'social_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'index.html is missing og:url, og:image');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_social_meta');
    assert.ok(cand, 'social_meta failure emits fix_social_meta');
    assert.equal(cand.context, 'social_meta');
    assert.equal(cand.title, 'add social meta tags');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would add social meta tags to index.html: og:url, og:image');
    assert.equal(readFileSync(path.join(fx.dir, 'index.html'), 'utf8').includes('og:url'), false, 'dry run keeps index.html');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added social meta tags to index.html: og:url, og:image');
    const html = readFileSync(path.join(fx.dir, 'index.html'), 'utf8');
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}" />`));
    assert.ok(html.includes(`<meta property="og:image" content="${OG_IMAGE}" />`));
    assert.ok(html.indexOf('og:url') < html.indexOf('</head>'), 'tags sit in the page head');
    assert.ok(html.indexOf('og:type') < html.indexOf('og:url'), 'tags sit after the other social meta tags');
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(act(cand, { env: fx.env }).detail, 'index.html already has social meta tags');
    const after = observe({ env: fx.env });
    assert.equal(after.checks.find((x) => x.name === 'social_meta').ok, true);
    assert.equal(after.checks.find((x) => x.name === 'social_meta').detail, 'index.html has social meta tags (og:url, og:image, twitter:card)');
  } finally {
    fx.cleanup();
  }
});

test('agent: fix_social_meta fixes wrong values and reports honest failures', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'index.html');
      let html = readFileSync(p, 'utf8');
      html = html.replace(/(<meta property="og:url" content=")[^"]*(")/, '$1https://example.com/$2');
      html = html.replace(/(<meta property="og:image" content=")[^"]*(")/, '$1https://example.com/x.jpg$2');
      html = html.replace(/(<meta name="twitter:card" content=")[^"]*(")/, '$1summary$2');
      writeFileSync(p, html);
    },
  });
  try {
    const p = path.join(fx.dir, 'index.html');
    let obs = observe({ env: fx.env });
    let c = obs.checks.find((x) => x.name === 'social_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'og:url is https://example.com/ but https://fc-wraith.ezurinho.workers.dev/ is expected; og:image is https://example.com/x.jpg but https://fc-wraith.ezurinho.workers.dev/shots/01-menu.jpg is expected; twitter:card is summary but summary_large_image is expected');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_social_meta');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'fixed social meta tags in index.html: og:url, og:image, twitter:card');
    const html = readFileSync(p, 'utf8');
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}" />`));
    assert.ok(html.includes(`<meta property="og:image" content="${OG_IMAGE}" />`));
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image" />'));

    writeFileSync(p, readFileSync(p, 'utf8').replace('</head>', ''));
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'social_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'index.html has no </head> tag');
    const r2 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_social_meta'), { env: fx.env });
    assert.equal(r2.ok, false);
    assert.equal(r2.changed, false);
    assert.equal(r2.detail, 'index.html has no </head> tag');

    rmSync(p);
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'social_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'index.html is missing');
    const r3 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_social_meta'), { env: fx.env });
    assert.equal(r3.ok, false);
    assert.equal(r3.changed, false);
    assert.equal(r3.detail, 'index.html is missing');
  } finally {
    fx.cleanup();
  }
});

test('agent: gitignore rules cover editor and OS files and fix_gitignore adds them', () => {
  for (const rule of ['.vscode/', '.idea/', 'Thumbs.db']) assert.ok(GITIGNORE_RULES.includes(rule), `rule ${rule} required`);
  assert.equal(GITIGNORE_RULES.length, 12);
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, '.gitignore');
      const lines = readFileSync(p, 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.trim() && l.trim() !== '.vscode/' && l.trim() !== '.idea/' && l.trim() !== 'Thumbs.db');
      writeFileSync(p, lines.join('\n') + '\n');
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'gitignore');
    assert.equal(c.ok, false);
    assert.equal(c.detail, '.gitignore is missing rules: .vscode/, .idea/, Thumbs.db');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_gitignore');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added .gitignore rules: .vscode/, .idea/, Thumbs.db');
    const text = readFileSync(path.join(fx.dir, '.gitignore'), 'utf8');
    for (const rule of ['.vscode/', '.idea/', 'Thumbs.db']) assert.match(text, new RegExp(`^${rule.replace('.', '\\.')}$`, 'm'));
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(observe({ env: fx.env }).checks.find((x) => x.name === 'gitignore').ok, true);
  } finally {
    fx.cleanup();
  }
});

test('agent: effective tries fade with the recency half-life for UCB', () => {
  assert.equal(effectiveTries(0, '', '2026-12-29T20:00:00Z'), 0);
  assert.equal(effectiveTries(8, '', '2026-12-29T20:00:00Z'), 8, 'without a timestamp tries stay whole');
  assert.equal(effectiveTries(8, '2026-12-29T20:00:00Z', '2026-12-29T20:00:00Z'), 8, 'no time passes, no fade');
  assert.equal(Number(effectiveTries(8, '2026-12-22T20:00:00Z', '2026-12-29T20:00:00Z').toFixed(4)), 4, 'one half-life halves the tries');
  assert.equal(Number(effectiveTries(8, '2026-12-15T20:00:00Z', '2026-12-29T20:00:00Z').toFixed(4)), 2, 'two half-lives quarter the tries');
  assert.equal(effectiveTries(8, '2026-12-29T20:00:00Z', '2026-12-29T19:00:00Z'), 8, 'a clock before the last try does not grow tries');
  const obs = { checks: [check('dist_build', false, 'stale'), ...allPassingChecks().filter((c) => c.name !== 'dist_build')] };
  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
  let m = emptyMemory();
  for (let i = 0; i < 8; i++) m = applyLearning(m, cand, { ok: true, detail: 'ok' }, `2026-12-22T20:0${i}:00Z`);
  const freshNow = decide(obs, m, { now: '2026-12-22T20:08:00Z' }).find((c) => c.kind === 'build_dist');
  const later = decide(obs, m, { now: '2026-12-29T20:08:00Z' }).find((c) => c.kind === 'build_dist');
  const effNow = effectiveTries(8, '2026-12-22T20:07:00Z', '2026-12-22T20:08:00Z');
  const effLater = effectiveTries(8, '2026-12-22T20:07:00Z', '2026-12-29T20:08:00Z');
  assert.equal(freshNow.ucb, Number((freshNow.score + EXPLORE_C * freshNow.base * Math.sqrt(Math.log(10) / (effNow + 1))).toFixed(4)));
  assert.equal(later.ucb, Number((later.score + EXPLORE_C * later.base * Math.sqrt(Math.log(10) / (effLater + 1))).toFixed(4)));
  assert.ok(later.ucb - later.score > freshNow.ucb - freshNow.score, 'a quiet gap gives the action its optimism back');
  assert.ok(later.score < freshNow.score, 'the plain score still fades toward the middle');
  const lifetimeBonus = Number((later.score + EXPLORE_C * later.base * Math.sqrt(Math.log(10) / (8 + 1))).toFixed(4));
  assert.ok(later.ucb > lifetimeBonus, 'discounted tries give a bigger bonus than lifetime tries');
});

test('agent: real run cycle adds social meta tags and records the win', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'index.html');
      const html = readFileSync(p, 'utf8').replace(/^[ \t]*<meta property="og:(?:url|image)"[^\r\n]*\r?\n/gm, '');
      writeFileSync(p, html);
      writeFileSync(path.join(dir, 'dist/index.html'), html);
      const vp = path.join(dir, 'dist/version.json');
      const v = JSON.parse(readFileSync(vp, 'utf8'));
      v.fingerprint = computeFingerprint(createNodeEnv(dir));
      writeFileSync(vp, JSON.stringify(v));
      writeChecksums(path.join(dir, 'dist'));
    },
  });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-31T06:00:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'social_meta').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'fix_social_meta');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'added social meta tags to index.html: og:url, og:image');
    assert.equal(report.report_line, 'agent: add social meta tags · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.fix_social_meta.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'fix_social_meta');
    const html = readFileSync(path.join(fx.dir, 'index.html'), 'utf8');
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}" />`));
    assert.ok(html.includes(`<meta property="og:image" content="${OG_IMAGE}" />`));
    writeFileSync(path.join(fx.dir, 'dist/index.html'), html);
    const vp = path.join(fx.dir, 'dist/version.json');
    const v = JSON.parse(readFileSync(vp, 'utf8'));
    v.fingerprint = computeFingerprint(createNodeEnv(fx.dir));
    writeFileSync(vp, JSON.stringify(v));
    writeChecksums(path.join(fx.dir, 'dist'));
    const second = run_cycle({ env: fx.env, now: '2026-12-31T06:01:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.23.0: package metadata, streak penalty and worker headers ----------

test('agent: package_meta check fails when links are missing and fix_package_meta adds them', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      delete pkg.homepage;
      delete pkg.repository;
      delete pkg.bugs;
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    assert.equal(REPO_URL, 'https://github.com/ezurinho/fc-wraith');
    assert.equal(REPO_GIT, 'git+https://github.com/ezurinho/fc-wraith.git');
    assert.equal(BUGS_URL, 'https://github.com/ezurinho/fc-wraith/issues');
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'package_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json is missing metadata: homepage, repository, bugs');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_package_meta');
    assert.ok(cand, 'package_meta failure emits fix_package_meta');
    assert.equal(cand.context, 'package_meta');
    assert.equal(cand.title, 'add package metadata');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would set package.json metadata: homepage, repository, bugs');
    assert.equal(JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8')).homepage, undefined, 'dry run keeps package.json');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'set package.json metadata: homepage, repository, bugs');
    const pkg = JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8'));
    assert.equal(pkg.homepage, SITE_URL);
    assert.deepEqual(pkg.repository, { type: 'git', url: REPO_GIT });
    assert.deepEqual(pkg.bugs, { url: BUGS_URL });
    const keys = Object.keys(pkg);
    assert.equal(keys.indexOf('homepage'), keys.indexOf('engines') + 1, 'homepage sits after engines');
    assert.equal(keys.indexOf('repository'), keys.indexOf('homepage') + 1);
    assert.equal(keys.indexOf('bugs'), keys.indexOf('repository') + 1);
    assert.ok(keys.indexOf('bugs') < keys.indexOf('scripts'), 'metadata sits before scripts');
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(act(cand, { env: fx.env }).detail, 'package.json metadata is already complete');
    const after = observe({ env: fx.env });
    assert.equal(after.checks.find((x) => x.name === 'package_meta').ok, true);
    assert.equal(after.checks.find((x) => x.name === 'package_meta').detail, 'package.json has homepage, repository and bugs links');
  } finally {
    fx.cleanup();
  }
});

test('agent: fix_package_meta fixes wrong values and reports honest failures', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      pkg.homepage = 'https://example.com/';
      pkg.repository = { type: 'hg', url: 'https://example.com/repo' };
      pkg.bugs = 'https://example.com/issues';
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    const p = path.join(fx.dir, 'package.json');
    let obs = observe({ env: fx.env });
    let c = obs.checks.find((x) => x.name === 'package_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json homepage is https://example.com/ but https://fc-wraith.ezurinho.workers.dev/ is expected; package.json repository.url is https://example.com/repo but git+https://github.com/ezurinho/fc-wraith.git is expected; package.json bugs.url is https://example.com/issues but https://github.com/ezurinho/fc-wraith/issues is expected');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_package_meta');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'set package.json metadata: homepage, repository, bugs');
    const pkg = JSON.parse(readFileSync(p, 'utf8'));
    assert.equal(pkg.homepage, SITE_URL);
    assert.deepEqual(pkg.repository, { type: 'git', url: REPO_GIT });
    assert.deepEqual(pkg.bugs, { url: BUGS_URL });

    pkg.repository = { type: 'hg', url: REPO_GIT };
    writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'package_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json repository.type is hg but git is expected');
    const r2 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_package_meta'), { env: fx.env });
    assert.equal(r2.ok, true);
    assert.equal(r2.changed, true);
    assert.equal(r2.detail, 'set package.json metadata: repository');
    assert.deepEqual(JSON.parse(readFileSync(p, 'utf8')).repository, { type: 'git', url: REPO_GIT });

    writeFileSync(p, '{ not json');
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'package_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json is not valid JSON');
    const r3 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_package_meta'), { env: fx.env });
    assert.equal(r3.ok, false);
    assert.equal(r3.changed, false);
    assert.equal(r3.detail, 'package.json is not valid JSON');

    rmSync(p);
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'package_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'package.json is missing');
    const r4 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_package_meta'), { env: fx.env });
    assert.equal(r4.ok, false);
    assert.equal(r4.changed, false);
    assert.equal(r4.detail, 'package.json is missing');
  } finally {
    fx.cleanup();
  }
});

test('agent: a failure streak lowers the score until the action is blocked', () => {
  assert.equal(STREAK_PENALTY, 0.1);
  const obs = { checks: [check('dist_build', false, 'stale'), ...allPassingChecks().filter((c) => c.name !== 'dist_build')] };
  const cand = { kind: 'build_dist', context: 'dist_build', score: 0.6 };
  const raw = (c) => c.base * (0.25 + 0.75 * c.learned_rate);
  let m = applyLearning(emptyMemory(), cand, { ok: false, detail: 'f1' }, '2026-12-29T20:00:00Z');
  const one = decide(obs, m, { now: '2026-12-29T20:00:00Z' }).find((c) => c.kind === 'build_dist');
  assert.equal(one.streak, 1);
  assert.equal(one.score, Number((raw(one) * (1 - STREAK_PENALTY)).toFixed(4)));
  const two = applyLearning(m, cand, { ok: false, detail: 'f2' }, '2026-12-29T20:01:00Z');
  const second = decide(obs, two, { now: '2026-12-29T20:01:00Z' }).find((c) => c.kind === 'build_dist');
  assert.equal(second.streak, 2);
  assert.equal(second.score, Number((raw(second) * (1 - 2 * STREAK_PENALTY)).toFixed(4)));
  assert.equal(second.blocked, true);
  const three = applyLearning(two, cand, { ok: false, detail: 'f3' }, '2026-12-30T03:00:00Z');
  const third = decide(obs, three, { now: '2026-12-30T03:00:00Z' }).find((c) => c.kind === 'build_dist');
  assert.equal(third.streak, 3);
  assert.equal(third.score, Number((raw(third) * (1 - 3 * STREAK_PENALTY)).toFixed(4)));
  const four = applyLearning(three, cand, { ok: false, detail: 'f4' }, '2026-12-30T04:00:00Z');
  const fourth = decide(obs, four, { now: '2026-12-30T04:00:00Z' }).find((c) => c.kind === 'build_dist');
  assert.equal(fourth.streak, 4);
  assert.equal(fourth.score, Number((raw(fourth) * (1 - 3 * STREAK_PENALTY)).toFixed(4)), 'the penalty stops at three failures');
  const win = applyLearning(four, cand, { ok: true, detail: 'ok' }, '2026-12-30T05:00:00Z');
  const clean = decide(obs, win, { now: '2026-12-30T05:00:00Z' }).find((c) => c.kind === 'build_dist');
  assert.equal(clean.streak, 0);
  assert.equal(clean.score, Number(raw(clean).toFixed(4)), 'a success clears the penalty');
});

test('agent: real run cycle adds package metadata and records the win', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'package.json');
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      delete pkg.homepage;
      delete pkg.repository;
      delete pkg.bugs;
      writeFileSync(p, JSON.stringify(pkg, null, 2) + '\n');
    },
  });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-31T06:30:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'package_meta').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'fix_package_meta');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'set package.json metadata: homepage, repository, bugs');
    assert.equal(report.report_line, 'agent: add package metadata · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.fix_package_meta.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'fix_package_meta');
    const pkg = JSON.parse(readFileSync(path.join(fx.dir, 'package.json'), 'utf8'));
    assert.equal(pkg.homepage, SITE_URL);
    assert.deepEqual(pkg.repository, { type: 'git', url: REPO_GIT });
    assert.deepEqual(pkg.bugs, { url: BUGS_URL });
    const second = run_cycle({ env: fx.env, now: '2026-12-31T06:31:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});

// ---------- 1.23.0: evolution meta, wrangler version, recent form and confidence ----------

test('agent: evolution_meta check fails when tags are missing and fix_evolution_meta adds them', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'public/evolution.html');
      let html = readFileSync(p, 'utf8');
      html = html.replace(/^[ \t]*<meta (?:property|name)="(?:og:|twitter:)[^\r\n]*\r?\n/gm, '');
      writeFileSync(p, html);
    },
  });
  try {
    assert.equal(EVOLUTION_PAGE, 'public/evolution.html');
    assert.equal(EVOLUTION_TITLE, 'WRAITH FC — How it grew');
    assert.equal(EVOLUTION_DESCRIPTION, 'How WRAITH FC grew from a match engine to a full 3D browser football game.');
    assert.deepEqual(EVOLUTION_META.map((t) => t.key), ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card']);
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'evolution_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'public/evolution.html is missing og:title, og:description, og:url, og:image, twitter:card');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_evolution_meta');
    assert.ok(cand, 'evolution_meta failure emits fix_evolution_meta');
    assert.equal(cand.context, 'evolution_meta');
    assert.equal(cand.title, 'add evolution page meta tags');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would add social meta tags to public/evolution.html: og:title, og:description, og:url, og:image, twitter:card');
    assert.equal(readFileSync(path.join(fx.dir, 'public/evolution.html'), 'utf8').includes('og:title'), false, 'dry run keeps the evolution page');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'added social meta tags to public/evolution.html: og:title, og:description, og:url, og:image, twitter:card');
    const html = readFileSync(path.join(fx.dir, 'public/evolution.html'), 'utf8');
    assert.ok(html.includes(`<meta property="og:title" content="${EVOLUTION_TITLE}" />`));
    assert.ok(html.includes(`<meta property="og:description" content="${EVOLUTION_DESCRIPTION}" />`));
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}evolution.html" />`));
    assert.ok(html.includes(`<meta property="og:image" content="${OG_IMAGE}" />`));
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image" />'));
    assert.ok(html.indexOf('name="description"') < html.indexOf('og:title'), 'tags sit after the page description');
    assert.ok(html.indexOf('og:image') < html.indexOf('</head>'), 'tags sit in the page head');
    assert.equal(act(cand, { env: fx.env }).changed, false);
    assert.equal(act(cand, { env: fx.env }).detail, 'public/evolution.html already has social meta tags');
    const after = observe({ env: fx.env });
    assert.equal(after.checks.find((x) => x.name === 'evolution_meta').ok, true);
    assert.equal(after.checks.find((x) => x.name === 'evolution_meta').detail, 'public/evolution.html has social meta tags (og:title, og:description, og:url, og:image, twitter:card)');
  } finally {
    fx.cleanup();
  }
});

test('agent: fix_evolution_meta fixes wrong values and reports honest failures', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'public/evolution.html');
      let html = readFileSync(p, 'utf8');
      html = html.replace(/(<meta property="og:url" content=")[^"]*(")/, '$1https://example.com/$2');
      html = html.replace(/(<meta property="og:image" content=")[^"]*(")/, '$1https://example.com/x.jpg$2');
      writeFileSync(p, html);
    },
  });
  try {
    const p = path.join(fx.dir, 'public/evolution.html');
    let obs = observe({ env: fx.env });
    let c = obs.checks.find((x) => x.name === 'evolution_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'og:url is https://example.com/ but https://fc-wraith.ezurinho.workers.dev/evolution.html is expected; og:image is https://example.com/x.jpg but https://fc-wraith.ezurinho.workers.dev/shots/01-menu.jpg is expected');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_evolution_meta');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'fixed social meta tags in public/evolution.html: og:url, og:image');
    const html = readFileSync(p, 'utf8');
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}evolution.html" />`));
    assert.ok(html.includes(`<meta property="og:image" content="${OG_IMAGE}" />`));

    writeFileSync(p, html.replace('</head>', ''));
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'evolution_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'public/evolution.html has no </head> tag');
    const r2 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_evolution_meta'), { env: fx.env });
    assert.equal(r2.ok, false);
    assert.equal(r2.changed, false);
    assert.equal(r2.detail, 'public/evolution.html has no </head> tag');

    rmSync(p);
    obs = observe({ env: fx.env });
    c = obs.checks.find((x) => x.name === 'evolution_meta');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'public/evolution.html is missing');
    const r3 = act(decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'fix_evolution_meta'), { env: fx.env });
    assert.equal(r3.ok, false);
    assert.equal(r3.changed, false);
    assert.equal(r3.detail, 'public/evolution.html is missing');
  } finally {
    fx.cleanup();
  }
});

test('agent: version_sync catches wrangler.toml APP_VERSION drift and sync_version fixes it', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'wrangler.toml');
      writeFileSync(p, readFileSync(p, 'utf8').replace('APP_VERSION = "1.23.0"', 'APP_VERSION = "1.12.0"'));
    },
  });
  try {
    const obs = observe({ env: fx.env });
    const c = obs.checks.find((x) => x.name === 'version_sync');
    assert.equal(c.ok, false);
    assert.equal(c.detail, 'wrangler.toml 1.12.0 != 1.23.0');
    const cand = decide(obs, loadMemory(fx.env)).find((x) => x.kind === 'sync_version');
    const dry = act(cand, { env: fx.env, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.changed, true);
    assert.equal(dry.detail, 'would update wrangler.toml to 1.23.0');
    const r1 = act(cand, { env: fx.env });
    assert.equal(r1.ok, true);
    assert.equal(r1.changed, true);
    assert.equal(r1.detail, 'updated wrangler.toml to 1.23.0');
    assert.ok(readFileSync(path.join(fx.dir, 'wrangler.toml'), 'utf8').includes('APP_VERSION = "1.23.0"'));
    assert.equal(act(cand, { env: fx.env }).changed, false);
    const after = observe({ env: fx.env });
    assert.equal(after.checks.find((x) => x.name === 'version_sync').ok, true);
    assert.equal(after.checks.find((x) => x.name === 'version_sync').detail, '7 version spots match 1.23.0');
  } finally {
    fx.cleanup();
  }
});

test('agent: confidence drops with a failure streak and status shows recent form', () => {
  const mem = normalizeMemory({
    version: 1,
    stats: { run_tests: { wins: 0, losses: 2, tries: 2, last: '2026-12-29T20:00:00Z' } },
    trends: { run_tests: { ewma: 0.2, streak: 2, last: '2026-12-29T20:00:00Z' } },
  });
  const conf = confidence('run_tests', mem, '2026-12-29T20:00:00Z');
  assert.equal(conf.streak, 2);
  const laplace = rate('run_tests', mem);
  const recent = recentRate('run_tests', mem, null, '2026-12-29T20:00:00Z');
  const agree = 1 - Math.min(1, Math.abs(laplace - recent));
  const expected = Number(((2 / (2 + 4)) * (0.5 + 0.5 * agree) * (1 - 2 * STREAK_PENALTY)).toFixed(4));
  assert.equal(conf.score, expected);
  assert.ok(conf.score < Number(((2 / (2 + 4)) * (0.5 + 0.5 * agree)).toFixed(4)), 'the streak lowers confidence');

  const history = [];
  for (let i = 0; i < 12; i++) history.push({ ts: '2026-12-29T20:00:00Z', kind: 'build_dist', context: 'dist_build', score: 0.5, ok: i < 5 || i >= 8, detail: 'x' });
  const form = recentForm({ history });
  assert.deepEqual(form, { wins: 7, tries: 10, rate: 0.7, percent: 70 });
  assert.deepEqual(recentForm({ history: [] }), { wins: 0, tries: 0, rate: 0, percent: 0 });
  const env = memEnv({ [MEMORY_PATH]: JSON.stringify({ version: 1, cycles: 12, stats: {}, contexts: {}, trends: {}, blocked: [], history }) });
  const s = status({ env });
  assert.deepEqual(s.recent_form, { wins: 7, tries: 10, rate: 0.7, percent: 70 });
});

test('agent: real run cycle adds evolution page meta tags and records the win', () => {
  const fx = makeFixture({
    mutate(dir) {
      const p = path.join(dir, 'public/evolution.html');
      const html = readFileSync(p, 'utf8').replace(/^[ \t]*<meta (?:property|name)="(?:og:|twitter:)[^\r\n]*\r?\n/gm, '');
      writeFileSync(p, html);
      writeFileSync(path.join(dir, 'dist/evolution.html'), html);
      const vp = path.join(dir, 'dist/version.json');
      const v = JSON.parse(readFileSync(vp, 'utf8'));
      v.fingerprint = computeFingerprint(createNodeEnv(dir));
      writeFileSync(vp, JSON.stringify(v));
      writeChecksums(path.join(dir, 'dist'));
    },
  });
  try {
    const report = run_cycle({ env: fx.env, now: '2026-12-31T20:30:00Z' });
    assert.equal(report.observation.checks.find((c) => c.name === 'evolution_meta').ok, false);
    assert.equal(report.observation.check_summary.failed, 1);
    assert.equal(report.chosen.kind, 'fix_evolution_meta');
    assert.equal(report.result.ok, true);
    assert.equal(report.result.changed, true);
    assert.equal(report.result.detail, 'added social meta tags to public/evolution.html: og:title, og:description, og:url, og:image, twitter:card');
    assert.equal(report.report_line, 'agent: add evolution page meta tags · hit rate 100% (1/1) · 0 blocked');
    const saved = JSON.parse(readFileSync(path.join(fx.dir, MEMORY_PATH), 'utf8'));
    assert.equal(saved.stats.fix_evolution_meta.wins, 1);
    assert.equal(saved.history[saved.history.length - 1].kind, 'fix_evolution_meta');
    const html = readFileSync(path.join(fx.dir, 'public/evolution.html'), 'utf8');
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}evolution.html" />`));
    writeFileSync(path.join(fx.dir, 'dist/evolution.html'), html);
    const vp = path.join(fx.dir, 'dist/version.json');
    const v = JSON.parse(readFileSync(vp, 'utf8'));
    v.fingerprint = computeFingerprint(createNodeEnv(fx.dir));
    writeFileSync(vp, JSON.stringify(v));
    writeChecksums(path.join(fx.dir, 'dist'));
    const second = run_cycle({ env: fx.env, now: '2026-12-31T20:31:00Z' });
    assert.equal(second.chosen, null);
    assert.equal(second.observation.check_summary.failed, 0);
    assert.equal(second.report_line, 'agent: nothing to do · hit rate 100% (1/1) · 0 blocked');
  } finally {
    fx.cleanup();
  }
});
