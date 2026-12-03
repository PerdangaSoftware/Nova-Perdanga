import state from './state.js';
import { extractPalette, applyPalette } from './utils.js';
import { preCalculateNextBackground } from './background-precalc.js';

export function setBgImage(el, url) {
    if (!el) return;
    if (!url) {
        el.style.backgroundImage = 'none';
        return;
    }
    el.style.backgroundImage = `url("${String(url).replace(/["\\]/g, '\\$&')}")`;
}

export async function applyBackground(originalUrl, objectUrl = null, posY = 50) {
    const settings = state.settings;
    const displayUrl = objectUrl || originalUrl;
    if (!displayUrl) return;

    state.bgSwitchSeq = (state.bgSwitchSeq || 0) + 1;
    const currentSeq = state.bgSwitchSeq;

    const nextBg = state.activeBg === 1 ? 2 : 1;
    const currentEl = document.getElementById(`bg-${state.activeBg}`);
    const nextEl = document.getElementById(`bg-${nextBg}`);
    if (!currentEl || !nextEl) return;

    const executeSwap = () => {
        if (currentSeq !== state.bgSwitchSeq) return;

        setBgImage(nextEl, displayUrl);
        nextEl.style.backgroundPosition = `center ${posY}%`;

        void nextEl.offsetWidth;

        nextEl.classList.add('active');
        currentEl.classList.remove('active');
        state.activeBg = nextBg;

        if (settings.bgType === 'wallhaven' && originalUrl) {
            state.currentActiveWallhavenUrl = originalUrl;
            localStorage.setItem('nova_active_wh_url', originalUrl);
        }

        if (state.activeObjectUrl && state.activeObjectUrl !== objectUrl && !state.activeObjectUrl.startsWith('data:')) {
            const urlToRevoke = state.activeObjectUrl;
            setTimeout(() => {
                if (urlToRevoke !== state.activeObjectUrl) {
                    URL.revokeObjectURL(urlToRevoke);
                }
            }, settings.bgFade + 100);
        }
        state.activeObjectUrl = objectUrl;

        preCalculateNextBackground();
    };

    const img = new Image();
    img.fetchPriority = 'high';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.src = displayUrl;
    img.onload = async () => {
        try { await img.decode(); } catch (_e) {}
        executeSwap();
    };
    img.onerror = () => {
        executeSwap();
    };

    if (settings.searchAutoColor) {
        const c = await extractPalette(originalUrl);
        if (c && currentSeq === state.bgSwitchSeq) {
            applyPalette(c);
        }
    }
}
