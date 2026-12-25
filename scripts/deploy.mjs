// Build and deploy to Cloudflare Workers (static assets + rooms Durable Object).
// Needs CLOUDFLARE_API_TOKEN in the environment.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function run(args, opts = {}) {
  console.log('>', args.join(' '));
  return execFileSync(npx, args, { cwd: root, stdio: 'inherit', windowsHide: true, ...opts });
}

run(['esbuild', '--version'], { stdio: 'ignore' });
execFileSync(process.execPath, [path.join(root, 'scripts/build.mjs')], { cwd: root, stdio: 'inherit', windowsHide: true });

if (!process.env.CLOUDFLARE_API_TOKEN) {
  console.error('CLOUDFLARE_API_TOKEN is not set. Add it to the environment, then run: npm run deploy');
  process.exit(1);
}

run(['wrangler', 'deploy', '--minify']);
console.log('Deployed. Open the workers.dev link printed above.');
