#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const includeDirs = ['js', 'tests'];
const extraFiles = ['scripts/check-js-syntax.mjs', 'scripts/check-innerhtml.mjs', 'scripts/check-empty-catches.mjs', 'scripts/check-manifest.mjs', 'scripts/check-no-debug.mjs'];

async function walk(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(full));
    else if (e.isFile() && (full.endsWith('.js') || full.endsWith('.mjs'))) out.push(full);
  }
  return out;
}

function isModuleSource(src) {
  return /^\s*import\s/m.test(src) || /^\s*export\s/m.test(src) || /\bimport\.meta\b/.test(src);
}

const files = [];
for (const d of includeDirs) {
  const abs = path.join(root, d);
  try { files.push(...await walk(abs)); } catch {}
}
for (const f of extraFiles) {
  const abs = path.join(root, f);
  try { await fs.access(abs); files.push(abs); } catch {}
}

files.sort();
let ok = 0;
let fail = 0;
const tmpBase = await fs.mkdtemp(path.join(os.tmpdir(), 'nova-syntax-'));

for (const file of files) {
  const src = await fs.readFile(file, 'utf8');
  const mod = isModuleSource(src);
  const ext = mod ? '.mjs' : '.cjs';
  const tmp = path.join(tmpBase, path.basename(file).replace(/\.js$/, ext));
  await fs.writeFile(tmp, src, 'utf8');
  const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
  if (r.status === 0) {
    ok++;
  } else {
    fail++;
    const rel = path.relative(root, file);
    process.stderr.write(`\n[FAIL] ${rel}\n`);
    if (r.stderr) process.stderr.write(r.stderr + '\n');
    if (r.stdout) process.stderr.write(r.stdout + '\n');
  }
}

await fs.rm(tmpBase, { recursive: true, force: true });
console.log(`Syntax check: ${ok} ok, ${fail} failed, ${files.length} files`);
process.exit(fail ? 1 : 0);
