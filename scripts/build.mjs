// Build the game into dist/. Simple and fast.
import { build } from 'esbuild';
import { cp, mkdir, rm, writeFile, readdir, stat, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION, GAME_NAME } from '../src/config.js';
import { computeFingerprint } from '../src/agent.js';
import { createNodeEnv } from '../tools/agent-env.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

// Repo agent memory is embedded in the bundle so the menu can show the agent line.
let agentMemory = null;
try {
  agentMemory = JSON.parse(await readFile(path.join(root, '.agent/memory.json'), 'utf8'));
} catch {
  agentMemory = null;
}

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'fonts'), { recursive: true });

const result = await build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  minify: true,
  format: 'esm',
  target: ['es2020'],
  outfile: path.join(dist, 'app.js'),
  legalComments: 'none',
  logLevel: 'warning',
  metafile: true,
  define: { __AGENT_MEMORY__: JSON.stringify(agentMemory) },
});

await cp(path.join(root, 'index.html'), path.join(dist, 'index.html'));
await cp(path.join(root, 'src/styles.css'), path.join(dist, 'styles.css'));
await cp(path.join(root, 'public/fonts'), path.join(dist, 'fonts'), { recursive: true });
const fingerprint = computeFingerprint(createNodeEnv(root));
await writeFile(
  path.join(dist, 'version.json'),
  JSON.stringify({ name: GAME_NAME, version: VERSION, built: new Date().toISOString(), fingerprint })
);

// extra static pages (evolution page, screenshots) if they exist
for (const extra of ['evolution.html', 'shots']) {
  const src = path.join(root, 'public', extra);
  if (existsSync(src)) await cp(src, path.join(dist, extra), { recursive: true });
}

async function listFiles(dir, prefix = '') {
  const out = [];
  for (const name of await readdir(dir)) {
    const p = path.join(dir, name);
    const s = await stat(p);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (s.isDirectory()) out.push(...(await listFiles(p, rel)));
    else out.push(rel);
  }
  return out.sort();
}

// SHA256SUMS for every file in dist/ so the agent and users can check the build.
const distFiles = (await listFiles(dist)).filter((f) => f !== 'SHA256SUMS');
const sums = [];
for (const rel of distFiles) {
  const data = await readFile(path.join(dist, rel));
  sums.push(`${createHash('sha256').update(data).digest('hex')}  ${rel}`);
}
await writeFile(path.join(dist, 'SHA256SUMS'), sums.join('\n') + '\n');

async function dirSize(p) {
  let total = 0;
  for (const name of await readdir(p)) {
    const s = await stat(path.join(p, name));
    total += s.isDirectory() ? await dirSize(path.join(p, name)) : s.size;
  }
  return total;
}
const total = await dirSize(dist);
console.log(`built v${VERSION} -> dist/ (${(total / 1024).toFixed(0)} KB)`);
