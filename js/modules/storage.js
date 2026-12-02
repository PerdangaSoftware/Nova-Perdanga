import state, { defaultSettings } from './state.js';
import { sanitizeSettings } from './sanitize.js';
import { migrateSettings, SETTINGS_SCHEMA_VERSION, SNAPSHOT_SCHEMA_VERSION, migrateLocalCaches } from './migrations.js';

export { defaultSettings };

const idbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open('NovaPerdangaDB', 1);
    req.onupgradeneeded = e => e.target.result.createObjectStore('images');
    req.onsuccess = e => resolve(e.target.result);
    req.onerror = () => reject('IndexedDB failed');
});

export const idb = {
    get: async (key) => {
        const db = await idbPromise;
        return new Promise(res => {
            const req = db.transaction('images', 'readonly').objectStore('images').get(key);
            req.onsuccess = () => res(req.result);
            req.onerror = () => res(null);
        });
    },
    set: async (key, blob) => {
        const db = await idbPromise;
        return new Promise(res => {
            const tx = db.transaction('images', 'readwrite');
            tx.objectStore('images').put(blob, key);
            tx.oncomplete = () => res();
        });
    },
    remove: async (key) => {
        const db = await idbPromise;
        return new Promise(res => {
            const tx = db.transaction('images', 'readwrite');
            tx.objectStore('images').delete(key);
            tx.oncomplete = () => res();
        });
    }
};

export function saveSnapshot() {
    try {
        const snapshot = {
            snapshotVersion: SNAPSHOT_SCHEMA_VERSION,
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
            },
            font: state.settings.font,
            timeEnabled: state.settings.timeEnabled,
            dateEnabled: state.settings.dateEnabled,
            weatherEnabled: state.settings.weatherEnabled,
            greetingsEnabled: state.settings.greetingsEnabled
        };
        localStorage.setItem('nova_snapshot', JSON.stringify(snapshot));
    } catch (err) {
        console.warn('Nova: failed to save snapshot', err);
    }
}

export const storage = {
    getSettings: async () => {
        const data = await chrome.storage.local.get(['nova_settings']);
        return sanitizeSettings(data.nova_settings || defaultSettings, defaultSettings);
    },
    setSettings: async (newData) => {
        const safeData = sanitizeSettings(newData, defaultSettings);
        state.settings = safeData;
        try {
            localStorage.setItem('nova_settings_cache', JSON.stringify(safeData));
            saveSnapshot();
        } catch (err) { console.warn('Nova: non-critical error', err); }
        await chrome.storage.local.set({ nova_settings: safeData });
    },
    getGallery: async () => {
        const data = await chrome.storage.local.get(['nova_gallery']);
        return data.nova_gallery || [];
    },
    setGallery: async (gallery) => {
        await chrome.storage.local.set({ nova_gallery: gallery });
    }
};

export async function initSettings() {
    migrateLocalCaches();
    const data = await chrome.storage.local.get(['nova_settings']);
    const migrated = migrateSettings(data.nova_settings || defaultSettings);
    state.settings = sanitizeSettings(migrated, defaultSettings);

    state.activeDrawerTab = state.settings.bgType === 'local' ? 'local' : 'wallhaven';
    localStorage.setItem('nova_font_cache', state.settings.font);
    try {
        localStorage.setItem('nova_settings_cache', JSON.stringify(state.settings));
        saveSnapshot();
    } catch (err) { console.warn('Nova: non-critical error', err); }

    return state.settings;
}

export default storage;
