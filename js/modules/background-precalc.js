import state from './state.js';
import { storage } from './storage.js';
import { extractPalette } from './utils.js';
import BackgroundPreloader from './preloader.js';
import { getWallhavenPool } from './wallhaven.js';
import { isSameWallpaper, getCurrentScreenWallpaperUrl } from './wallpaper.js';

export async function preCalculateNextBackground() {
    try {
        const settings = state.settings;
        const gallery = await storage.getGallery();
        let nextThumbUrl = "";

        if (settings.bgType === 'local' && gallery.length > 0) {
            let currentIndex = gallery.findIndex(i => i.id === settings.selectedLocalBg);
            if (currentIndex === -1) currentIndex = 0;

            let targetIndex = currentIndex;
            if (settings.bgFrequency === 'every_tab' && gallery.length > 1) {
                if (settings.localOrder === 'random') {
                    do {
                        targetIndex = Math.floor(Math.random() * gallery.length);
                    } while (targetIndex === currentIndex && gallery.length > 1);
                } else {
                    targetIndex = (currentIndex + 1) % gallery.length;
                }
            }
            nextThumbUrl = gallery[targetIndex].thumb || gallery[targetIndex].url;

            localStorage.setItem('nova_startup_bg_id', gallery[targetIndex].id);
            localStorage.setItem('nova_startup_bg_type', 'local');
            localStorage.setItem('nova_startup_bg_pos', gallery[targetIndex].positionY !== undefined ? gallery[targetIndex].positionY : 50);

            localStorage.setItem('nova_gallery_count', String(gallery.length));

            const targetOffset = Math.floor(targetIndex / 10) * 10;
            const sliceItems = gallery.slice(targetOffset, targetOffset + 10);
            try {
                localStorage.setItem('nova_local_slice_cache', JSON.stringify({
                    v: 1,
                    offset: targetOffset,
                    total: gallery.length,
                    activeId: gallery[targetIndex].id,
                    items: sliceItems.map(img => ({
                        id: img.id,
                        thumb: img.thumb || img.url
                    }))
                }));
            } catch (err) { console.warn('Nova: background cache/storage failed', err); }
        } else if (settings.bgType === 'wallhaven') {
            const pool = getWallhavenPool();
            let currentIndex = pool.findIndex(item => isSameWallpaper(item.path, state.currentActiveWallhavenUrl || getCurrentScreenWallpaperUrl()));
            if (currentIndex === -1) currentIndex = 0;
            let targetIndex = currentIndex;
            if (settings.bgFrequency === 'every_tab' && pool.length > 1) {
                targetIndex = (currentIndex + 1) % pool.length;
            }
            if (pool[targetIndex]) {
                nextThumbUrl = pool[targetIndex].path;
                localStorage.removeItem('nova_startup_bg_id');
                localStorage.setItem('nova_startup_bg_type', 'wallhaven');
                localStorage.setItem('nova_startup_bg_pos', '50');
                localStorage.setItem('nova_startup_bg_wh_url', nextThumbUrl);
                try {
                    localStorage.setItem('nova_startup_bg_meta', JSON.stringify({
                        path: pool[targetIndex].path,
                        thumb: pool[targetIndex].thumb,
                        resolution: pool[targetIndex].resolution,
                        colors: pool[targetIndex].colors
                    }));
                } catch (err) { console.warn('Nova: background cache/storage failed', err); }
                const targetOffset = Math.floor(targetIndex / 10) * 10;
                const sliceItems = pool.slice(targetOffset, targetOffset + 10);
                try {
                    localStorage.setItem('nova_wh_slice_cache', JSON.stringify({
                        v: 1,
                        offset: targetOffset,
                        total: parseInt(localStorage.getItem('nova_wh_total') || '0'),
                        currentActive: nextThumbUrl,
                        items: sliceItems.map(img => ({
                            id: img.id,
                            path: img.path,
                            thumb: img.thumb,
                            resolution: img.resolution
                        }))
                    }));
                } catch (err) { console.warn('Nova: background cache/storage failed', err); }
            }
        }

        if (nextThumbUrl) {
            localStorage.setItem('nova_startup_bg', nextThumbUrl);

            if (nextThumbUrl.startsWith('http')) {
                BackgroundPreloader.preload(nextThumbUrl, true);
            }

            if (settings.searchAutoColor) {
                const color = await extractPalette(nextThumbUrl);
                if (color) localStorage.setItem('nova_startup_bg_color', JSON.stringify(color));
            }
        }
    } catch (err) { console.warn('Nova: background cache/storage failed', err); }
}
