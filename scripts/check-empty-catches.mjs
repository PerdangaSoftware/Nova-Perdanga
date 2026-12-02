#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const includeDirs = ['js'];
const allowed = new Set([
  path.join('js', 'modules', 'weather.js'),
  path.join('js', 'modules', 'clock.js'),
]);

async function walk(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(full));
    else if (e.isFile() && full.endsWith('.js')) out.push(full);
  }
  return out;
}

let fail = 0;
let total = 0;
for (const d of includeDirs) {
  let files = [];
  try { files = await walk(path.join(root, d)); } catch {}
  for (const file of files) {
    const rel = path.relative(root, file);
    const src = await fs.readFile(file, 'utf8');
    const lines = src.split(/\r?\n/);
    lines.forEach((line, i) => {
      if (!line.includes('catch {}')) return;
      total++;
      if (!allowed.has(rel)) {
        fail++;
        console.error(`[FAIL] empty catch: ${rel}:${i + 1}: ${line.trim()}`);
      }
    });
  }
}

console.log(`Empty-catch check: ${total} occurrence(s), ${fail} failure(s)`);
if (fail) process.exit(1);
