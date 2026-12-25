// Build the game into dist/. Simple and fast.
import { build } from 'esbuild';
import { cp, mkdir, rm, writeFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION, GAME_NAME } from '../src/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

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
});

await cp(path.join(root, 'index.html'), path.join(dist, 'index.html'));
await cp(path.join(root, 'src/styles.css'), path.join(dist, 'styles.css'));
await cp(path.join(root, 'public/fonts'), path.join(dist, 'fonts'), { recursive: true });
await writeFile(path.join(dist, 'version.json'), JSON.stringify({ name: GAME_NAME, version: VERSION, built: new Date().toISOString() }));

// extra static pages (evolution page, screenshots) if they exist
for (const extra of ['evolution.html', 'shots']) {
  const src = path.join(root, 'public', extra);
  if (existsSync(src)) await cp(src, path.join(dist, extra), { recursive: true });
}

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
