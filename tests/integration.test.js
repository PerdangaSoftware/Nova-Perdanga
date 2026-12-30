import test from 'node:test';
import assert from 'node:assert/strict';

function installBrowserMocks() {
    const lsMap = new Map();
    globalThis.localStorage = {
        getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
        setItem: (k, v) => lsMap.set(k, String(v)),
        removeItem: (k) => lsMap.delete(k),
        clear: () => lsMap.clear()
    };

    const chromeStore = new Map();
    const changeListeners = [];
    globalThis.chrome = {
        storage: {
            local: {
                get: async (keys) => {
                    const out = {};
                    for (const k of keys) {
                        if (chromeStore.has(k)) out[k] = structuredClone(chromeStore.get(k));
                    }
                    return out;
                },
                set: async (obj) => {
                    const changes = {};
                    for (const [k, v] of Object.entries(obj)) {
                        const oldValue = chromeStore.has(k) ? structuredClone(chromeStore.get(k)) : undefined;
                        chromeStore.set(k, structuredClone(v));
                        changes[k] = { oldValue, newValue: structuredClone(v) };
                    }
                    for (const fn of changeListeners) fn(changes, 'local');
                }
            },
            onChanged: {
                addListener: (fn) => changeListeners.push(fn)
            }
        }
    };

    const idbStores = new Map();
    globalThis.indexedDB = {
        open: () => {
            const req = {};
            const db = {
                objectStoreNames: {
                    contains: (name) => idbStores.has(name)
                },
                createObjectStore: (name) => {
                    if (!idbStores.has(name)) idbStores.set(name, new Map());
                },
                transaction: (storeName) => {
                    const map = idbStores.get(storeName);
                    const tx = {
                        objectStore: () => ({
                            get: (key) => {
                                const r = {};
                                queueMicrotask(() => {
                                    r.result = map.get(key);
                                    r.onsuccess?.();
                                });
                                return r;
                            },
                            put: (val, key) => {
                                map.set(key, val);
                                queueMicrotask(() => tx.oncomplete?.());
                            },
                            delete: (key) => {
                                map.delete(key);
                                queueMicrotask(() => tx.oncomplete?.());
                            },
                            clear: () => {
                                map.clear();
                                queueMicrotask(() => tx.oncomplete?.());
                            }
                        })
                    };
                    return tx;
                }
            };
            queueMicrotask(() => {
                req.onupgradeneeded?.({ target: { result: db } });
                req.onsuccess?.({ target: { result: db } });
            });
            return req;
        }
    };

    return {
        lsMap,
        chromeStore,
        idbStores,
        emitExternalStorageChange: (changes) => {
            for (const fn of changeListeners) fn(changes, 'local');
        }
    };
}

const mocks = installBrowserMocks();

const { default: state, on, defaultSettings } = await import('../js/modules/state.js');
const {
    storage,
    idb,
    initStorageSync,
    clearDerivedCaches,
    migrateGalleryThumbs,
    resolveGalleryThumb,
    resetDbConnection
} = await import('../js/modules/storage.js');
const { createZipAsync, parseZip } = await import('../js/modules/utils.js');
const { parseCustomTimeInput, formatTime } = await import('../js/modules/timer.js');
const { getWeatherSvg, resolveIconKey } = await import('../js/modules/weather-icons.js');
const { getForecastUrl } = await import('../js/modules/weather-providers.js');

test('storage.setSettings syncs nova_snapshot and initStorageSync suppresses own echo while handling external updates', async () => {
    initStorageSync();

    let domSyncCount = 0;
    let shortcutsSyncCount = 0;
    on('settings:dom_sync', () => domSyncCount++);
    on('shortcuts:sync', () => shortcutsSyncCount++);

    const updated = { ...structuredClone(defaultSettings), bgBlur: 12, engine: 'ddg' };
    await storage.setSettings(updated);

    const snap = JSON.parse(localStorage.getItem('nova_snapshot'));
    assert.equal(snap.settings.bgBlur, 12);
    assert.equal(snap.settings.engine, 'ddg');
    assert.equal(state.settings.bgBlur, 12);
    assert.equal(domSyncCount, 0);

    const external = {
        ...updated,
        bgBlur: 18,
        shortcuts: [{ id: 'x1', title: 'Example', url: 'https://example.com' }]
    };
    mocks.emitExternalStorageChange({ nova_settings: { newValue: external } });
    assert.equal(state.settings.bgBlur, 18);
    assert.equal(domSyncCount, 1);
    assert.equal(shortcutsSyncCount, 1);

    localStorage.setItem('nova_startup_bg', 'https://example.com/a.jpg');
    localStorage.setItem('nova_weather_cache', '{}');
    clearDerivedCaches();
    assert.equal(localStorage.getItem('nova_startup_bg'), null);
    assert.equal(localStorage.getItem('nova_weather_cache'), null);
});

test('migrateGalleryThumbs moves inline base64 thumbs to IndexedDB thumbs store', async () => {
    resetDbConnection();
    const inlineThumb = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
    await storage.setGallery([
        { id: 'img_1', type: 'local', thumb: inlineThumb, width: 1920, height: 1080, positionY: 50 },
        { id: 'wh_1', type: 'wallhaven', url: 'https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg', positionY: 50 }
    ]);

    const migrated = await migrateGalleryThumbs();
    assert.equal(migrated, true);

    const afterGallery = await storage.getGallery();
    assert.equal(afterGallery[0].thumb, undefined);
    assert.equal(await idb.getThumb('img_1'), inlineThumb);
    assert.equal(await resolveGalleryThumb(afterGallery[0]), inlineThumb);
    assert.equal(await resolveGalleryThumb(afterGallery[1]), 'https://w.wallhaven.cc/full/ab/wallhaven-ab12cd.jpg');

    const secondRun = await migrateGalleryThumbs();
    assert.equal(secondRun, false);
});

test('createZipAsync streams Blob payloads and round-trips through parseZip', async () => {
    const blobA = new Blob(['{"version":"1.5"}'], { type: 'application/json' });
    const blobB = new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' });

    const zipBlob = await createZipAsync([
        { name: 'config.json', blob: blobA },
        { name: 'images/img_1', blob: blobB }
    ]);

    const parsed = await parseZip(zipBlob);
    assert.equal(new TextDecoder().decode(parsed['config.json']), '{"version":"1.5"}');
    assert.deepEqual(parsed['images/img_1'], new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]));
});

test('timer ES module helpers and split weather modules work correctly', () => {
    assert.equal(parseCustomTimeInput('15:30'), 930);
    assert.equal(parseCustomTimeInput('2.5'), 150);
    assert.equal(parseCustomTimeInput('bad'), null);
    assert.equal(formatTime(930), '15:30');

    assert.equal(resolveIconKey('⛈️', 'Thunderstorm'), 'thunderstorm');
    assert.ok(getWeatherSvg('clear-day').startsWith('<svg'));
    assert.match(getForecastUrl('MET Norway', 'Oslo', 59.9139, 10.7522), /^https:\/\/www\.yr\.no\//);
});
