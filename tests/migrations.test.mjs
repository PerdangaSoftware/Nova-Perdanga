import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateSettings, SETTINGS_SCHEMA_VERSION, migrateSnapshot, SNAPSHOT_SCHEMA_VERSION, migrateLocalCaches } from '../js/modules/migrations.js';

test('migrateSettings sets schema version', () => {
  const out = migrateSettings({});
  assert.equal(out.settingsSchemaVersion, SETTINGS_SCHEMA_VERSION);
});

test('migrateSettings migrates legacy bgChangeNewTab', () => {
  const out = migrateSettings({ bgChangeNewTab: true });
  assert.equal(out.bgFrequency, 'every_tab');
  assert.equal(out.settingsSchemaVersion, SETTINGS_SCHEMA_VERSION);
});

test('migrateSettings preserves explicit bgFrequency', () => {
  const out = migrateSettings({ bgChangeNewTab: true, bgFrequency: 'never' });
  assert.equal(out.bgFrequency, 'never');
});

test('migrateSettings is idempotent', () => {
  const once = migrateSettings({ bgChangeNewTab: false });
  const twice = migrateSettings(once);
  assert.deepEqual(twice, once);
});

test('migrateSnapshot adds snapshot version', () => {
  const out = migrateSnapshot({ settings: { font: 'x' } });
  assert.equal(out.snapshotVersion, SNAPSHOT_SCHEMA_VERSION);
  assert.equal(out.settings.font, 'x');
});
test('migrateLocalCaches wraps legacy caches and is idempotent', () => {
  const store = new Map([
    ['nova_palette_cache', JSON.stringify({ 'https://x': { r: 1, g: 2, b: 3 } })],
    ['nova_wh_colors', JSON.stringify({ 'https://w': '#fff' })],
    ['nova_wh_tags_cache', JSON.stringify({ '1': ['a'] })],
    ['nova_weather_cache', JSON.stringify({ temp: '1C' })],
    ['nova_active_wh_meta', JSON.stringify({ path: 'https://x', thumb: 'https://t' })],
    ['nova_wh_pool', JSON.stringify([{ id: '1', path: 'https://p' }])],
    ['nova_shortcut_cache_v4', JSON.stringify({ tiles: {}, domainIcons: {} })],
  ]);
  const ls = {
    getItem: (k) => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, v),
  };
  migrateLocalCaches(ls);
  assert.deepEqual(JSON.parse(store.get('nova_palette_cache')), { v: 1, entries: { 'https://x': { r: 1, g: 2, b: 3 } } });
  assert.deepEqual(JSON.parse(store.get('nova_wh_colors')), { v: 1, entries: { 'https://w': '#fff' } });
  assert.deepEqual(JSON.parse(store.get('nova_wh_tags_cache')), { v: 1, entries: { '1': ['a'] } });
  assert.equal(JSON.parse(store.get('nova_weather_cache')).cacheVersion, 1);
  assert.equal(JSON.parse(store.get('nova_active_wh_meta')).v, 1);
  assert.deepEqual(JSON.parse(store.get('nova_wh_pool')), { v: 1, items: [{ id: '1', path: 'https://p' }] });
  assert.equal(JSON.parse(store.get('nova_shortcut_cache_v4')).v, 1);
  const before = new Map(store);
  migrateLocalCaches(ls);
  assert.deepEqual(Array.from(store.entries()), Array.from(before.entries()));
});
