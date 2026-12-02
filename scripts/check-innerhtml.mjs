#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const includeDirs = ['js'];
const allowedFiles = new Set([
  'js/hydrate.js',
  'js/timer.js',
  'js/modules/drawer-card.js',
  'js/modules/drawer-local.js',
  'js/modules/drawer-wallhaven.js',
  'js/modules/drawer.js',
  'js/modules/gallery.js',
  'js/modules/search.js',
  'js/modules/shortcuts.js',
  'js/modules/wallhaven.js',
].map(p => p.replaceAll('/', path.sep)));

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

const files = [];
for (const d of includeDirs) {
  try { files.push(...await walk(path.join(root, d))); } catch {}
}
files.sort();

const hits = [];
for (const file of files) {
  const rel = path.relative(root, file);
  const src = await fs.readFile(file, 'utf8');
  const lines = src.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (!line.includes('innerHTML')) return;
    hits.push({ rel, line: i + 1, text: line.trim() });
  });
}

let fail = 0;
for (const h of hits) {
  const allowed = allowedFiles.has(h.rel);
  const hasInterp = /\$\{/.test(h.text);
  const isSearch = h.rel === path.join('js', 'modules', 'search.js');
  if (!allowed) {
    fail++;
    console.error(`[FAIL] innerHTML in non-allowlisted file: ${h.rel}:${h.line}: ${h.text}`);
  } else if (hasInterp && !isSearch) {
    fail++;
    console.error(`[FAIL] innerHTML interpolation outside search.js: ${h.rel}:${h.line}: ${h.text}`);
  }
}

console.log(`innerHTML check: ${hits.length} occurrence(s), ${fail} failure(s)`);
if (fail) process.exit(1);
