import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';

import { crc32, createZip, parseZip } from '../js/modules/utils.js';
import { formatUrl } from '../js/modules/shortcuts.js';
import {
    sanitizeImportedSettings,
    sanitizeImportedTimerSettings,
    sanitizeImportedTimerState,
    sanitizeGalleryItem
} from '../js/modules/gallery.js';
import { trackLocalSettingsWrite, consumeLocalSettingsEcho, classifySettingsDiff } from '../js/modules/storage.js';
import { isSameWallpaper } from '../js/modules/background.js';
import { resolveShiftedNextIndex } from '../js/modules/wallhaven.js';
import {
    parseWeatherCondition,
    parseMetNorwaySymbol,
    parse7TimerWeather,
    parseWttrIsDay,
    formatTemperature,
    buildSmoothSplinePath
} from '../js/modules/weather.js';
import {
    normalizeBangKey,
    normalizeBangUrl,
    normalizeBangSearchTemplate,
    buildSearchUrlFromTemplate,
    getActiveBangs
} from '../js/modules/search.js';

function buildDeflateZipBlob(name, content) {
    const enc = new TextEncoder();
    const nameBytes = enc.encode(name);
    const rawBytes = enc.encode(content);
    const compressed = new Uint8Array(deflateRawSync(rawBytes));
    const crc = crc32(rawBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 8, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, compressed.length, true);
    lv.setUint32(22, rawBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);

    const cdOffset = localHeader.length + compressed.length;
    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 8, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, compressed.length, true);
    cv.setUint32(24, rawBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, 0, true);
    cd.set(nameBytes, 46);

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, 1, true);
    ev.setUint16(10, 1, true);
    ev.setUint32(12, cd.length, true);
    ev.setUint32(16, cdOffset, true);

    return new Blob([localHeader, compressed, cd, eocd], { type: 'application/zip' });
}

test('crc32 matches standard IEEE 802.3 vector', () => {
    const bytes = new TextEncoder().encode('123456789');
    assert.equal(crc32(bytes), 0xCBF43926);
});

test('createZip and parseZip round-trip STORE entries', async () => {
    const textBytes = new TextEncoder().encode('{"ok":true}');
    const binBytes = new Uint8Array([0, 1, 2, 255, 128, 64]);
    const zipBlob = createZip([
        { name: 'backup.json', data: textBytes },
        { name: 'wallpapers/тест.bin', data: binBytes }
    ]);

    const files = await parseZip(zipBlob);
    assert.deepEqual(Object.keys(files).sort(), ['backup.json', 'wallpapers/тест.bin']);
    assert.equal(new TextDecoder().decode(files['backup.json']), '{"ok":true}');
    assert.deepEqual(files['wallpapers/тест.bin'], binBytes);
});

test('parseZip decompresses DEFLATE entries', async () => {
    const payload = 'Nova-Perdanga backup '.repeat(50);
    const zipBlob = buildDeflateZipBlob('backup.json', payload);
    const files = await parseZip(zipBlob);
    assert.deepEqual(Object.keys(files), ['backup.json']);
    assert.equal(new TextDecoder().decode(files['backup.json']), payload);
});

