// Build and deploy to Cloudflare Workers (static assets + rooms Durable Object).
// Needs CLOUDFLARE_API_TOKEN in the environment.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function runNpx(args) {
  console.log('> npx', args.join(' '));
  if (process.platform === 'win32') {
    // Node 24 can not start .cmd files without a shell. Use cmd.exe directly.
    const comspec = process.env.ComSpec || 'cmd.exe';
    return execFileSync(comspec, ['/d', '/s', '/c', `npx ${args.join(' ')}`], { cwd: root, stdio: 'inherit', windowsHide: true });
  }
  return execFileSync('npx', args, { cwd: root, stdio: 'inherit', windowsHide: true });
}

execFileSync(process.execPath, [path.join(root, 'scripts/build.mjs')], { cwd: root, stdio: 'inherit', windowsHide: true });

if (!process.env.CLOUDFLARE_API_TOKEN) {
  console.error('CLOUDFLARE_API_TOKEN is not set. Add it to the environment, then run: npm run deploy');
  process.exit(1);
}

runNpx(['wrangler', 'deploy', '--minify']);
console.log('Deployed. Open the workers.dev link printed above.');
