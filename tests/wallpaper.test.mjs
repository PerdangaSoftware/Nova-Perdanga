import test from 'node:test';
import assert from 'node:assert/strict';
import { isSameWallpaper } from '../js/modules/wallpaper-match.js';

test('isSameWallpaper matches identical and normalized URLs', () => {
  assert.equal(isSameWallpaper('https://a.com/x.jpg', 'https://a.com/x.jpg?foo=1'), true);
  assert.equal(isSameWallpaper("url('https://a.com/x.jpg')", 'https://a.com/x.jpg'), true);
  assert.equal(isSameWallpaper('https://a.com/a.jpg', 'https://a.com/b.jpg'), false);
});

test('isSameWallpaper matches wallhaven ids', () => {
  assert.equal(isSameWallpaper('https://w.wallhaven.cc/full/1k/wallhaven-1k2j3m.jpg', 'https://th.wallhaven.cc/small/1k/1k2j3m.jpg'), true);
  assert.equal(isSameWallpaper('https://w.wallhaven.cc/full/1k/wallhaven-1k2j3m.jpg', 'https://w.wallhaven.cc/full/1k/wallhaven-1k2j3m.png'), true);
});
