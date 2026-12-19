import state, { emit, on } from './state.js';
import { storage, saveSnapshot } from './storage.js';
import { isSameWallpaper, getCurrentScreenWallpaperUrl, loadBackground, switchToNextWallpaper, switchToPrevWallpaper, preCalculateNextBackground } from './background.js';
import { getWallhavenPool, fetchWallhavenBatch, resetWallhavenSession, doFetchWallhaven, saveCurrentWallhaven } from './wallhaven.js';
import { renderGallery } from './gallery.js';
import { updatePrevButtonState, updatePreviewHighlight, jumpToActiveWallpaper, updateActiveWallpaperCard, hydrateDrawerHeader, downloadCurrentWallhaven } from './drawer-card.js';
import { syncLocalPreviewWithCurrentBackground, renderLocalPreviews } from './drawer-local.js';
import { syncPreviewWithActiveWallpaper, syncPreviewWithCurrentBackground, renderWallhavenPreviews, changeWallhavenPreviewOffset, selectWallhavenPreviewImage, updateWallhavenCategoryChips, submitDrawerQuery, searchWallhavenTag, updateWallhavenTags } from './drawer-wallhaven.js';

export {
    updatePrevButtonState,
    updatePreviewHighlight,
    jumpToActiveWallpaper,
    updateActiveWallpaperCard,
    hydrateDrawerHeader,
    downloadCurrentWallhaven,
    syncLocalPreviewWithCurrentBackground,
    renderLocalPreviews,
    syncPreviewWithActiveWallpaper,
    syncPreviewWithCurrentBackground,
    renderWallhavenPreviews,
    changeWallhavenPreviewOffset,
    selectWallhavenPreviewImage,
    updateWallhavenCategoryChips,
    submitDrawerQuery,
    searchWallhavenTag,
    updateWallhavenTags
};

export function toggleWhDrawer(forceState, shouldSync = true) {
    const domWhDrawer = document.getElementById('wallhaven-preview-drawer');
    const domWhDrawerQuickBtn = document.getElementById('wh-drawer-quick-btn');
    if (!domWhDrawer) return;
    const stateVal = forceState !== undefined ? forceState : !domWhDrawer.classList.contains('shown');
    domWhDrawer.classList.toggle('shown', stateVal);
    if (domWhDrawerQuickBtn) {
        domWhDrawerQuickBtn.classList.toggle('active', stateVal);
        domWhDrawerQuickBtn.setAttribute('aria-expanded', String(stateVal));
    }
    document.body.classList.toggle('drawer-open', stateVal);
    localStorage.setItem('nova_drawer_open', stateVal ? '1' : '0');
    saveSnapshot();
    if (stateVal && shouldSync) {
        syncPreviewWithActiveWallpaper(null, true);
    }
}

function bindCollapsibleSection(toggleEl, contentEl, arrowEl, storageKey) {
    if (!toggleEl || !contentEl) return;
    const applyState = (collapsed) => {
        contentEl.classList.toggle('collapsed', collapsed);
        if (arrowEl) arrowEl.classList.toggle('open', !collapsed);
        toggleEl.setAttribute('aria-expanded', String(!collapsed));
    };
    const handleToggle = (e) => {
        e.stopPropagation();
        const isCollapsed = !contentEl.classList.contains('collapsed');
        applyState(isCollapsed);
        localStorage.setItem(storageKey, isCollapsed ? '1' : '0');
    };
    toggleEl.addEventListener('click', handleToggle);
    toggleEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle(e);
        }
    });
    applyState(localStorage.getItem(storageKey) === '1');
}

