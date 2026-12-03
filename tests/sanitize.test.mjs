import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeHexColor, sanitizeWallhavenColor, sanitizeHttpUrl, sanitizeShortcutUrl, sanitizeDataImageUrl, sanitizeSettings, sanitizeTimerSettings, sanitizeTimerState } from '../js/modules/sanitize.js';

const defaults = {
  settingsSchemaVersion: 1,
  font: "'Outfit', sans-serif",
  textColor: '#ffffff',
  searchAutoColor: true,
  searchBgColor: '#ffffff',
  searchBgOpacity: 25,
  shortcutsEnabled: false,
  shortcutsPosition: 'bottom',
  shortcutsSize: 'medium',
  shortcuts: [{ id: 's1', title: 'YouTube', url: 'https://www.youtube.com' }],
  engine: 'google',
  bgType: 'wallhaven',
  bgFrequency: 'every_tab',
  localOrder: 'sequential',
  wallhavenMode: 'search',
  wallhavenTopRange: '1M',
  wallhavenQuery: 'landscape',
  wallhavenResolution: '',
  wallhavenResolutionMode: 'atleast',
  wallhavenRatio: '',
  wallhavenColor: '',
  wallhavenQueue: [],
  wallhavenHistory: [],
  localHistory: [],
  selectedLocalBg: '',
  bgBlur: 0,
  bgBrightness: 100,
  bgFadeEnabled: true,
  bgFade: 1000,
  searchBlur: 10,
  searchWidth: 500,
  searchFontSize: 12,
  clockSize: 80,
  dateSize: 15,
  greetingSize: 25,
  weatherSize: 11,
  timeEnabled: true,
  time12h: false,
  timeSeconds: false,
  dateEnabled: true,
  weatherEnabled: true,
  weatherCity: '',
  weatherUnit: 'celsius',
  weatherProvider: 'auto',
  greetingsEnabled: true,
};

test('sanitizeHexColor accepts valid hex and rejects invalid', () => {
  assert.equal(sanitizeHexColor('#AABBCC', '#ffffff'), '#aabbcc');
  assert.equal(sanitizeHexColor('AABBCC', '#ffffff'), '#aabbcc');
  assert.equal(sanitizeHexColor('"><img src=x>', '#ffffff'), '#ffffff');
});

test('sanitizeWallhavenColor allows empty or 6-hex', () => {
  assert.equal(sanitizeWallhavenColor('cc0000'), 'cc0000');
  assert.equal(sanitizeWallhavenColor('#cc0000'), 'cc0000');
  assert.equal(sanitizeWallhavenColor('bad'), '');
  assert.equal(sanitizeWallhavenColor('"><script>alert(1)</script>'), '');
});

test('sanitizeHttpUrl allows only http/https', () => {
  assert.equal(sanitizeHttpUrl('https://example.com/path?q=1'), 'https://example.com/path?q=1');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeHttpUrl('data:text/html,<h1>x</h1>'), '');
});

test('sanitizeShortcutUrl normalizes and filters', () => {
  assert.equal(sanitizeShortcutUrl('example.com'), 'https://example.com/');
  assert.equal(sanitizeShortcutUrl('javascript:alert(1)'), '');
});

test('sanitizeDataImageUrl allows raster data images only', () => {
  assert.ok(sanitizeDataImageUrl('data:image/png;base64,AAAA'));
  assert.equal(sanitizeDataImageUrl('data:image/svg+xml;base64,AAAA'), '');
  assert.equal(sanitizeDataImageUrl('javascript:alert(1)'), '');
});

test('sanitizeSettings clamps values and sanitizes shortcuts/colors', () => {
  const dirty = {
    ...defaults,
    textColor: 'javascript:1',
    wallhavenColor: '"><img src=x onerror=alert(1)>',
    searchBgOpacity: 999,
    engine: 'evil',
    shortcuts: [
      { id: 'x', title: 'Bad', url: 'javascript:alert(1)' },
      { id: 'y', title: 'Ok', url: 'example.org', customIcon: 'data:image/svg+xml;base64,AAAA' },
      { id: 'z', title: 'Preset', url: 'https://ok.dev', customIcon: 'preset:code' },
    ],
    wallhavenQueue: ['https://wallhaven.cc/w/1', 'javascript:1'],
  };
  const clean = sanitizeSettings(dirty, defaults);
  assert.equal(clean.textColor, defaults.textColor);
  assert.equal(clean.wallhavenColor, '');
  assert.equal(clean.searchBgOpacity, 100);
  assert.equal(clean.engine, 'google');
  assert.equal(clean.shortcuts.length, 2);
  assert.equal(clean.shortcuts[0].url, 'https://example.org/');
  assert.equal(clean.shortcuts[0].customIcon, undefined);
  assert.equal(clean.shortcuts[1].customIcon, 'preset:code');
  assert.deepEqual(clean.wallhavenQueue, ['https://wallhaven.cc/w/1']);
});

test('sanitizeSettings filters unsafe queue/history and clamps lengths', () => {
  const clean = sanitizeSettings({
    wallhavenQueue: ['https://wallhaven.cc/w/1', 'javascript:1', 'http://ok.example/a'],
    wallhavenHistory: ['https://wallhaven.cc/w/2', 'ftp://bad.example/x'],
    localHistory: ['id1', '', 'id2'],
    selectedLocalBg: 'x'.repeat(500),
  }, defaults);
  assert.deepEqual(clean.wallhavenQueue, ['https://wallhaven.cc/w/1', 'http://ok.example/a']);
  assert.deepEqual(clean.wallhavenHistory, ['https://wallhaven.cc/w/2']);
  assert.deepEqual(clean.localHistory, ['id1', 'id2']);
  assert.equal(clean.selectedLocalBg.length, 200);
});

test('sanitizeSettings drops unknown keys', () => {
  const clean = sanitizeSettings({ ...defaults, evil: '<script>', __proto__: { polluted: true } }, defaults);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, 'evil'), false);
  assert.equal(clean.polluted, undefined);
});
test('sanitizeTimerSettings clamps and defaults', () => {
  const clean = sanitizeTimerSettings({ timerEnabled: 'yes', timerDuration: 999999, timerSoundEnabled: 1, timerSoundVolume: -5 });
  assert.deepEqual(clean, { timerEnabled: true, timerDuration: 86400, timerSoundEnabled: true, timerSoundVolume: 0 });
});

test('sanitizeTimerState normalizes shape and clamps', () => {
  const clean = sanitizeTimerState({ isRunning: true, endTime: 'bad', remaining: 500, duration: 100, buttonPos: { x: -1, y: 99999 }, widgetPos: null, lastCompletedTime: -10, isAlarmPlaying: 'x', evil: 1 });
  assert.equal(clean.isRunning, true);
  assert.equal(clean.endTime, null);
  assert.equal(clean.duration, 100);
  assert.equal(clean.remaining, 100);
  assert.deepEqual(clean.buttonPos, { x: 0, y: 20000 });
  assert.deepEqual(clean.widgetPos, { x: 20, y: 20 });
  assert.equal(clean.lastCompletedTime, 0);
  assert.equal(clean.isAlarmPlaying, false);
  assert.equal(Object.hasOwn(clean, 'evil'), false);
});
