import state, { emit } from './state.js';
import { storage, idb } from './storage.js';
import { extractPalette, applyPalette } from './utils.js';
import BackgroundPreloader from './preloader.js';
import { fetchWallhavenBatch, getWallhavenPool, doFetchWallhaven } from './wallhaven.js';
import { isSameWallpaper, getCurrentScreenWallpaperUrl } from './wallpaper.js';
import { preloadAdjacentLocalWallpapers, preloadAdjacentWallhavenWallpapers } from './background-preload-adjacent.js';
import { evaluateFrequencyAdvance } from './background-frequency.js';
import { preCalculateNextBackground } from './background-precalc.js';
import { applyBackground, setBgImage } from './background-apply.js';

export async function switchToNextWallpaper() {
    const settings = state.settings;
    localStorage.setItem('nova_last_change', Date.now().toString());

    if (settings.bgType === 'local') {
        const gallery = await storage.getGallery();
        if (gallery.length === 0) return;
        if (gallery.length === 1) {
            settings.selectedLocalBg = gallery[0].id;
            await storage.setSettings(settings);
            await loadBackground(false, false);
            return;
        }

        if (settings.selectedLocalBg) {
            if (!settings.localHistory) settings.localHistory = [];
            settings.localHistory.push(settings.selectedLocalBg);
            if (settings.localHistory.length > 50) settings.localHistory.shift();
        }

        let currentIdx = gallery.findIndex(img => img.id === settings.selectedLocalBg);
        let nextIdx;
        if (settings.localOrder === 'random') {
            do {
                nextIdx = Math.floor(Math.random() * gallery.length);
            } while (nextIdx === currentIdx && gallery.length > 1);
        } else {
            nextIdx = (currentIdx === -1) ? 0 : (currentIdx + 1) % gallery.length;
        }
        settings.selectedLocalBg = gallery[nextIdx].id;
        await storage.setSettings(settings);
        await loadBackground(false, false);
    } else {
        let pool = getWallhavenPool();
        if (pool.length === 0) {
            await doFetchWallhaven(1);
            pool = getWallhavenPool();
        }
        if (pool.length === 0) return;

        const current = state.currentActiveWallhavenUrl || getCurrentScreenWallpaperUrl();
        let currentIdx = pool.findIndex(item => isSameWallpaper(item.path, current));
        let nextIdx;
        if (currentIdx === -1) {
            nextIdx = 0;
        } else {
            nextIdx = currentIdx + 1;
            if (nextIdx >= pool.length) {
                await doFetchWallhaven();
                pool = getWallhavenPool();
                if (nextIdx >= pool.length) {
                    nextIdx = 0;
                }
            } else if (nextIdx + 4 >= pool.length) {
                fetchWallhavenBatch();
            }
        }

        const nextItem = pool[nextIdx];
        if (nextItem && nextItem.path) {
            state.currentActiveWallhavenUrl = nextItem.path;
            localStorage.setItem('nova_active_wh_url', nextItem.path);
            try {
                localStorage.setItem('nova_active_wh_meta', JSON.stringify({
                    v: 1,
                    path: nextItem.path,
                    thumb: nextItem.thumb,
                    resolution: nextItem.resolution,
                    colors: nextItem.colors
                }));
            } catch (err) { console.warn('Nova: background cache/storage failed', err); }
            settings.wallhavenQueue = pool.slice(nextIdx).map(p => p.path);
            await storage.setSettings(settings);
            await loadBackground(false, false);
        }
    }
}

