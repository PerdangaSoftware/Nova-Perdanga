import state from './state.js';
import { saveSnapshot } from './storage.js';
import { showToast } from './utils.js';
import { loadBackground, switchToNextWallpaper, switchToPrevWallpaper } from './background.js';
import { saveCurrentWallhaven } from './wallhaven.js';
import { toggleSettings, updateSetting } from './settings.js';
import { toggleWhDrawer, syncPreviewWithActiveWallpaper } from './drawer.js';

export const toggleShortcutsModal = (forceState) => {
    const shortcutsModal = document.getElementById('shortcuts-modal');
    if (!shortcutsModal) return;
    const shouldOpen = forceState !== undefined ? forceState : !shortcutsModal.open;
    if (shouldOpen) {
        if (!shortcutsModal.open) shortcutsModal.showModal();
    } else {
        if (shortcutsModal.open) shortcutsModal.close();
    }
};

export const toggleZenMode = (forceState, silent = false) => {
    const isZen = forceState !== undefined ? forceState : !document.body.classList.contains('zen-mode');
    document.body.classList.toggle('zen-mode', isZen);
    document.documentElement.classList.toggle('zen-mode', isZen);
    localStorage.setItem('nova_zen_mode', isZen ? '1' : '0');
    saveSnapshot();
    if (!silent) {
        showToast(isZen ? "Zen Mode: UI hidden (Press H or Esc to exit)" : "Zen Mode off");
    }
};

export function initHotkeys() {
    const shortcutsModal = document.getElementById('shortcuts-modal');
    const btnShowShortcuts = document.getElementById('b_show_shortcuts');
    const btnCloseShortcuts = document.getElementById('close-shortcuts-btn');

    if (btnShowShortcuts) btnShowShortcuts.addEventListener('click', () => toggleShortcutsModal(true));
    if (btnCloseShortcuts) btnCloseShortcuts.addEventListener('click', () => toggleShortcutsModal(false));
    if (shortcutsModal) {
        shortcutsModal.addEventListener('click', (e) => {
            if (e.target === shortcutsModal) toggleShortcutsModal(false);
        });
    }

    document.addEventListener('dblclick', (e) => {
        if (e.target === document.body || e.target.id === 'interface' || e.target.id === 'background-wrapper' || e.target.id === 'bg-overlay') {
            toggleZenMode();
        }
    });

    window.addEventListener('keydown', async (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        const shortcutDialog = document.getElementById('shortcut-dialog');
        if (shortcutDialog && shortcutDialog.open) return;

        const bangsModal = document.getElementById('bangs-modal');
        if (bangsModal && bangsModal.open) return;

        if (shortcutsModal && shortcutsModal.open) {
            if (e.key === '?' || (e.shiftKey && e.code === 'Slash')) {
                e.preventDefault();
                toggleShortcutsModal(false);
            }
            return;
        }

        const activeEl = document.activeElement;
        const activeTag = activeEl ? activeEl.tagName.toLowerCase() : '';
        const isInputFocused = activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || Boolean(activeEl && activeEl.isContentEditable);
        const isInteractiveFocused = activeTag === 'button' || activeTag === 'a' || activeEl?.getAttribute('role') === 'button';

        const code = e.code;
        const key = e.key ? e.key.toLowerCase() : '';
        const domWhDrawer = document.getElementById('wallhaven-preview-drawer');
        const domSettings = document.getElementById('settings');
        const searchInput = document.getElementById('searchbar');
        const weatherCard = document.getElementById('weather-card');

        if (key === 'escape' || code === 'Escape') {
            if (weatherCard && weatherCard.classList.contains('show')) {
                return;
            }
            if (document.body.classList.contains('zen-mode')) {
                toggleZenMode();
                return;
            }
            if (domWhDrawer && domWhDrawer.classList.contains('shown')) {
                toggleWhDrawer(false);
                return;
            }
            if (domSettings && domSettings.classList.contains('shown')) {
                toggleSettings(false);
                return;
            }
            return;
        }

        if (isInputFocused) return;

        if (e.key === '?' || (e.shiftKey && code === 'Slash')) {
            e.preventDefault();
            toggleShortcutsModal();
            return;
        }

        if (code === 'KeyW' || key === 'w' || key === 'ц') {
            e.preventDefault();
            toggleWhDrawer();
            return;
        }

        if (!e.shiftKey && (code === 'Slash' || key === '/' || key === '.')) {
            e.preventDefault();
            if (searchInput) searchInput.focus();
            return;
        }

        if (!isInteractiveFocused && (code === 'Space' || key === ' ')) {
            e.preventDefault();
            if (searchInput) searchInput.focus();
            return;
        }

        if (code === 'KeyM' || key === 'm' || key === 'ь') {
            e.preventDefault();
            const newType = state.settings.bgType === 'wallhaven' ? 'local' : 'wallhaven';
            state.activeDrawerTab = newType;
            await updateSetting('bgType', newType, () => loadBackground(false, false));
            syncPreviewWithActiveWallpaper(null, true);
            showToast(`Mode: ${newType === 'wallhaven' ? 'Wallhaven' : 'Local files'}`);
            return;
        }

        if (code === 'KeyH' || key === 'h' || key === 'р' || code === 'KeyZ' || key === 'z' || key === 'я') {
            e.preventDefault();
            toggleZenMode();
            return;
        }

        if (code === 'KeyO' || key === 'o' || key === 'щ' || code === 'Comma' || key === ',') {
            e.preventDefault();
            toggleSettings();
            return;
        }

        if (code === 'KeyN' || key === 'n' || key === 'т' || code === 'ArrowRight' || key === 'arrowright') {
            e.preventDefault();
            await switchToNextWallpaper();
            return;
        }

        if (code === 'KeyP' || key === 'p' || key === 'з' || code === 'ArrowLeft' || key === 'arrowleft') {
            e.preventDefault();
            await switchToPrevWallpaper();
            return;
        }

        if (code === 'KeyS' || key === 's' || key === 'ы') {
            e.preventDefault();
            if (state.settings.bgType === 'wallhaven') {
                await saveCurrentWallhaven();
            } else {
                showToast("Already using Local wallpaper");
            }
            return;
        }
    });
}
