#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const file = path.join(root, 'manifest.json');
const raw = await fs.readFile(file, 'utf8');
let manifest;
try {
  manifest = JSON.parse(raw);
} catch (err) {
  console.error('[FAIL] manifest.json is not valid JSON');
  console.error(err);
  process.exit(1);
}

const required = ['manifest_version', 'name', 'version', 'chrome_url_overrides', 'permissions'];
let fail = 0;
for (const k of required) {
  if (!(k in manifest)) {
    fail++;
    console.error(`[FAIL] manifest.json missing required field: ${k}`);
  }
}
if (manifest.manifest_version !== 3) {
  fail++;
  console.error('[FAIL] manifest_version must be 3');
}
console.log(`Manifest check: ${fail ? 'failed' : 'ok'}`);
if (fail) process.exit(1);
