import state, { emit, on } from './state.js';
import { storage, saveSnapshot } from './storage.js';
import { syncClockInterval } from './clock.js';
import { updateWeather } from './weather.js';
import { loadBackground, preCalculateNextBackground, switchToNextWallpaper } from './background.js';
import { resetWallhavenSession } from './wallhaven.js';
import { syncPreviewWithActiveWallpaper, toggleWhDrawer, renderLocalPreviews, renderWallhavenPreviews } from './drawer.js';
import { applyShortcutsLayout, renderShortcuts } from './shortcuts.js';
import { handleFocusTrap } from './utils.js';

import { updateSliderFill, updateBadge, updateWallhavenColorUI } from './settings-wallhaven-colors.js';

import { applySettingsToDOM } from './settings-dom.js';

export const updateSetting = async (key, val, triggerFunc) => { 
    state.settings[key] = val; 
    await storage.setSettings(state.settings); 
    applySettingsToDOM(); 
    if (key === 'font') localStorage.setItem('nova_font_cache', val);
    if (key === 'weatherEnabled') localStorage.setItem('nova_weather_enabled', val);
    if (key === 'timeEnabled') localStorage.setItem('nova_time_enabled', val);
    if (key === 'dateEnabled') localStorage.setItem('nova_date_enabled', val);
    if (key === 'greetingsEnabled') localStorage.setItem('nova_greetings_enabled', val);
    if (key === 'searchAutoColor') localStorage.setItem('nova_search_auto', val);
    if (triggerFunc) triggerFunc();
    preCalculateNextBackground(); 
};

export const toggleSettings = (forceState, focus = true) => {
    const domSettings = document.getElementById('settings');
    const domSettingsToggleBtn = document.getElementById('settings-toggle-btn');
    const domInterface = document.getElementById('interface');
    if (!domSettings || !domSettingsToggleBtn || !domInterface) return;
    
    const stateVal = forceState !== undefined ? forceState : !domSettings.classList.contains('shown');
    domSettings.classList.toggle('shown', stateVal);
    domInterface.classList.toggle('pushed', stateVal);
    domSettingsToggleBtn.classList.toggle('active', stateVal);
    domSettingsToggleBtn.setAttribute('aria-expanded', stateVal ? 'true' : 'false');
    domSettings.setAttribute('aria-hidden', stateVal ? 'false' : 'true');
    document.body.classList.toggle('settings-open', stateVal);
    localStorage.setItem('nova_settings_open', stateVal ? '1' : '0');
    saveSnapshot();

    if (focus) {
        if (stateVal) {
            const closeBtn = document.getElementById('close-settings-btn');
            if (closeBtn) closeBtn.focus();
        } else {
            domSettingsToggleBtn.focus();
        }
    }
};

export { applySettingsToDOM };

