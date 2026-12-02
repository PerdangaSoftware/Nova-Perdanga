import test from 'node:test';
import assert from 'node:assert/strict';
import { readWhColorMap, writeWhColorMap } from '../js/modules/wh-colors.js';

function mockLS(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => { store.set(k, v); },
    _store: store,
  };
}

test('readWhColorMap supports legacy and v1 formats', () => {
  const legacy = mockLS({ nova_wh_colors: JSON.stringify({ 'https://x': '#fff' }) });
  assert.deepEqual(readWhColorMap(legacy), { 'https://x': '#fff' });
  const v1 = mockLS({ nova_wh_colors: JSON.stringify({ v: 1, entries: { 'https://x': '#000' } }) });
  assert.deepEqual(readWhColorMap(v1), { 'https://x': '#000' });
});

test('writeWhColorMap writes v1 format', () => {
  const ls = mockLS();
  writeWhColorMap({ 'https://x': '#abc' }, ls);
  assert.deepEqual(JSON.parse(ls.getItem('nova_wh_colors')), { v: 1, entries: { 'https://x': '#abc' } });
});