test('parseZip handles non-ZIP and rejects corrupted bounds', async () => {
    const empty = await parseZip(new Blob(['not a zip archive']));
    assert.deepEqual(empty, Object.create(null));

    const bad = new Uint8Array(34);
    const view = new DataView(bad.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(8, 0, true);
    view.setUint32(18, 99999, true);
    view.setUint16(26, 4, true);
    bad.set(new TextEncoder().encode('a.js'), 30);
    await assert.rejects(
        () => parseZip(new Blob([bad])),
        /Corrupted ZIP entry bounds/
    );
});

test('formatUrl normalizes safe URLs and blocks unsafe schemes', () => {
    assert.equal(formatUrl('github.com'), 'https://github.com');
    assert.equal(formatUrl('http://localhost:3000/test'), 'http://localhost:3000/test');
    assert.equal(formatUrl('javascript:alert(1)'), '');
    assert.equal(formatUrl('data:text/html,<script>alert(1)</script>'), '');
    assert.equal(formatUrl('file:///etc/passwd'), '');
    assert.equal(formatUrl('   '), '');
});

test('sanitizeImportedSettings blocks injections and clamps bounds', () => {
    const sanitized = sanitizeImportedSettings({
        font: 'Arial; } body { display: none; }',
        textColor: 'red',
        searchBgColor: '#123456',
        wallhavenColor: 'zzzzzz',
        engine: 'evil',
        bgBlur: 999,
        bgBrightness: -50,
        clockSize: 10,
        shortcuts: [
            { id: '1', title: 'XSS', url: 'javascript:alert(1)' },
            { id: '2', title: 'Good', url: 'example.com', customIcon: 'preset:code' },
            { id: '3', title: 'BadIcon', url: 'https://openai.com', customIcon: 'data:image/svg+xml;base64,abc' }
        ]
    });

    assert.equal(sanitized.font, "'Onest', sans-serif");
    assert.equal(sanitized.textColor, '#ffffff');
    assert.equal(sanitized.searchBgColor, '#123456');
    assert.equal(sanitized.wallhavenColor, '');
    assert.equal(sanitized.engine, 'google');
    assert.equal(sanitized.bgBlur, 20);
    assert.equal(sanitized.bgBrightness, 10);
    assert.equal(sanitized.clockSize, 40);
    assert.equal(sanitized.shortcuts.length, 2);
    assert.equal(sanitized.shortcuts[0].url, 'https://example.com');
    assert.equal(sanitized.shortcuts[0].customIcon, 'preset:code');
    assert.equal(sanitized.shortcuts[1].customIcon, undefined);
});

test('isSameWallpaper normalizes query strings and Wallhaven IDs', () => {
    assert.equal(
        isSameWallpaper(
            'https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg?v=1',
            'https://th.wallhaven.cc/lg/ab/ab12cd.jpg#preview'
        ),
        true
    );
    assert.equal(
        isSameWallpaper(
            'https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg',
            'https://w.wallhaven.cc/full/ef/wallhaven-ef34gh.jpg'
        ),
        false
    );
    assert.equal(isSameWallpaper('', 'https://example.com/a.jpg'), false);
});

test('weather parsers and formatters handle edge cases', () => {
    assert.equal(parseWeatherCondition(0, 'openmeteo', true).desc, 'Clear sky');
    assert.equal(parseWeatherCondition(95, 'openmeteo', false).desc, 'Thunderstorm');
    assert.equal(parseMetNorwaySymbol('clearsky_night').desc, 'Clear night');
    assert.equal(parseMetNorwaySymbol('partlycloudy_day').desc, 'Partly cloudy');
    assert.equal(parseMetNorwaySymbol('heavyrain_day').desc, 'Heavy rain');
    assert.equal(parse7TimerWeather('tsrain').desc, 'Thunderstorm');
    assert.equal(parse7TimerWeather('clearnight').desc, 'Clear night');

    assert.equal(parseWttrIsDay('2026-12-20 04:30 PM'), true);
    assert.equal(parseWttrIsDay('2026-12-20 12:15 PM'), true);
    assert.equal(parseWttrIsDay('2026-12-20 11:15 PM'), false);
    assert.equal(parseWttrIsDay('2026-12-20 12:30 AM'), false);

    assert.equal(formatTemperature(-0.2, false), '0°C');
    assert.equal(formatTemperature(72.4, true), '72°F');
});

test('storage echo filter ignores own recent writes and passes external updates', () => {
    const payload = { bgBlur: 8, engine: 'ddg' };
    trackLocalSettingsWrite(payload, 1000);
    assert.equal(consumeLocalSettingsEcho({ bgBlur: 8, engine: 'ddg' }, 1050), true);
    assert.equal(consumeLocalSettingsEcho({ bgBlur: 8, engine: 'ddg' }, 1060), false);

    trackLocalSettingsWrite({ bgBlur: 12 }, 2000);
    assert.equal(consumeLocalSettingsEcho({ bgBlur: 15 }, 2010), false);
    assert.equal(consumeLocalSettingsEcho({ bgBlur: 12 }, 5000), false);
});

test('timer import sanitizers clamp bounds and reset active alarm state', () => {
    const ts = sanitizeImportedTimerSettings({
        timerEnabled: 0,
        timerDuration: 'bad',
        timerSoundEnabled: true,
        timerSoundVolume: 500
    });
    assert.deepEqual(ts, {
        timerEnabled: false,
        timerDuration: 600,
        timerSoundEnabled: true,
        timerSoundVolume: 100
    });

    const st = sanitizeImportedTimerState({
        isRunning: true,
        endTime: Date.now() + 99999,
        duration: 999999,
        remaining: -10,
        isExpanded: 1,
        buttonPos: { x: 'oops', y: -50 },
        widgetPos: { x: 120, y: 240 },
        isAlarmPlaying: true
    });
    assert.deepEqual(st, {
        isRunning: false,
        endTime: null,
        remaining: 0,
        duration: 10800,
        isExpanded: true,
        buttonPos: { x: 20, y: 0 },
        widgetPos: { x: 120, y: 240 },
        lastCompletedTime: 0,
        isAlarmPlaying: false
    });
});

test('resolveShiftedNextIndex lands on new items after capped pool trim and wraps at end', () => {
    const makeItem = (i) => ({ path: `https://w.wallhaven.cc/full/aa/wallhaven-aa${String(i).padStart(4, '0')}.jpg` });
    const shiftedPool = Array.from({ length: 200 }, (_, i) => makeItem(i + 24));
    const anchor = makeItem(199).path;

    assert.equal(resolveShiftedNextIndex(shiftedPool, anchor, 200, isSameWallpaper), 176);

    const endAnchor = makeItem(223).path;
    assert.equal(resolveShiftedNextIndex(shiftedPool, endAnchor, 200, isSameWallpaper), 0);

    const uncappedPool = Array.from({ length: 48 }, (_, i) => makeItem(i));
    assert.equal(resolveShiftedNextIndex(uncappedPool, makeItem(19).path, 20, isSameWallpaper), 20);
});

test('classifySettingsDiff skips UI and shortcut rerenders on transient wallpaper queue updates', () => {
    const base = { bgBlur: 4, shortcutsEnabled: true, shortcuts: [{ id: '1', url: 'https://a.com' }], wallhavenQueue: ['a'], selectedLocalBg: '1' };
    assert.deepEqual(
        classifySettingsDiff(base, { ...base, wallhavenQueue: ['b', 'c'], selectedLocalBg: '2' }),
        { uiChanged: false, shortcutsChanged: false }
    );
    assert.deepEqual(
        classifySettingsDiff(base, { ...base, bgBlur: 10 }),
        { uiChanged: true, shortcutsChanged: false }
    );
    assert.deepEqual(
        classifySettingsDiff(base, { ...base, shortcuts: [{ id: '1', url: 'https://b.com' }] }),
        { uiChanged: true, shortcutsChanged: true }
    );
});

test('custom and hidden bangs normalize, validate, and merge safely', () => {
    assert.equal(normalizeBangKey('gpt'), '!gpt');
    assert.equal(normalizeBangKey('!GPT_4'), '!gpt_4');
    assert.equal(normalizeBangKey('!bad key'), '');
    assert.equal(normalizeBangUrl('chatgpt.com'), 'https://chatgpt.com');
    assert.equal(normalizeBangUrl('javascript:alert(1)'), '');
    assert.equal(normalizeBangSearchTemplate('translate.google.com/?text={q}'), 'https://translate.google.com/?text={q}');
    assert.equal(normalizeBangSearchTemplate('javascript:alert(1)'), '');
    assert.equal(buildSearchUrlFromTemplate('https://chatgpt.com/?q={q}', 'hello world'), 'https://chatgpt.com/?q=hello%20world');

    const map = getActiveBangs({
        hiddenBangs: ['!pss', '!p11'],
        customBangs: [
            { key: 'gpt', name: 'ChatGPT', url: 'chatgpt.com', searchUrl: 'https://chatgpt.com/?q={q}' },
            { key: '!bad', url: 'javascript:alert(1)' }
        ]
    });
    assert.equal(map['!pss'], undefined);
    assert.equal(map['!p11'], undefined);
    assert.ok(map['!y']);
    assert.equal(map['!gpt'].targetUrl, 'https://chatgpt.com');
    assert.equal(map['!gpt'].searchUrl('hi'), 'https://chatgpt.com/?q=hi');
    assert.equal(map['!bad'], undefined);
});

test('sanitizeImportedSettings validates greetingName, customBangs, and hiddenBangs', () => {
    const out = sanitizeImportedSettings({
        greetingName: '  Roman  ',
        customBangs: [
            { key: 'oz', name: 'Ozon', url: 'ozon.ru', searchUrl: 'https://www.ozon.ru/search/?text={q}' },
            { key: 'oz', name: 'Duplicate', url: 'https://example.com' },
            { key: 'xss', name: 'Bad', url: 'javascript:alert(1)' }
        ],
        hiddenBangs: ['!pss', 'nova', '!unknown']
    });
    assert.equal(out.greetingName, 'Roman');
    assert.equal(out.customBangs.length, 1);
    assert.equal(out.customBangs[0].key, '!oz');
    assert.deepEqual(out.hiddenBangs, ['!pss', '!nova']);
});

test('parseZip enforces size/entry limits, verifies CRC32, and avoids prototype pollution', async () => {
    const bigZip = buildDeflateZipBlob('bomb.txt', 'A'.repeat(2048));
    await assert.rejects(
        () => parseZip(bigZip, { maxEntryBytes: 512 }),
        /exceeds maximum allowed size/
    );

    const multiZip = createZip([
        { name: 'a.txt', data: new TextEncoder().encode('1') },
        { name: 'b.txt', data: new TextEncoder().encode('2') }
    ]);
    await assert.rejects(
        () => parseZip(multiZip, { maxEntries: 1 }),
        /exceeds maximum entry count/
    );

    const protoZip = createZip([
        { name: '__proto__', data: new TextEncoder().encode('bad') },
        { name: 'ok.txt', data: new TextEncoder().encode('good') }
    ]);
    const parsedProto = await parseZip(protoZip);
    assert.equal(Object.getPrototypeOf(parsedProto), null);
    assert.equal(parsedProto['__proto__'], undefined);
    assert.equal(new TextDecoder().decode(parsedProto['ok.txt']), 'good');

    const validZip = createZip([{ name: 'check.txt', data: new TextEncoder().encode('hello') }]);
    const corruptedBytes = new Uint8Array(await validZip.arrayBuffer());
    const dataOffset = 30 + 'check.txt'.length;
    corruptedBytes[dataOffset] ^= 0xFF;
    await assert.rejects(
        () => parseZip(new Blob([corruptedBytes])),
        /Corrupted ZIP entry CRC32/
    );
});

test('sanitizeGalleryItem and sanitizeImportedSettings strip unsafe fields and unknown keys', () => {
    assert.equal(sanitizeGalleryItem({ id: '../evil', type: 'local' }), null);
    const cleanedItem = sanitizeGalleryItem({
        id: 'img_1',
        type: 'wallhaven',
        positionY: 250,
        url: 'javascript:alert(1)',
        sourceUrl: 'https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg',
        thumb: 'data:image/svg+xml;base64,PHN2Zz4='
    });
    assert.equal(cleanedItem.id, 'img_1');
    assert.equal(cleanedItem.positionY, 100);
    assert.equal(cleanedItem.url, undefined);
    assert.equal(cleanedItem.thumb, undefined);
    assert.equal(cleanedItem.sourceUrl, 'https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg');

    const sanitized = sanitizeImportedSettings({
        unknownEvilKey: 'injected',
        font: "'Comic Sans MS', cursive",
        wallhavenMode: 'hacked',
        wallhavenTopRange: '99y',
        wallhavenResolution: '100x;drop',
        wallhavenQueue: ['javascript:alert(1)', 'https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg']
    });
    assert.equal(Object.prototype.hasOwnProperty.call(sanitized, 'unknownEvilKey'), false);
    assert.equal(sanitized.font, "'Onest', sans-serif");
    assert.equal(sanitized.wallhavenMode, 'top');
    assert.equal(sanitized.wallhavenTopRange, '1M');
    assert.equal(sanitized.wallhavenResolution, '');
    assert.deepEqual(sanitized.wallhavenQueue, ['https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg']);
});

test('buildSmoothSplinePath generates valid cubic Bezier path for daily temperature curves', () => {
    assert.equal(buildSmoothSplinePath([]), '');
    assert.equal(buildSmoothSplinePath([{ x: 50, y: 20 }]), 'M 50.00 20.00');
    const d = buildSmoothSplinePath([
        { x: 50, y: 20 },
        { x: 150, y: 40 },
        { x: 250, y: 30 }
    ]);
    assert.equal(
        d,
        'M 50.00 20.00 C 100.00 20.00, 100.00 40.00, 150.00 40.00 C 200.00 40.00, 200.00 30.00, 250.00 30.00'
    );
});