export function initSettingsUI() {
    on('color:update', () => updateWallhavenColorUI());
    on('settings:dom_sync', () => applySettingsToDOM());

    const sliderMap = { 
        'i_blur': 'bgBlur', 
        'i_search_blur': 'searchBlur', 
        'i_brightness': 'bgBrightness', 
        'i_fade': 'bgFade', 
        'i_search_opacity': 'searchBgOpacity',
        'i_search_width': 'searchWidth', 
        'i_search_font': 'searchFontSize',
        'i_clock_size': 'clockSize', 
        'i_date_size': 'dateSize', 
        'i_greeting_size': 'greetingSize', 
        'i_weather_size': 'weatherSize'
    };

    Object.keys(sliderMap).forEach(id => {
        const slider = document.getElementById(id);
        if (slider) {
            slider.addEventListener('input', e => {
                updateSliderFill(e.target);
                const val = parseInt(e.target.value);
                updateSetting(sliderMap[e.target.id], val);
            });
        }
    });

    const inputFont = document.getElementById('i_font');
    if (inputFont) inputFont.addEventListener('change', e => updateSetting('font', e.target.value));

    const inputTextColor = document.getElementById('i_text_color');
    if (inputTextColor) inputTextColor.addEventListener('input', e => updateSetting('textColor', e.target.value));

    const inputEngine = document.getElementById('i_engine');
    if (inputEngine) inputEngine.addEventListener('change', e => updateSetting('engine', e.target.value));
    
    const inputSearchAuto = document.getElementById('i_search_auto_color');
    if (inputSearchAuto) {
        inputSearchAuto.addEventListener('change', e => {
            updateSetting('searchAutoColor', e.target.checked);
            if (e.target.checked) loadBackground(false, false); 
        });
    }

    const inputSearchColor = document.getElementById('i_search_bg_color');
    if (inputSearchColor) inputSearchColor.addEventListener('input', e => updateSetting('searchBgColor', e.target.value));

    const inputShortcuts = document.getElementById('i_shortcuts_enable');
    if (inputShortcuts) {
        inputShortcuts.addEventListener('change', e => {
            const enabled = e.target.checked;
            updateSetting('shortcutsEnabled', enabled);
            const shortcutsBar = document.getElementById('shortcuts-bar');
            if (shortcutsBar) shortcutsBar.classList.toggle('hidden', !enabled);
            const posWrap = document.getElementById('shortcuts-position-wrapper');
            const sizeWrap = document.getElementById('shortcuts-size-wrapper');
            if (posWrap) posWrap.classList.toggle('hidden', !enabled);
            if (sizeWrap) sizeWrap.classList.toggle('hidden', !enabled);
            applyShortcutsLayout();
        });
    }

    const inputShortcutsPos = document.getElementById('i_shortcuts_position');
    if (inputShortcutsPos) {
        inputShortcutsPos.addEventListener('change', e => {
            updateSetting('shortcutsPosition', e.target.value);
            applyShortcutsLayout();
        });
    }

    const inputShortcutsSize = document.getElementById('i_shortcuts_size');
    if (inputShortcutsSize) {
        inputShortcutsSize.addEventListener('change', e => {
            updateSetting('shortcutsSize', e.target.value);
            applyShortcutsLayout();
        });
    }

    const inputBgType = document.getElementById('i_bg_type');
    if (inputBgType) {
        inputBgType.addEventListener('change', async (e) => {
            const val = e.target.value;
            state.activeDrawerTab = val;
            await updateSetting('bgType', val, () => loadBackground(false, false));
            await syncPreviewWithActiveWallpaper(null, true);
        });
    }

    const inputBgFreq = document.getElementById('i_bg_frequency');
    if (inputBgFreq) inputBgFreq.addEventListener('change', e => updateSetting('bgFrequency', e.target.value));

    const inputLocalOrder = document.getElementById('i_local_order');
    if (inputLocalOrder) inputLocalOrder.addEventListener('change', e => updateSetting('localOrder', e.target.value));

    const inputWhMode = document.getElementById('i_wallhaven_mode');
    if (inputWhMode) {
        inputWhMode.addEventListener('change', e => { 
            resetWallhavenSession(); 
            updateSetting('wallhavenMode', e.target.value, () => loadBackground(true, false)); 
        });
    }

    const inputWhTopRange = document.getElementById('i_wallhaven_toprange');
    if (inputWhTopRange) {
        inputWhTopRange.addEventListener('change', e => { 
            resetWallhavenSession(); 
            updateSetting('wallhavenTopRange', e.target.value, () => loadBackground(true, false)); 
        });
    }

    const inputWhRes = document.getElementById('i_wallhaven_resolution');
    if (inputWhRes) {
        inputWhRes.addEventListener('change', e => { 
            resetWallhavenSession(); 
            updateSetting('wallhavenResolution', e.target.value, () => loadBackground(true, false)); 
        });
    }

    const inputWhResMode = document.getElementById('i_wallhaven_resolution_mode');
    if (inputWhResMode) {
        inputWhResMode.addEventListener('change', e => { 
            resetWallhavenSession(); 
            updateSetting('wallhavenResolutionMode', e.target.value, () => loadBackground(true, false)); 
        });
    }

    const inputWhRatio = document.getElementById('i_wallhaven_ratio');
    if (inputWhRatio) {
        inputWhRatio.addEventListener('change', e => { 
            resetWallhavenSession(); 
            updateSetting('wallhavenRatio', e.target.value, () => loadBackground(true, false)); 
        });
    }
    
    const inputWh = document.getElementById('i_wallhaven');
    const applyTag = () => {
        if (!inputWh) return;
        resetWallhavenSession();
        updateSetting('wallhavenQuery', inputWh.value, () => loadBackground(true, false));
    };
    const btnApplyWh = document.getElementById('b_apply_wallhaven');
    if (btnApplyWh) btnApplyWh.addEventListener('click', applyTag);
    if (inputWh) inputWh.addEventListener('keydown', (e) => { 
        if (e.key === 'Enter') { 
            e.preventDefault(); 
            if (e.isComposing || e.keyCode === 229) return;
            applyTag(); 
        } 
    });

    const timeEnable = document.getElementById('i_time_enable');
    if (timeEnable) timeEnable.addEventListener('change', e => updateSetting('timeEnabled', e.target.checked));

    const time12h = document.getElementById('i_time_12h');
    if (time12h) time12h.addEventListener('change', e => updateSetting('time12h', e.target.checked));

    const timeSec = document.getElementById('i_time_seconds');
    if (timeSec) timeSec.addEventListener('change', e => updateSetting('timeSeconds', e.target.checked, syncClockInterval));

    const dateEnable = document.getElementById('i_date_enable');
    if (dateEnable) dateEnable.addEventListener('change', e => updateSetting('dateEnabled', e.target.checked));

    const weatherEnable = document.getElementById('i_weather_enable');
    if (weatherEnable) weatherEnable.addEventListener('change', e => updateSetting('weatherEnabled', e.target.checked, () => updateWeather(true)));

    const weatherUnit = document.getElementById('i_weather_unit');
    if (weatherUnit) weatherUnit.addEventListener('change', e => updateSetting('weatherUnit', e.target.value, () => updateWeather(true)));

    const weatherProvider = document.getElementById('i_weather_provider');
    if (weatherProvider) weatherProvider.addEventListener('change', e => updateSetting('weatherProvider', e.target.value, () => updateWeather(true)));

    on('weather:setProvider', (provider) => {
        if (weatherProvider) weatherProvider.value = provider;
        updateSetting('weatherProvider', provider, () => updateWeather(true));
    });

    const greetingsEnable = document.getElementById('i_greetings_enable');
    if (greetingsEnable) greetingsEnable.addEventListener('change', e => updateSetting('greetingsEnabled', e.target.checked));
    
    const weatherCity = document.getElementById('i_weather_city');
    const applyCity = () => {
        if (!weatherCity) return;
        updateSetting('weatherCity', weatherCity.value, () => updateWeather(true));
    };
    const btnApplyCity = document.getElementById('b_apply_city');
    if (btnApplyCity) btnApplyCity.addEventListener('click', applyCity);
    if (weatherCity) weatherCity.addEventListener('keydown', (e) => { 
        if (e.key === 'Enter') { 
            e.preventDefault(); 
            if (e.isComposing || e.keyCode === 229) return;
            applyCity(); 
        } 
    });

    const btnRefreshBg = document.getElementById('b_refresh_bg');
    if (btnRefreshBg) btnRefreshBg.addEventListener('click', () => switchToNextWallpaper());
    const btnNextWh = document.getElementById('b_next_wh');
    if (btnNextWh) btnNextWh.addEventListener('click', () => switchToNextWallpaper());

    const domSettingsToggleBtn = document.getElementById('settings-toggle-btn');
    if (domSettingsToggleBtn) {
        domSettingsToggleBtn.addEventListener('click', (e) => { 
            e.stopPropagation(); 
            toggleSettings(); 
        });
    }

    const btnCloseSettings = document.getElementById('close-settings-btn');
    if (btnCloseSettings) {
        btnCloseSettings.addEventListener('click', () => toggleSettings(false));
    }

    document.addEventListener('keydown', (e) => {
        const panel = document.getElementById('settings');
        if (panel?.classList.contains('shown')) handleFocusTrap(e, panel);
    });

    document.addEventListener('click', (e) => {
        const domSettings = document.getElementById('settings');
        const domWhDrawer = document.getElementById('wallhaven-preview-drawer');
        const showSettingsBtn = document.getElementById('show-settings');
        const inSettings = (domSettings && domSettings.contains(e.target)) || (showSettingsBtn && showSettingsBtn.contains(e.target));
        const inDrawer = domWhDrawer && domWhDrawer.contains(e.target);
        if (!inSettings && !inDrawer && domSettings && domSettings.classList.contains('shown')) {
            toggleSettings(false);
        }
        if (!inSettings && !inDrawer && domWhDrawer && domWhDrawer.classList.contains('shown')) {
            toggleWhDrawer(false);
        }
    });
}
