import state from './state.js';
import { storage } from './storage.js';
import { getWallhavenPool } from './wallhaven.js';
import { isSameWallpaper, getCurrentScreenWallpaperUrl } from './wallpaper.js';

export async function evaluateFrequencyAdvance(isStartup) {
    const settings = state.settings;
    let shouldAdvance = false;
    const now = Date.now();
    const lastChange = parseInt(localStorage.getItem('nova_last_change') || '0');

    if (settings.bgFrequency === 'every_tab' && isStartup) {
        shouldAdvance = true;
    } else if (settings.bgFrequency === 'every_hour' && (now - lastChange) >= 3600000) {
        shouldAdvance = true;
    } else if (settings.bgFrequency === 'every_day' && (now - lastChange) >= 86400000) {
        shouldAdvance = true;
    }

    if (shouldAdvance) {
        localStorage.setItem('nova_last_change', now.toString());

        if (settings.bgType === 'local') {
            const gallery = await storage.getGallery();
            if (gallery.length > 1) {
                const nextId = localStorage.getItem('nova_startup_bg_id');
                if (nextId && gallery.some(img => img.id === nextId) && nextId !== settings.selectedLocalBg) {
                    settings.selectedLocalBg = nextId;
                } else {
                    let idx = gallery.findIndex(img => img.id === settings.selectedLocalBg);
                    let nextIdx;
                    if (settings.localOrder === 'random') {
                        do {
                            nextIdx = Math.floor(Math.random() * gallery.length);
                        } while (nextIdx === idx && gallery.length > 1);
                    } else {
                        nextIdx = (idx + 1) % gallery.length;
                    }
                    settings.selectedLocalBg = gallery[nextIdx].id;
                }
                await storage.setSettings(settings);
            }
        } else if (settings.bgType === 'wallhaven') {
            let pool = getWallhavenPool();
            if (pool.length > 1) {
                const startupWhUrl = localStorage.getItem('nova_startup_bg_wh_url') || localStorage.getItem('nova_startup_bg');
                let nextUrl = null;
                let nextIdx = -1;

                if (startupWhUrl && pool.some(item => isSameWallpaper(item.path, startupWhUrl))) {
                    nextIdx = pool.findIndex(item => isSameWallpaper(item.path, startupWhUrl));
                    nextUrl = pool[nextIdx].path;
                } else {
                    const current = state.currentActiveWallhavenUrl || localStorage.getItem('nova_active_wh_url') || getCurrentScreenWallpaperUrl();
                    let idx = pool.findIndex(item => isSameWallpaper(item.path, current));
                    if (idx === -1) idx = 0;
                    nextIdx = (idx + 1) % pool.length;
                    nextUrl = pool[nextIdx].path;
                }

                if (nextUrl) {
                    state.currentActiveWallhavenUrl = nextUrl;
                    localStorage.setItem('nova_active_wh_url', nextUrl);
                    if (pool[nextIdx]) {
                        try {
                            localStorage.setItem('nova_active_wh_meta', JSON.stringify({
                                v: 1,
                                path: pool[nextIdx].path,
                                thumb: pool[nextIdx].thumb,
                                resolution: pool[nextIdx].resolution,
                                colors: pool[nextIdx].colors
                            }));
                        } catch (err) { console.warn('Nova: background cache/storage failed', err); }
                    }
                    settings.wallhavenQueue = pool.slice(nextIdx).map(p => p.path);
                    await storage.setSettings(settings);
                }
            }
        }
    }
}
