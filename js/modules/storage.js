import state, { defaultSettings, emit } from './state.js';

export { defaultSettings };

let idbPromise = null;

function getDb() {
    if (!idbPromise) {
        idbPromise = new Promise((resolve, reject) => {
            const req = indexedDB.open('NovaPerdangaDB', 1);
            req.onupgradeneeded = e => e.target.result.createObjectStore('images');
            req.onsuccess = e => resolve(e.target.result);
            req.onerror = () => {
                idbPromise = null;
                reject(new Error('IndexedDB failed'));
            };
        });
    }
    return idbPromise;
}

export const idb = {
    get: async (key) => {
        const db = await getDb();
        return new Promise(res => {
            const req = db.transaction('images', 'readonly').objectStore('images').get(key);
            req.onsuccess = () => res(req.result);
            req.onerror = () => res(null);
        });
    },
    set: async (key, blob) => {
        const db = await getDb();
        return new Promise((res, rej) => {
            const tx = db.transaction('images', 'readwrite');
            tx.objectStore('images').put(blob, key);
            tx.oncomplete = () => res();
            tx.onerror = () => rej(tx.error || new Error('IndexedDB write failed'));
            tx.onabort = () => rej(tx.error || new Error('IndexedDB write aborted'));
        });
    },
    remove: async (key) => {
        const db = await getDb();
        return new Promise((res, rej) => {
            const tx = db.transaction('images', 'readwrite');
            tx.objectStore('images').delete(key);
            tx.oncomplete = () => res();
            tx.onerror = () => rej(tx.error || new Error('IndexedDB delete failed'));
            tx.onabort = () => rej(tx.error || new Error('IndexedDB delete aborted'));
        });
    },
    clear: async () => {
        const db = await getDb();
        return new Promise((res, rej) => {
            const tx = db.transaction('images', 'readwrite');
            tx.objectStore('images').clear();
            tx.oncomplete = () => res();
            tx.onerror = () => rej(tx.error || new Error('IndexedDB clear failed'));
            tx.onabort = () => rej(tx.error || new Error('IndexedDB clear aborted'));
        });
    }
};

export function saveSnapshot() {
    try {
        const snapshot = {
            settings: state.settings,
            ui: {
                settingsOpen: localStorage.getItem('nova_settings_open') === '1',
                drawerOpen: localStorage.getItem('nova_drawer_open') === '1',
                zenMode: localStorage.getItem('nova_zen_mode') === '1'
            },
            drawer: {
                offset: parseInt(localStorage.getItem('nova_wh_preview_offset') || '0'),
                total: parseInt(localStorage.getItem('nova_wh_total') || '0'),
                activeWhUrl: localStorage.getItem('nova_active_wh_url') || '',
                activeTab: state.activeDrawerTab || (state.settings.bgType === 'local' ? 'local' : 'wallhaven')
            }
        };
        localStorage.setItem('nova_snapshot', JSON.stringify(snapshot));
    } catch {}
}

const recentLocalSettings = [];

export function trackLocalSettingsWrite(newData, now = Date.now()) {
    try {
        const json = JSON.stringify(newData);
        recentLocalSettings.push({ json, ts: now });
        if (recentLocalSettings.length > 4) recentLocalSettings.shift();
    } catch {}
}

export function consumeLocalSettingsEcho(newValue, now = Date.now()) {
    while (recentLocalSettings.length > 0 && now - recentLocalSettings[0].ts > 2000) {
        recentLocalSettings.shift();
    }
    try {
        const incoming = JSON.stringify(newValue);
        const idx = recentLocalSettings.findIndex(entry => entry.json === incoming);
        if (idx !== -1) {
            recentLocalSettings.splice(idx, 1);
            return true;
        }
    } catch {}
    return false;
}

export const storage = {
    getSettings: async () => {
        const data = await chrome.storage.local.get(['nova_settings']);
        return data.nova_settings ? structuredClone(data.nova_settings) : structuredClone(defaultSettings);
    },
    setSettings: async (newData) => {
        saveSnapshot();
        trackLocalSettingsWrite(newData);
        await chrome.storage.local.set({ nova_settings: newData });
    },
    getGallery: async () => {
        const data = await chrome.storage.local.get(['nova_gallery']);
        return data.nova_gallery || [];
    },
    setGallery: async (gallery) => {
        await chrome.storage.local.set({ nova_gallery: gallery });
    }
};

let storageSyncBound = false;

const TRANSIENT_BG_KEYS = new Set(['wallhavenQueue', 'wallhavenHistory', 'localHistory', 'selectedLocalBg']);
const SHORTCUT_KEYS = ['shortcutsEnabled', 'shortcutsPosition', 'shortcutsSize', 'shortcuts'];

