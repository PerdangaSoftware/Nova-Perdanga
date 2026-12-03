import BackgroundPreloader from './preloader.js';

export function preloadAdjacentLocalWallpapers(gallery, activeId) {
    if (!gallery || gallery.length <= 1) return;
    const currentIdx = gallery.findIndex(img => img.id === activeId);
    if (currentIdx === -1) return;
    const next1 = gallery[(currentIdx + 1) % gallery.length];
    const next2 = gallery[(currentIdx + 2) % gallery.length];
    const prev1 = gallery[(currentIdx - 1 + gallery.length) % gallery.length];
    if (next1) BackgroundPreloader.preloadLocal(next1.id);
    if (next2) BackgroundPreloader.preloadLocal(next2.id);
    if (prev1) BackgroundPreloader.preloadLocal(prev1.id);
}

export function preloadAdjacentWallhavenWallpapers(pool, currentIdx, currentUrl) {
    const urls = [];
    if (pool && pool.length > 1) {
        const next1 = pool[(currentIdx + 1) % pool.length]?.path;
        const next2 = pool[(currentIdx + 2) % pool.length]?.path;
        const prev1 = pool[(currentIdx - 1 + pool.length) % pool.length]?.path;
        if (next1 && next1 !== currentUrl) urls.push({ url: next1, highPriority: true });
        if (next2 && next2 !== currentUrl) urls.push({ url: next2, highPriority: false });
        if (prev1 && prev1 !== currentUrl) urls.push({ url: prev1, highPriority: false });
    }
    BackgroundPreloader.maintain(urls.map(u => u.url));
    urls.forEach(u => {
        if (u.url && typeof u.url === 'string' && u.url.startsWith('http')) {
            BackgroundPreloader.preload(u.url, u.highPriority);
        }
    });
}