export function initDrawer() {
    on('preview:sync', async (detail) => {
        await syncPreviewWithActiveWallpaper(detail?.currentUrl);
    });

    on('preview:rerender', () => {
        if (state.activeDrawerTab === 'wallhaven') {
            renderWallhavenPreviews(state.currentWhOffset);
        }
    });

    const grid = document.getElementById('wallhaven-preview-grid');
    if (grid) {
        grid.addEventListener('click', async (e) => {
            const item = e.target.closest('.wh-preview-item');
            if (!item) return;
            e.stopPropagation();
            if (state.activeDrawerTab === 'local') {
                const id = item.dataset.id;
                if (!id) return;
                if (state.settings.selectedLocalBg === id && state.settings.bgType === 'local') return;
                const prevId = state.settings.selectedLocalBg;
                if (!state.settings.localHistory) state.settings.localHistory = [];
                if (prevId && prevId !== id) {
                    state.settings.localHistory.push(prevId);
                    if (state.settings.localHistory.length > 50) state.settings.localHistory.shift();
                }
                state.settings.bgType = 'local';
                state.settings.selectedLocalBg = id;
                const bgTypeInput = document.getElementById('i_bg_type');
                if (bgTypeInput) bgTypeInput.value = 'local';
                const hubTitle = document.getElementById('v_hub_launcher_title');
                if (hubTitle) hubTitle.textContent = 'Browse Local Files';
                await storage.setSettings(state.settings);
                updatePreviewHighlight(id);
                updateActiveWallpaperCard();
                updatePrevButtonState();
                renderGallery();
                await loadBackground(false, false);
            } else {
                const path = item.dataset.path;
                if (!path) return;
                const pool = getWallhavenPool();
                const matched = pool.find(p => isSameWallpaper(p.path, path));
                if (matched) {
                    selectWallhavenPreviewImage(matched);
                } else {
                    if (isSameWallpaper(getCurrentScreenWallpaperUrl(), path)) return;
                    state.settings.bgType = 'wallhaven';
                    state.currentActiveWallhavenUrl = path;
                    localStorage.setItem('nova_active_wh_url', path);
                    await storage.setSettings(state.settings);
                    emit('preview:sync', { currentUrl: path });
                    await loadBackground(false, false);
                }
            }
        });
    }

    const btnOpenWhDrawer = document.getElementById('b_open_wh_drawer');
    if (btnOpenWhDrawer) {
        btnOpenWhDrawer.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleWhDrawer(true);
        });
    }

    const domWhDrawerQuickBtn = document.getElementById('wh-drawer-quick-btn');
    if (domWhDrawerQuickBtn) {
        domWhDrawerQuickBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleWhDrawer();
        });
    }

    const btnCloseWhDrawer = document.getElementById('close-wh-drawer-btn');
    if (btnCloseWhDrawer) {
        btnCloseWhDrawer.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleWhDrawer(false);
        });
    }

    const btnTabWh = document.getElementById('b_drawer_tab_wallhaven');
    if (btnTabWh) {
        btnTabWh.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (state.activeDrawerTab === 'wallhaven' && state.settings.bgType === 'wallhaven') return;
            state.activeDrawerTab = 'wallhaven';
            state.settings.bgType = 'wallhaven';
            const bgTypeInput = document.getElementById('i_bg_type');
            if (bgTypeInput) bgTypeInput.value = 'wallhaven';
            const hubTitle = document.getElementById('v_hub_launcher_title');
            if (hubTitle) hubTitle.textContent = 'Browse Wallhaven';
            await storage.setSettings(state.settings);
            emit('settings:dom_sync');
            await syncPreviewWithActiveWallpaper(null, true);
            await loadBackground(false, false);
        });
    }

    const btnTabLocal = document.getElementById('b_drawer_tab_local');
    if (btnTabLocal) {
        btnTabLocal.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (state.activeDrawerTab === 'local' && state.settings.bgType === 'local') return;
            state.activeDrawerTab = 'local';
            state.settings.bgType = 'local';
            const bgTypeInput = document.getElementById('i_bg_type');
            if (bgTypeInput) bgTypeInput.value = 'local';
            const hubTitle = document.getElementById('v_hub_launcher_title');
            if (hubTitle) hubTitle.textContent = 'Browse Local Files';
            await storage.setSettings(state.settings);
            emit('settings:dom_sync');
            await syncPreviewWithActiveWallpaper(null, true);
            await loadBackground(false, false);
        });
    }

    const btnRefreshWhDrawer = document.getElementById('b_refresh_wh_drawer');
    if (btnRefreshWhDrawer) {
        btnRefreshWhDrawer.addEventListener('click', async (e) => {
            e.stopPropagation();
            btnRefreshWhDrawer.classList.add('spinning');
            try {
                if (state.activeDrawerTab === 'local') {
                    await renderLocalPreviews();
                } else {
                    resetWallhavenSession();
                    state.currentWhOffset = 0;
                    const grid = document.getElementById('wallhaven-preview-grid');
                    if (grid) grid.innerHTML = '<div class="wh-preview-empty">Loading...</div>';
                    const countBadge = document.getElementById('v_wallhaven_preview_count');
                    if (countBadge) countBadge.textContent = '...';
                    await doFetchWallhaven(1);
                    renderWallhavenPreviews(0);
                }
            } finally {
                setTimeout(() => {
                    btnRefreshWhDrawer.classList.remove('spinning');
                }, 400);
            }
        });
    }

    const btnPrevWhPreview = document.getElementById('b_prev_wh_preview');
    const btnNextWhPreview = document.getElementById('b_next_wh_preview');
    if (btnPrevWhPreview) {
        btnPrevWhPreview.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (state.activeDrawerTab === 'local') {
                const gallery = await storage.getGallery();
                if (gallery.length <= 10) return;
                let currentOffset = state.currentLocalOffset !== null 
                    ? state.currentLocalOffset 
                    : parseInt(localStorage.getItem('nova_local_preview_offset') || '0');
                let targetOffset = currentOffset - 10;
                if (targetOffset < 0) {
                    targetOffset = Math.floor((gallery.length - 1) / 10) * 10;
                }
                await renderLocalPreviews(targetOffset);
            } else {
                await changeWallhavenPreviewOffset(-10);
            }
        });
    }
    if (btnNextWhPreview) {
        btnNextWhPreview.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (state.activeDrawerTab === 'local') {
                const gallery = await storage.getGallery();
                if (gallery.length <= 10) return;
                let currentOffset = state.currentLocalOffset !== null 
                    ? state.currentLocalOffset 
                    : parseInt(localStorage.getItem('nova_local_preview_offset') || '0');
                let targetOffset = currentOffset + 10;
                if (targetOffset >= gallery.length) {
                    targetOffset = 0;
                }
                await renderLocalPreviews(targetOffset);
            } else {
                await changeWallhavenPreviewOffset(10);
            }
        });
    }

    const btnDrawerPrevBg = document.getElementById('b_drawer_prev_bg');
    if (btnDrawerPrevBg) {
        btnDrawerPrevBg.addEventListener('click', async (e) => {
            e.stopPropagation();
            await switchToPrevWallpaper();
        });
    }

    const btnDrawerNextBg = document.getElementById('b_drawer_next_bg');
    if (btnDrawerNextBg) {
        btnDrawerNextBg.addEventListener('click', async (e) => {
            e.stopPropagation();
            await switchToNextWallpaper();
        });
    }

    const btnDrawerSave = document.getElementById('b_drawer_save');
    if (btnDrawerSave) {
        btnDrawerSave.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (state.activeDrawerTab === 'local' || state.settings.bgType === 'local') {
                const uploadInput = document.getElementById('i_drawer_local_upload');
                if (uploadInput) uploadInput.click();
            } else {
                await saveCurrentWallhaven();
            }
        });
    }

    const btnWhDownload = document.getElementById('b_drawer_wh_download');
    if (btnWhDownload) {
        btnWhDownload.addEventListener('click', async (e) => {
            e.stopPropagation();
            await downloadCurrentWallhaven();
        });
    }

    bindCollapsibleSection(
        document.getElementById('drawer-wh-tags-toggle'),
        document.getElementById('drawer-wh-tags'),
        document.getElementById('drawer-wh-tags-arrow'),
        'nova_wh_tags_collapsed'
    );

    const btnDrawerFilterToggle = document.getElementById('b_drawer_filter_toggle');
    const drawerQuickFilters = document.getElementById('drawer-quick-filters');
    if (btnDrawerFilterToggle && drawerQuickFilters) {
        btnDrawerFilterToggle.setAttribute('aria-expanded', String(!drawerQuickFilters.classList.contains('hidden')));
        btnDrawerFilterToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = !drawerQuickFilters.classList.contains('hidden');
            drawerQuickFilters.classList.toggle('hidden', isOpen);
            btnDrawerFilterToggle.classList.toggle('open', !isOpen);
            btnDrawerFilterToggle.setAttribute('aria-expanded', String(!isOpen));
        });
    }

    const categoryChips = document.querySelectorAll('#drawer-category-chips .filter-chip');
    categoryChips.forEach(chip => {
        chip.addEventListener('click', async (e) => {
            e.stopPropagation();
            const mode = chip.dataset.mode;
            if (!mode) return;
            state.settings.wallhavenMode = mode;
            resetWallhavenSession();
            state.currentWhOffset = 0;
            const grid = document.getElementById('wallhaven-preview-grid');
            if (grid) grid.innerHTML = '<div class="wh-preview-empty">Loading...</div>';
            const countBadge = document.getElementById('v_wallhaven_preview_count');
            if (countBadge) countBadge.textContent = '...';
            await storage.setSettings(state.settings);
            updateWallhavenCategoryChips();
            await doFetchWallhaven(1);
            renderWallhavenPreviews(0);
        });
    });

    const rangeChips = document.querySelectorAll('#drawer-top-range-row .filter-sub-chip');
    rangeChips.forEach(chip => {
        chip.addEventListener('click', async (e) => {
            e.stopPropagation();
            const range = chip.dataset.range;
            if (!range) return;
            state.settings.wallhavenTopRange = range;
            resetWallhavenSession();
            state.currentWhOffset = 0;
            const grid = document.getElementById('wallhaven-preview-grid');
            if (grid) grid.innerHTML = '<div class="wh-preview-empty">Loading...</div>';
            const countBadge = document.getElementById('v_wallhaven_preview_count');
            if (countBadge) countBadge.textContent = '...';
            await storage.setSettings(state.settings);
            updateWallhavenCategoryChips();
            await doFetchWallhaven(1);
            renderWallhavenPreviews(0);
        });
    });

    const drawerRatioSel = document.getElementById('i_drawer_ratio');
    if (drawerRatioSel) {
        drawerRatioSel.addEventListener('change', async (e) => {
            e.stopPropagation();
            state.settings.wallhavenRatio = e.target.value;
            resetWallhavenSession();
            state.currentWhOffset = 0;
            const grid = document.getElementById('wallhaven-preview-grid');
            if (grid) grid.innerHTML = '<div class="wh-preview-empty">Loading...</div>';
            const countBadge = document.getElementById('v_wallhaven_preview_count');
            if (countBadge) countBadge.textContent = '...';
            await storage.setSettings(state.settings);
            await doFetchWallhaven(1);
            renderWallhavenPreviews(0);
        });
    }

    const drawerResSel = document.getElementById('i_drawer_resolution');
    if (drawerResSel) {
        drawerResSel.addEventListener('change', async (e) => {
            e.stopPropagation();
            state.settings.wallhavenResolution = e.target.value;
            resetWallhavenSession();
            state.currentWhOffset = 0;
            const grid = document.getElementById('wallhaven-preview-grid');
            if (grid) grid.innerHTML = '<div class="wh-preview-empty">Loading...</div>';
            const countBadge = document.getElementById('v_wallhaven_preview_count');
            if (countBadge) countBadge.textContent = '...';
            await storage.setSettings(state.settings);
            await doFetchWallhaven(1);
            renderWallhavenPreviews(0);
        });
    }

    const drawerQueryInput = document.getElementById('i_drawer_query');
    const btnDrawerQuerySubmit = document.getElementById('b_drawer_query_submit');
    const btnDrawerQueryClear = document.getElementById('b_drawer_query_clear');

    if (btnDrawerQuerySubmit) {
        btnDrawerQuerySubmit.addEventListener('click', (e) => {
            e.stopPropagation();
            submitDrawerQuery();
        });
    }
    if (drawerQueryInput) {
        drawerQueryInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (e.isComposing || e.keyCode === 229) return;
                submitDrawerQuery();
            }
        });
        drawerQueryInput.addEventListener('input', () => {
            if (btnDrawerQueryClear) {
                btnDrawerQueryClear.classList.toggle('hidden', !drawerQueryInput.value);
            }
        });
    }
    if (btnDrawerQueryClear) {
        btnDrawerQueryClear.addEventListener('click', async (e) => {
            e.stopPropagation();
            drawerQueryInput.value = '';
            btnDrawerQueryClear.classList.add('hidden');
            state.settings.wallhavenMode = 'top';
            state.settings.wallhavenQuery = '';
            resetWallhavenSession();
            state.currentWhOffset = 0;
            const grid = document.getElementById('wallhaven-preview-grid');
            if (grid) grid.innerHTML = '<div class="wh-preview-empty">Loading...</div>';
            const countBadge = document.getElementById('v_wallhaven_preview_count');
            if (countBadge) countBadge.textContent = '...';
            await storage.setSettings(state.settings);
            updateWallhavenCategoryChips();
            await doFetchWallhaven(1);
            renderWallhavenPreviews(0);
        });
    }

    bindCollapsibleSection(
        document.getElementById('wallhaven-color-toggle'),
        document.getElementById('wallhaven-color-grid'),
        document.getElementById('wallhaven-color-toggle-arrow'),
        'nova_wh_color_collapsed'
    );

    bindCollapsibleSection(
        document.getElementById('drawer-local-pos-toggle'),
        document.getElementById('drawer-local-pos-wrap'),
        document.getElementById('drawer-local-pos-arrow'),
        'nova_local_pos_collapsed'
    );

    const drawerLocalPosInput = document.getElementById('i_drawer_local_pos');
    if (drawerLocalPosInput) {
        drawerLocalPosInput.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            const fillVal = ((val - e.target.min) / (e.target.max - e.target.min)) * 100;
            e.target.style.background = `linear-gradient(to right, var(--accent-blue) 0%, var(--accent-blue) ${fillVal}%, var(--border-color) ${fillVal}%, var(--border-color) 100%)`;
            const badge = document.getElementById('drawer-v-local-pos');
            if (badge) badge.textContent = `${val}%`;
            if (state.settings.bgType === 'local') {
                const activeEl = document.getElementById(`bg-${state.activeBg}`);
                if (activeEl) activeEl.style.backgroundPosition = `center ${val}%`;
            }
        });

        drawerLocalPosInput.addEventListener('change', async (e) => {
            const val = parseInt(e.target.value);
            const settings = state.settings;
            const gallery = await storage.getGallery();
            const currentImg = gallery.find(img => img.id === settings.selectedLocalBg);
            if (currentImg) {
                currentImg.positionY = val;
                await storage.setGallery(gallery);
                if (settings.bgType === 'local') preCalculateNextBackground();
            }
        });
    }
}

export default {
    initDrawer,
    toggleWhDrawer,
    hydrateDrawerHeader,
    updateActiveWallpaperCard,
    renderWallhavenPreviews,
    renderLocalPreviews
};