export async function switchToPrevWallpaper() {
    const settings = state.settings;
    if (settings.bgType === 'local') {
        const gallery = await storage.getGallery();
        if (gallery.length === 0) return;
        if (gallery.length === 1) {
            settings.selectedLocalBg = gallery[0].id;
            await storage.setSettings(settings);
            await loadBackground(false, false);
            return;
        }

        if (settings.localHistory && settings.localHistory.length > 0) {
            const prevId = settings.localHistory.pop();
            const exists = gallery.some(img => img.id === prevId);
            if (exists && prevId !== settings.selectedLocalBg) {
                settings.selectedLocalBg = prevId;
                await storage.setSettings(settings);
                await loadBackground(false, false);
                return;
            }
        }

        let currentIdx = gallery.findIndex(img => img.id === settings.selectedLocalBg);
        let prevIdx = (currentIdx === -1) ? 0 : (currentIdx - 1 + gallery.length) % gallery.length;
        settings.selectedLocalBg = gallery[prevIdx].id;
        await storage.setSettings(settings);
        await loadBackground(false, false);
    } else {
        let pool = getWallhavenPool();
        if (pool.length === 0) {
            await doFetchWallhaven(1);
            pool = getWallhavenPool();
        }
        if (pool.length <= 1) return;

        const current = state.currentActiveWallhavenUrl || getCurrentScreenWallpaperUrl();
        let currentIdx = pool.findIndex(item => isSameWallpaper(item.path, current));
        let prevIdx;
        if (currentIdx === -1) {
            prevIdx = 0;
        } else {
            prevIdx = currentIdx - 1;
            if (prevIdx < 0) {
                prevIdx = pool.length - 1;
            }
        }

        const prevItem = pool[prevIdx];
        if (prevItem && prevItem.path) {
            state.currentActiveWallhavenUrl = prevItem.path;
            localStorage.setItem('nova_active_wh_url', prevItem.path);
            try {
                localStorage.setItem('nova_active_wh_meta', JSON.stringify({
                    v: 1,
                    path: prevItem.path,
                    thumb: prevItem.thumb,
                    resolution: prevItem.resolution,
                    colors: prevItem.colors
                }));
            } catch (err) { console.warn('Nova: background cache/storage failed', err); }
            settings.wallhavenQueue = pool.slice(prevIdx).map(p => p.path);
            await storage.setSettings(settings);
            await loadBackground(false, false);
        }
    }
}