export function classifySettingsDiff(prevSettings, nextSettings) {
    const prev = prevSettings || {};
    const next = nextSettings || {};
    const shortcutsChanged = SHORTCUT_KEYS.some(k => JSON.stringify(prev[k]) !== JSON.stringify(next[k]));
    const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
    let uiChanged = false;
    for (const k of keys) {
        if (TRANSIENT_BG_KEYS.has(k)) continue;
        if (JSON.stringify(prev[k]) !== JSON.stringify(next[k])) {
            uiChanged = true;
            break;
        }
    }
    return { uiChanged, shortcutsChanged };
}

export function initStorageSync() {
    if (storageSyncBound || typeof chrome === 'undefined' || !chrome.storage?.onChanged) return;
    storageSyncBound = true;
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        if (changes.nova_settings?.newValue && !consumeLocalSettingsEcho(changes.nova_settings.newValue)) {
            const prevSettings = state.settings;
            const nextSettings = { ...defaultSettings, ...structuredClone(changes.nova_settings.newValue) };
            const { uiChanged, shortcutsChanged } = classifySettingsDiff(prevSettings, nextSettings);
            state.settings = nextSettings;
            if (prevSettings.bgType !== nextSettings.bgType) {
                state.activeDrawerTab = nextSettings.bgType === 'local' ? 'local' : 'wallhaven';
            }
            saveSnapshot();
            if (uiChanged) emit('settings:dom_sync');
            if (shortcutsChanged) emit('shortcuts:sync');
        }
        if (changes.nova_gallery?.newValue) {
            const gallery = changes.nova_gallery.newValue;
            try {
                localStorage.setItem('nova_gallery_count', String(Array.isArray(gallery) ? gallery.length : 0));
            } catch {}
            if (state.activeDrawerTab === 'local') {
                emit('preview:sync');
            }
        }
    });
}

export async function initSettings() {
    let loaded = await storage.getSettings();
    state.settings = { ...defaultSettings, ...loaded };

    if (state.settings.bgFrequency === undefined) {
        state.settings.bgFrequency = state.settings.bgChangeNewTab ? "every_tab" : "never";
    }
    if (state.settings.wallhavenQueue === undefined) state.settings.wallhavenQueue = [];
    if (state.settings.wallhavenHistory === undefined) state.settings.wallhavenHistory = [];
    if (state.settings.localHistory === undefined) state.settings.localHistory = [];
    if (state.settings.localOrder === undefined) state.settings.localOrder = "sequential";
    if (state.settings.shortcutsEnabled === undefined) state.settings.shortcutsEnabled = false;
    if (state.settings.shortcutsPosition === undefined || !['bottom', 'top'].includes(state.settings.shortcutsPosition)) state.settings.shortcutsPosition = 'bottom';
    if (state.settings.shortcutsSize === undefined || !['small', 'medium', 'large'].includes(state.settings.shortcutsSize)) state.settings.shortcutsSize = 'medium';
    if (!Array.isArray(state.settings.shortcuts)) state.settings.shortcuts = structuredClone(defaultSettings.shortcuts);
    if (state.settings.wallhavenResolution === undefined) state.settings.wallhavenResolution = "";
    if (state.settings.wallhavenResolutionMode === undefined) state.settings.wallhavenResolutionMode = "atleast";
    if (state.settings.wallhavenTopRange === undefined) state.settings.wallhavenTopRange = "1M";
    if (state.settings.wallhavenRatio === undefined) state.settings.wallhavenRatio = "";
    if (state.settings.wallhavenColor === undefined) state.settings.wallhavenColor = "";
    if (typeof state.settings.greetingName !== 'string') state.settings.greetingName = "";
    if (!Array.isArray(state.settings.customBangs)) state.settings.customBangs = [];
    if (!Array.isArray(state.settings.hiddenBangs)) state.settings.hiddenBangs = [];

    state.activeDrawerTab = state.settings.bgType === 'local' ? 'local' : 'wallhaven';
    try {
        for (const legacyKey of [
            'nova_wh_colors', 'nova_wh_slice_cache', 'nova_startup_bg_meta',
            'nova_wh_preview', 'nova_shortcut_cache_v4', 'nova_settings_cache',
            'nova_font_cache', 'nova_time_enabled', 'nova_date_enabled',
            'nova_weather_enabled', 'nova_greetings_enabled', 'nova_search_auto',
            'nova_time_opts'
        ]) {
            localStorage.removeItem(legacyKey);
        }
        saveSnapshot();
    } catch {}

    return state.settings;
}

export default storage;
