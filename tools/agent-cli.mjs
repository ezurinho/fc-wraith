#!/usr/bin/env node
// Repo agent command line for WRAITH FC. Same core as the game bundle (src/agent.js).
import path from 'node:path';
import { createNodeEnv, REPO_ROOT } from './agent-env.mjs';
import { createAgent, emptyMemory, lineFromSummary, MEMORY_PATH } from '../src/agent.js';

const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'run';
const rest = cmd === argv[0] ? argv.slice(1) : argv;
const flags = new Set(rest.filter((a) => a.startsWith('--')));
const json = flags.has('--json');
const dryRun = flags.has('--dry-run') || flags.has('--dryrun');
const rootIdx = rest.indexOf('--root');
const root = rootIdx >= 0 && rest[rootIdx + 1] ? path.resolve(rest[rootIdx + 1]) : REPO_ROOT;

const env = createNodeEnv(root);
const agent = createAgent(env);

function usage() {
  console.log(`Repo agent for WRAITH FC

Usage:
  node tools/agent-cli.mjs run [--dry-run] [--json]   one cycle: observe, decide, act, learn
  node tools/agent-cli.mjs status [--json]            memory summary: hit rate, kinds, blocked
  node tools/agent-cli.mjs observe [--json]           print the current observation
  node tools/agent-cli.mjs decide [--json]            print ranked candidates
  node tools/agent-cli.mjs reset-memory               archive memory and start fresh
`);
}

function printStatus(s) {
  if (json) {
    console.log(JSON.stringify(s, null, 2));
    return;
  }
  console.log(lineFromSummary(s));
  console.log(`wins: ${s.wins}  losses: ${s.losses}  tries: ${s.tries}  cycles: ${s.cycles || 0}`);
  const form = s.recent_form;
  if (form && form.tries) console.log(`recent form: ${form.percent}% (${form.wins}/${form.tries} last ${form.tries})`);
  else console.log('recent form: none yet');
  const kinds = Object.keys(s.per_kind || {});
  if (!kinds.length) console.log('per kind: none yet');
  else {
    console.log('per kind:');
    for (const k of kinds) {
      const v = s.per_kind[k];
      const conf = s.confidence && s.confidence[k];
      const recent = s.recent && Number.isFinite(s.recent[k]) ? ` recent ${Math.round(s.recent[k] * 100)}%` : '';
      const confText = conf ? ` confidence ${conf.level} (${conf.score})` : '';
      const streak = s.streaks && s.streaks[k] > 0 ? ` streak ${s.streaks[k]}` : '';
      console.log(`  ${k}: ${v.wins}/${v.tries}${recent}${confText}${streak}`);
    }
  }
  const contextKeys = Object.keys(s.context_confidence || {});
  if (contextKeys.length) {
    console.log('contexts:');
    for (const key of contextKeys) {
      const cc = s.context_confidence[key];
      const recent = ` recent ${Math.round(cc.recent * 100)}%`;
      const conf = ` confidence ${cc.level} (${cc.score})`;
      const streak = cc.streak > 0 ? ` streak ${cc.streak}` : '';
      console.log(`  ${key}: ${cc.tries} tries${recent}${conf}${streak}`);
    }
  }
  if (!s.blocked_count) console.log('blocked: none');
  else {
    console.log('blocked:');
    for (const b of s.blocked) {
      if ((Number(b.failures) || 0) >= 2) {
        const until = b.until ? ` until ${b.until}` : '';
        console.log(`  ${b.kind} (${b.context}) failed ${b.failures} times since ${b.since}${until}`);
      }
    }
    if (s.next_retry) console.log(`next retry: ${s.next_retry}`);
  }
  if (s.last_history) {
    const h = s.last_history;
    console.log(`last: ${h.ts} ${h.kind} (${h.context}) ${h.ok ? 'ok' : 'failed'}${h.explored ? ' (explored)' : ''} - ${h.detail}`);
  } else {
    console.log('last: none');
  }
}

if (cmd === 'run') {
  const report = agent.run_cycle({ dryRun });
  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(report.report_line);
    if (report.chosen) {
      console.log(`chosen: ${report.chosen.title} (${report.chosen.kind}, score ${report.chosen.score})`);
      console.log(`reason: ${report.chosen.reason}`);
      if (report.explored) console.log('explored: lower-ranked action while the top one was blocked or shaky');
      if (report.retry) console.log('retry: probing an action again after its cooldown');
      if (report.skipped.length) console.log(`skipped blocked: ${report.skipped.map((s) => s.title).join(', ')}`);
      const r = report.result || {};
      console.log(`result: ${r.ok ? 'ok' : 'failed'}${r.changed ? ' (changed files)' : ''} - ${r.detail}`);
      if (report.dry_run) console.log('dry run: no files or memory changed');
    } else {
      const failing = report.observation.checks.filter((c) => !c.ok);
      if (report.skipped.length) console.log(`nothing to do: every failing check is blocked (${report.skipped.length})`);
      else if (!failing.length) console.log(`nothing to do: all ${report.observation.checks.length} checks pass`);
      else console.log(`nothing to do: no action for ${failing.map((c) => c.name).join(', ')}`);
    }
  }
} else if (cmd === 'status') {
  printStatus(agent.status());
} else if (cmd === 'observe') {
  const obs = agent.observe();
  if (json) console.log(JSON.stringify(obs, null, 2));
  else {
    console.log(`version: ${obs.version}`);
    console.log(`tests: ${obs.tests.passed}/${obs.tests.total} pass, ${obs.tests.failed} failed (${obs.tests.command}${obs.tests.cached ? ', cached' : `, ${obs.tests.ms} ms`})`);
    for (const c of obs.checks) console.log(`${c.ok ? 'ok  ' : 'FAIL'} ${c.name}: ${c.detail}`);
    console.log(`deps: ${obs.deps.pinned}/${obs.deps.total} pinned, ${obs.deps.missing} missing, ${obs.deps.outdated} outdated`);
    console.log(`ci: ${obs.ci.state} (${obs.ci.detail})`);
    if (obs.errors.length) {
      console.log('errors:');
      for (const e of obs.errors) console.log(`  ${e}`);
    }
  }
} else if (cmd === 'decide') {
  const obs = agent.observe();
  const cands = agent.decide(obs, { now: new Date().toISOString() });
  if (json) console.log(JSON.stringify(cands, null, 2));
  else if (!cands.length) console.log('no candidates');
  else for (const c of cands) {
    const flags = `${c.blocked ? ' [blocked]' : ''}${c.retry ? ' [retry]' : ''}${c.explored ? ' [explored]' : ''}`;
    console.log(`${c.score.toFixed(3)}  ${c.kind} [${c.context}]${flags} confidence ${c.confidence} ucb ${c.ucb} - ${c.reason}`);
  }
} else if (cmd === 'reset-memory') {
  const raw = env.read(MEMORY_PATH);
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const archive = `.agent/memory.archive-${ts}.json`;
  if (raw !== null) env.write(archive, raw);
  env.write(MEMORY_PATH, JSON.stringify(emptyMemory(), null, 2) + '\n');
  if (json) console.log(JSON.stringify({ archived: raw !== null ? archive : null, memory: MEMORY_PATH }, null, 2));
  else console.log(raw !== null ? `archived memory to ${archive}; starting fresh` : `memory was empty; wrote ${MEMORY_PATH}`);
} else if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
  usage();
} else {
  console.error(`unknown command: ${cmd}`);
  usage();
  process.exit(1);
}