export async function loadBackground(forceNext = false, isStartup = false) {
    if (forceNext) {
        await switchToNextWallpaper();
        return;
    }
    if (state.isLoadingBg) return;
    state.isLoadingBg = true;

    const settings = state.settings;
    let currentUrl = null;
    try {
        if (isStartup) {
            await evaluateFrequencyAdvance(isStartup);
        }

        if (settings.bgType === 'local') {
            const gallery = await storage.getGallery();
            if (gallery.length > 0) {
                const img = gallery.find(i => i.id === settings.selectedLocalBg) || gallery[0];
                let originalUrl = img.url || img.thumb;
                let newObjectUrl = null;
                const posY = img.positionY !== undefined ? img.positionY : 50;

                if (isStartup && window.novaStartupBgPromise) {
                    const startupRes = await window.novaStartupBgPromise;
                    if (startupRes.id === img.id || startupRes.url === originalUrl) {
                        let displayUrl = originalUrl;
                        if (startupRes.url && startupRes.url.startsWith('blob:')) {
                            state.activeObjectUrl = startupRes.url;
                            displayUrl = state.activeObjectUrl;
                        } else {
                            displayUrl = startupRes.url;
                        }

                        const bg1 = document.getElementById('bg-1');
                        const bg2 = document.getElementById('bg-2');

                        setBgImage(bg1, displayUrl);
                        if (bg1) {
                            bg1.style.backgroundPosition = `center ${posY}%`;
                            bg1.classList.add('active');
                        }
                        if (bg2) bg2.classList.remove('active');
                        state.activeBg = 1;

                        if (settings.searchAutoColor) {
                            const c = await extractPalette(originalUrl);
                            if (c) applyPalette(c);
                        }
                        preCalculateNextBackground();
                        preloadAdjacentLocalWallpapers(gallery, img.id);
                        emit('gallery:updated', { gallery });
                        emit('preview:sync', { currentUrl: img.id });
                        return;
                    }
                }

                const cached = await BackgroundPreloader.get(img.id);
                if (cached && cached.objectUrl) {
                    newObjectUrl = cached.objectUrl;
                } else {
                    const blob = await idb.get(img.id);
                    if (blob) {
                        newObjectUrl = URL.createObjectURL(blob);
                        BackgroundPreloader.preloadLocal(img.id, blob);
                    }
                }
                applyBackground(originalUrl, newObjectUrl, posY);
                preloadAdjacentLocalWallpapers(gallery, img.id);
            } else {
                const currentEl = document.getElementById(`bg-${state.activeBg}`);
                if (currentEl) currentEl.style.backgroundImage = 'none';
                preCalculateNextBackground();
            }
        } else {
            const btnRefresh = document.getElementById('b_refresh_bg');
            const btnNextWh = document.getElementById('b_next_wh');

            let pool = getWallhavenPool();
            if (pool.length === 0) {
                await doFetchWallhaven(1);
                pool = getWallhavenPool();
            }

            currentUrl = state.currentActiveWallhavenUrl || localStorage.getItem('nova_active_wh_url');
            let poolIdx = pool.findIndex(item => isSameWallpaper(item.path, currentUrl));
            if (poolIdx === -1) {
                if (pool.length > 0) {
                    currentUrl = pool[0].path;
                    poolIdx = 0;
                }
            }

            if (currentUrl) {
                state.currentActiveWallhavenUrl = currentUrl;
                localStorage.setItem('nova_active_wh_url', currentUrl);
                if (pool[poolIdx]) {
                    try {
                        localStorage.setItem('nova_active_wh_meta', JSON.stringify({
                            v: 1,
                            path: pool[poolIdx].path,
                            thumb: pool[poolIdx].thumb,
                            resolution: pool[poolIdx].resolution,
                            colors: pool[poolIdx].colors
                        }));
                    } catch (err) { console.warn('Nova: background cache/storage failed', err); }
                }
            }

            if (pool.length > 0 && poolIdx + 5 >= pool.length) {
                fetchWallhavenBatch();
            }

            if (isStartup && window.novaStartupBgPromise) {
                const startupRes = await window.novaStartupBgPromise;
                if (isSameWallpaper(startupRes.url, currentUrl)) {
                    const bg1 = document.getElementById('bg-1');
                    const bg2 = document.getElementById('bg-2');

                    setBgImage(bg1, currentUrl);
                    if (bg1) {
                        bg1.style.backgroundPosition = `center 50%`;
                        bg1.classList.add('active');
                    }
                    if (bg2) bg2.classList.remove('active');
                    state.activeBg = 1;

                    if (settings.searchAutoColor) {
                        const c = await extractPalette(currentUrl);
                        if (c) applyPalette(c);
                    }
                    preCalculateNextBackground();
                    preloadAdjacentWallhavenWallpapers(pool, poolIdx, currentUrl);
                    emit('gallery:updated');
                    emit('preview:sync', { currentUrl });
                    return;
                }
            }

            let newObjectUrl = null;
            const preloadedPromise = BackgroundPreloader.get(currentUrl);

            if (preloadedPromise) {
                if (btnRefresh) btnRefresh.style.opacity = "0.5";
                if (btnNextWh) btnNextWh.style.opacity = "0.5";

                const preloaded = await preloadedPromise;
                if (preloaded && preloaded.objectUrl) {
                    newObjectUrl = preloaded.objectUrl;
                }
            }

            if (currentUrl) applyBackground(currentUrl, newObjectUrl, 50);
            preloadAdjacentWallhavenWallpapers(pool, poolIdx, currentUrl);
        }

        emit('gallery:updated');
        emit('preview:sync', { currentUrl: settings.bgType === 'local' ? settings.selectedLocalBg : currentUrl });
    } finally {
        state.isLoadingBg = false;
        const btnRefresh = document.getElementById('b_refresh_bg');
        const btnNextWh = document.getElementById('b_next_wh');
        if (btnRefresh) btnRefresh.style.opacity = "1";
        if (btnNextWh) btnNextWh.style.opacity = "1";
    }
}
