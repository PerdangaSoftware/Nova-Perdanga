import state from './state.js';
import { isSameWallpaper } from './wallpaper-match.js';

export { isSameWallpaper };

export function getCurrentScreenWallpaperUrl() {
    if (state.settings.bgType === 'local') {
        const startupId = localStorage.getItem('nova_startup_bg_id');
        return state.settings.selectedLocalBg || startupId || '';
    }
    if (state.currentActiveWallhavenUrl) return state.currentActiveWallhavenUrl;
    const savedActive = localStorage.getItem('nova_active_wh_url');
    if (savedActive) return savedActive;
    const bg1 = document.getElementById('bg-1');
    const bg2 = document.getElementById('bg-2');
    const activeEl = (state.activeBg === 2 ? bg2 : bg1) || (bg1?.classList.contains('active') ? bg1 : bg2);
    if (activeEl && activeEl.style.backgroundImage) {
        const raw = activeEl.style.backgroundImage;
        const cleaned = raw.replace('url(', '').replace(')', '').replace(/"/g, '').replace(/'/g, '').trim();
        if (cleaned && cleaned !== 'none') return cleaned;
    }
    const startupBg = localStorage.getItem('nova_startup_bg');
    if (startupBg) return startupBg;
    return state.settings.wallhavenQueue?.[0] || '';
}
