// Node environment for the repo agent: files, hashes and hidden child processes.
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync, mkdirSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');

export function createNodeEnv(root = REPO_ROOT) {
  const abs = (rel) => path.join(root, ...String(rel).split('/'));
  const sha256 = (data) => createHash('sha256').update(data).digest('hex');
  return {
    root,
    nodePath: process.execPath,
    ghPath: process.platform === 'win32' ? 'gh.exe' : 'gh',
    read(rel) {
      try {
        return readFileSync(abs(rel), 'utf8');
      } catch {
        return null;
      }
    },
    write(rel, content) {
      const target = abs(rel);
      mkdirSync(path.dirname(target), { recursive: true });
      const tmp = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      writeFileSync(tmp, content, 'utf8');
      renameSync(tmp, target);
    },
    exists(rel) {
      return existsSync(abs(rel));
    },
    stat(rel) {
      try {
        const s = statSync(abs(rel));
        return { mtimeMs: s.mtimeMs, size: s.size };
      } catch {
        return null;
      }
    },
    list(rel) {
      const base = abs(rel);
      if (!existsSync(base)) return [];
      const prefix = String(rel).replace(/\/+$/, '');
      const out = [];
      const walk = (dir, sub) => {
        let entries;
        try {
          entries = readdirSync(dir, { withFileTypes: true });
        } catch {
          return;
        }
        for (const e of entries) {
          const p = path.join(dir, e.name);
          const r = sub ? `${sub}/${e.name}` : e.name;
          if (e.isDirectory()) walk(p, r);
          else out.push(prefix ? `${prefix}/${r}` : r);
        }
      };
      walk(base, '');
      return out.sort();
    },
    hash(text) {
      return sha256(Buffer.isBuffer(text) ? text : Buffer.from(String(text), 'utf8'));
    },
    hashFile(rel) {
      try {
        return sha256(readFileSync(abs(rel)));
      } catch {
        return '';
      }
    },
    run(command, args = [], opts = {}) {
      const childEnv = { ...process.env, ...(opts.env || {}) };
      // A test process sets these; child test runs must start clean.
      delete childEnv.NODE_TEST_CONTEXT;
      delete childEnv.NODE_TEST_WORKER_ID;
      const res = spawnSync(command, args, {
        cwd: opts.cwd || root,
        encoding: 'utf8',
        timeout: opts.timeout || 120000,
        windowsHide: true,
        maxBuffer: 16 * 1024 * 1024,
        env: childEnv,
      });
      return {
        status: res.status,
        stdout: res.stdout || '',
        stderr: res.stderr || '',
        error: res.error ? res.error.message : null,
      };
    },
  };
}
