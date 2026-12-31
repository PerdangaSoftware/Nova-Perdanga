import state, { defaultSettings, on } from './state.js';
import { storage, saveSnapshot } from './storage.js';
import { updateClockAndDate } from './clock.js';
import { updateWeather } from './weather.js';
import { loadBackground, preCalculateNextBackground, switchToNextWallpaper } from './background.js';
import { syncPreviewWithActiveWallpaper, toggleWhDrawer, reloadWallhavenCatalog } from './drawer.js';
import { applyShortcutsLayout, renderShortcuts } from './shortcuts.js';
import { applyPalette, showToast } from './utils.js';
import {
    BUILTIN_BANGS,
    normalizeBangKey,
    normalizeBangUrl,
    normalizeBangSearchTemplate
} from './search.js';

export const wallhavenColors = [
    '660000', '990000', 'cc0000', 'cc3333', 'ea4c88', '993399',
    '663399', '333399', '0066cc', '0099cc', '66cccc', '77cc33',
    '669900', '336600', '666600', '999900', 'cccc33', 'ffff00',
    'ffcc33', 'ff9900', 'ff6600', 'cc6633', '996633', '663300',
    '000000', '999999', 'cccccc', 'ffffff', '424153', ''
];

export function updateSliderFill(slider) {
    if (!slider) return;
    const val = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
    slider.style.setProperty('--slider-fill', `${val}%`);
    slider.style.background = `linear-gradient(to right, #14b8a6 0%, #14b8a6 ${val}%, rgba(255, 255, 255, 0.12) ${val}%, rgba(255, 255, 255, 0.12) 100%)`;
}

export function updateBadge(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

export function initWallhavenColorGrid() {
    const grid = document.getElementById('wallhaven-color-grid');
    if (!grid) return;
    const buttons = wallhavenColors.map(hex => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wh-color-item' + (hex === '' ? ' wh-color-none' : '');
        if (hex) {
            btn.style.backgroundColor = '#' + hex;
            btn.title = '#' + hex;
        } else {
            btn.title = 'Any Color';
        }
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const newColor = (state.settings.wallhavenColor === hex) ? '' : hex;
            state.settings.wallhavenColor = newColor;
            updateWallhavenColorUI();
            await reloadWallhavenCatalog({ save: true });
            if (state.settings.bgType === 'wallhaven') {
                loadBackground(true, false);
            }
        });
        return btn;
    });
    grid.replaceChildren(...buttons);
}

export function updateWallhavenColorUI() {
    const badge = document.getElementById('v_wallhaven_color');
    if (badge) {
        const colorHex = (typeof state.settings.wallhavenColor === 'string' && /^[0-9a-fA-F]{6}$/.test(state.settings.wallhavenColor))
            ? state.settings.wallhavenColor
            : '';
        if (colorHex) {
            const dot = document.createElement('span');
            dot.className = 'badge-color-dot';
            dot.style.background = `#${colorHex}`;
            badge.replaceChildren(dot, document.createTextNode(`#${colorHex}`));
        } else {
            badge.textContent = 'Any';
        }
    }
    const grid = document.getElementById('wallhaven-color-grid');
    if (!grid) return;
    const buttons = grid.querySelectorAll('.wh-color-item');
    buttons.forEach((btn, index) => {
        const hex = wallhavenColors[index];
        const isSelected = (state.settings.wallhavenColor === hex) || (!state.settings.wallhavenColor && hex === '');
        btn.classList.toggle('selected', isSelected);
    });
}

export function applySettingsToDOM() {
    const settings = state.settings;
    const rootStyle = state.rootStyle;
    const inputFont = document.getElementById('i_font');

    if (inputFont) {
        const hasOption = Array.from(inputFont.options).some(opt => opt.value === settings.font);
        if (!hasOption) {
            settings.font = "'Onest', sans-serif";
            storage.setSettings(state.settings);
        }
    }

    if (typeof window.loadNovaFont === 'function') {
        window.loadNovaFont(settings.font);
    }

    const versionBadge = document.getElementById('v_app_version');
    if (versionBadge && typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getManifest === 'function') {
        const version = chrome.runtime.getManifest().version;
        if (version) versionBadge.textContent = `v${version}`;
    }

    rootStyle.setProperty('--font-family', settings.font);
    rootStyle.setProperty('--text-color', settings.textColor);
    rootStyle.setProperty('--bg-blur', `${settings.bgBlur}px`);
    rootStyle.setProperty('--search-blur', `${settings.searchBlur}px`);
    rootStyle.setProperty('--bg-brightness', settings.bgBrightness / 100);
    rootStyle.setProperty('--bg-fade', `${settings.bgFade}ms`);

    rootStyle.setProperty('--search-width', `${settings.searchWidth}px`);
    rootStyle.setProperty('--search-font-size', `${settings.searchFontSize / 10}rem`);
    rootStyle.setProperty('--clock-size', `${settings.clockSize / 10}rem`);
    rootStyle.setProperty('--date-size', `${settings.dateSize / 10}rem`);
    rootStyle.setProperty('--greeting-size', `${settings.greetingSize / 10}rem`);
    rootStyle.setProperty('--weather-size', `${settings.weatherSize / 10}rem`);

    if (!settings.searchAutoColor) {
        const hex = settings.searchBgColor || "#ffffff";
        let r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
        if (!isNaN(r)) { 
            applyPalette({ r, g, b });
        }
    }
    
    rootStyle.setProperty('--search-bg-opacity', settings.searchBgOpacity / 100);

    const inputTextColor = document.getElementById('i_text_color');
    const inputEngine = document.getElementById('i_engine');
    const inputBgType = document.getElementById('i_bg_type');
    const inputBgFrequency = document.getElementById('i_bg_frequency');
    const inputLocalOrder = document.getElementById('i_local_order');
    const inputSearchAuto = document.getElementById('i_search_auto_color');
    const inputSearchColor = document.getElementById('i_search_bg_color');

    if (inputFont) inputFont.value = settings.font;
    if (inputTextColor) inputTextColor.value = settings.textColor;
    if (inputEngine) {
        if (!['google', 'ddg', 'brave', 'startpage', 'qwant'].includes(settings.engine)) settings.engine = 'google';
        inputEngine.value = settings.engine;
    }
    if (inputBgType) inputBgType.value = settings.bgType;
    if (inputBgFrequency) inputBgFrequency.value = settings.bgFrequency;
    if (inputLocalOrder) inputLocalOrder.value = settings.localOrder || 'sequential';
    updateWallhavenColorUI();

    const hubTitle = document.getElementById('v_hub_launcher_title');
    if (hubTitle) {
        hubTitle.textContent = (settings.bgType === 'local') ? 'Browse Local Files' : 'Browse Wallhaven';
    }
    
    if (inputSearchAuto) inputSearchAuto.checked = settings.searchAutoColor;
    if (inputSearchColor) inputSearchColor.value = settings.searchBgColor;
    
    const sliderMap = [
        ['i_blur', 'bgBlur', 'v_blur', 'px'],
        ['i_search_blur', 'searchBlur', 'v_search_blur', 'px'],
        ['i_search_opacity', 'searchBgOpacity', 'v_search_opacity', '%'],
        ['i_brightness', 'bgBrightness', 'v_brightness', '%'],
        ['i_fade', 'bgFade', 'v_fade', 'ms'],
        ['i_search_width', 'searchWidth', 'v_search_width', 'px'],
        ['i_search_font', 'searchFontSize', 'v_search_font', 'rem', 10],
        ['i_clock_size', 'clockSize', 'v_clock_size', 'rem', 10],
        ['i_date_size', 'dateSize', 'v_date_size', 'rem', 10],
        ['i_greeting_size', 'greetingSize', 'v_greeting_size', 'rem', 10],
        ['i_weather_size', 'weatherSize', 'v_weather_size', 'rem', 10]
    ];

    sliderMap.forEach(([elemId, settingKey, badgeId, unit, divisor]) => {
        const input = document.getElementById(elemId);
        if (input) {
            input.value = settings[settingKey];
            updateSliderFill(input);
            const displayVal = divisor ? (settings[settingKey] / divisor).toFixed(1) : settings[settingKey];
            updateBadge(badgeId, `${displayVal}${unit}`);
        }
    });

    const timeEnable = document.getElementById('i_time_enable');
    const time12h = document.getElementById('i_time_12h');
    const timeSec = document.getElementById('i_time_seconds');
    const dateEnable = document.getElementById('i_date_enable');
    const weatherEnable = document.getElementById('i_weather_enable');
    const weatherCity = document.getElementById('i_weather_city');
    const weatherUnit = document.getElementById('i_weather_unit');
    const weatherProvider = document.getElementById('i_weather_provider');
    const greetingsEnable = document.getElementById('i_greetings_enable');
    const greetingName = document.getElementById('i_greeting_name');

    if (timeEnable) timeEnable.checked = settings.timeEnabled;
    if (time12h) time12h.checked = settings.time12h;
    if (timeSec) timeSec.checked = settings.timeSeconds;
    if (dateEnable) dateEnable.checked = settings.dateEnabled;
    if (weatherEnable) weatherEnable.checked = settings.weatherEnabled;
    if (weatherCity && document.activeElement !== weatherCity) weatherCity.value = settings.weatherCity;
    if (weatherUnit) weatherUnit.value = settings.weatherUnit;
    if (weatherProvider) weatherProvider.value = settings.weatherProvider || 'auto';
    if (greetingsEnable) greetingsEnable.checked = settings.greetingsEnabled;
    if (greetingName && document.activeElement !== greetingName) greetingName.value = settings.greetingName || '';

    const localOrderWrap = document.getElementById('local-order-wrapper');
    if (localOrderWrap) localOrderWrap.classList.toggle('hidden', settings.bgType !== 'local');
    
    const inputShortcuts = document.getElementById('i_shortcuts_enable');
    if (inputShortcuts) inputShortcuts.checked = Boolean(settings.shortcutsEnabled);
    const shortcutsBar = document.getElementById('shortcuts-bar');
    if (shortcutsBar) shortcutsBar.classList.toggle('hidden', !settings.shortcutsEnabled);

    const inputShortcutsPos = document.getElementById('i_shortcuts_position');
    if (inputShortcutsPos) inputShortcutsPos.value = settings.shortcutsPosition || 'bottom';
    const inputShortcutsSize = document.getElementById('i_shortcuts_size');
    if (inputShortcutsSize) inputShortcutsSize.value = settings.shortcutsSize || 'medium';

    const posWrap = document.getElementById('shortcuts-position-wrapper');
    const sizeWrap = document.getElementById('shortcuts-size-wrapper');
    const scEnabled = Boolean(settings.shortcutsEnabled);
    if (posWrap) posWrap.classList.toggle('hidden', !scEnabled);
    if (sizeWrap) sizeWrap.classList.toggle('hidden', !scEnabled);
    applyShortcutsLayout();

    const manualColorWrap = document.getElementById('manual-color-wrapper');
    if (manualColorWrap) manualColorWrap.classList.toggle('hidden', settings.searchAutoColor);

    updateClockAndDate();
}

const BG_RECALC_KEYS = new Set([
    'bgType', 'bgFrequency', 'localOrder', 'searchAutoColor',
    'wallhavenMode', 'wallhavenTopRange', 'wallhavenQuery',
    'wallhavenResolution', 'wallhavenResolutionMode', 'wallhavenRatio', 'wallhavenColor'
]);

const VISUAL_SLIDER_CONFIG = {
    bgBlur: { cssVar: '--bg-blur', badgeId: 'v_blur', formatCss: v => `${v}px`, formatBadge: v => `${v}px` },
    searchBlur: { cssVar: '--search-blur', badgeId: 'v_search_blur', formatCss: v => `${v}px`, formatBadge: v => `${v}px` },
    bgBrightness: { cssVar: '--bg-brightness', badgeId: 'v_brightness', formatCss: v => `${v / 100}`, formatBadge: v => `${v}%` },
    bgFade: { cssVar: '--bg-fade', badgeId: 'v_fade', formatCss: v => `${v}ms`, formatBadge: v => `${v}ms` },
    searchBgOpacity: { cssVar: '--search-bg-opacity', badgeId: 'v_search_opacity', formatCss: v => `${v / 100}`, formatBadge: v => `${v}%` },
    searchWidth: { cssVar: '--search-width', badgeId: 'v_search_width', formatCss: v => `${v}px`, formatBadge: v => `${v}px` },
    searchFontSize: { cssVar: '--search-font-size', badgeId: 'v_search_font', formatCss: v => `${v / 10}rem`, formatBadge: v => `${(v / 10).toFixed(1)}rem` },
    clockSize: { cssVar: '--clock-size', badgeId: 'v_clock_size', formatCss: v => `${v / 10}rem`, formatBadge: v => `${(v / 10).toFixed(1)}rem` },
    dateSize: { cssVar: '--date-size', badgeId: 'v_date_size', formatCss: v => `${v / 10}rem`, formatBadge: v => `${(v / 10).toFixed(1)}rem` },
    greetingSize: { cssVar: '--greeting-size', badgeId: 'v_greeting_size', formatCss: v => `${v / 10}rem`, formatBadge: v => `${(v / 10).toFixed(1)}rem` },
    weatherSize: { cssVar: '--weather-size', badgeId: 'v_weather_size', formatCss: v => `${v / 10}rem`, formatBadge: v => `${(v / 10).toFixed(1)}rem` }
};

let persistDebounceTimer = null;

function scheduleSettingsPersist(delay = 200) {
    if (persistDebounceTimer) clearTimeout(persistDebounceTimer);
    persistDebounceTimer = setTimeout(() => {
        persistDebounceTimer = null;
        storage.setSettings(state.settings);
    }, delay);
}

function flushSettingsPersist() {
    if (persistDebounceTimer) {
        clearTimeout(persistDebounceTimer);
        persistDebounceTimer = null;
    }
    storage.setSettings(state.settings);
}

export const updateSetting = async (key, val, triggerFunc) => {
    if (persistDebounceTimer) {
        clearTimeout(persistDebounceTimer);
        persistDebounceTimer = null;
    }
    state.settings[key] = val;
    await storage.setSettings(state.settings);
    applySettingsToDOM();
    if (triggerFunc) triggerFunc();
    if (BG_RECALC_KEYS.has(key)) {
        preCalculateNextBackground();
    }
};

export const toggleSettings = (forceState) => {
    const domSettings = document.getElementById('settings');
    const domSettingsToggleBtn = document.getElementById('settings-toggle-btn');
    const domInterface = document.getElementById('interface');
    if (!domSettings || !domSettingsToggleBtn || !domInterface) return;
    
    const stateVal = forceState !== undefined ? forceState : !domSettings.classList.contains('shown');
    domSettings.classList.toggle('shown', stateVal);
    domInterface.classList.toggle('pushed', stateVal);
    domSettingsToggleBtn.classList.toggle('active', stateVal);
    domSettingsToggleBtn.setAttribute('aria-expanded', String(stateVal));
    document.body.classList.toggle('settings-open', stateVal);
    localStorage.setItem('nova_settings_open', stateVal ? '1' : '0');
    saveSnapshot();
};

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
            const key = sliderMap[id];
            const cfg = VISUAL_SLIDER_CONFIG[key];
            slider.addEventListener('input', e => {
                updateSliderFill(e.target);
                const val = parseInt(e.target.value, 10);
                state.settings[key] = val;
                if (cfg) {
                    state.rootStyle.setProperty(cfg.cssVar, cfg.formatCss(val));
                    updateBadge(cfg.badgeId, cfg.formatBadge(val));
                }
                scheduleSettingsPersist();
            });
            slider.addEventListener('change', () => {
                flushSettingsPersist();
            });
        }
    });

    const inputFont = document.getElementById('i_font');
    if (inputFont) inputFont.addEventListener('change', e => updateSetting('font', e.target.value));

    const inputTextColor = document.getElementById('i_text_color');
    if (inputTextColor) {
        inputTextColor.addEventListener('input', e => {
            const val = e.target.value;
            state.settings.textColor = val;
            state.rootStyle.setProperty('--text-color', val);
            scheduleSettingsPersist();
        });
        inputTextColor.addEventListener('change', () => flushSettingsPersist());
    }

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
    if (inputSearchColor) {
        inputSearchColor.addEventListener('input', e => {
            const hex = e.target.value;
            state.settings.searchBgColor = hex;
            if (!state.settings.searchAutoColor && /^#[0-9a-fA-F]{6}$/.test(hex)) {
                const r = parseInt(hex.slice(1, 3), 16);
                const g = parseInt(hex.slice(3, 5), 16);
                const b = parseInt(hex.slice(5, 7), 16);
                if (!isNaN(r)) applyPalette({ r, g, b });
            }
            scheduleSettingsPersist();
        });
        inputSearchColor.addEventListener('change', () => flushSettingsPersist());
    }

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

    const timeEnable = document.getElementById('i_time_enable');
    if (timeEnable) timeEnable.addEventListener('change', e => updateSetting('timeEnabled', e.target.checked));

    const time12h = document.getElementById('i_time_12h');
    if (time12h) time12h.addEventListener('change', e => updateSetting('time12h', e.target.checked));

    const timeSec = document.getElementById('i_time_seconds');
    if (timeSec) timeSec.addEventListener('change', e => updateSetting('timeSeconds', e.target.checked));

    const dateEnable = document.getElementById('i_date_enable');
    if (dateEnable) dateEnable.addEventListener('change', e => updateSetting('dateEnabled', e.target.checked));

    const weatherEnable = document.getElementById('i_weather_enable');
    if (weatherEnable) weatherEnable.addEventListener('change', e => updateSetting('weatherEnabled', e.target.checked, () => updateWeather(true)));

    const weatherUnit = document.getElementById('i_weather_unit');
    if (weatherUnit) weatherUnit.addEventListener('change', e => updateSetting('weatherUnit', e.target.value, () => updateWeather(true)));

    const weatherProvider = document.getElementById('i_weather_provider');
    if (weatherProvider) weatherProvider.addEventListener('change', e => updateSetting('weatherProvider', e.target.value, () => updateWeather(true)));

    on('weather:setProvider', (payload) => {
        const provider = typeof payload === 'string' ? payload : payload?.provider;
        const skipFetch = typeof payload === 'object' && Boolean(payload?.skipFetch);
        if (!provider) return;
        if (weatherProvider) weatherProvider.value = provider;
        updateSetting('weatherProvider', provider, skipFetch ? null : () => updateWeather(true));
    });

    const greetingsEnable = document.getElementById('i_greetings_enable');
    if (greetingsEnable) greetingsEnable.addEventListener('change', e => updateSetting('greetingsEnabled', e.target.checked));

    const greetingName = document.getElementById('i_greeting_name');
    if (greetingName) {
        greetingName.addEventListener('input', e => {
            state.settings.greetingName = e.target.value.trim().slice(0, 40);
            updateClockAndDate();
            scheduleSettingsPersist();
        });
        greetingName.addEventListener('change', () => flushSettingsPersist());
    }

    const bangsModal = document.getElementById('bangs-modal');
    const btnManageBangs = document.getElementById('b_manage_bangs');
    const btnCloseBangs = document.getElementById('close-bangs-btn');
    const bangAddForm = document.getElementById('bang-add-form');
    const bangsListEl = document.getElementById('bangs-manager-list');

    const createBangRow = ({ key, name, urlText, hasSearch, isHidden, actions }) => {
        const row = document.createElement('div');
        row.className = 'bang-manager-row' + (isHidden ? ' is-hidden' : '');

        const info = document.createElement('div');
        info.className = 'bang-manager-info';

        const kbdEl = document.createElement('kbd');
        kbdEl.textContent = key;

        const textWrap = document.createElement('div');
        textWrap.className = 'bang-manager-text';

        const titleLine = document.createElement('div');
        titleLine.className = 'bang-manager-title-line';

        const nameEl = document.createElement('span');
        nameEl.className = 'bang-manager-name';
        nameEl.textContent = name;
        titleLine.appendChild(nameEl);

        if (hasSearch) {
            const pill = document.createElement('span');
            pill.className = 'bang-search-pill';
            pill.textContent = 'Search';
            titleLine.appendChild(pill);
        }

        const urlEl = document.createElement('span');
        urlEl.className = 'bang-manager-url';
        urlEl.textContent = urlText;

        textWrap.append(titleLine, urlEl);
        info.append(kbdEl, textWrap);

        const actionsEl = document.createElement('div');
        actionsEl.className = 'bang-manager-actions';
        actions.forEach(btn => actionsEl.appendChild(btn));

        row.append(info, actionsEl);
        return row;
    };

    const renderBangsManager = () => {
        if (!bangsListEl) return;
        const customBangs = Array.isArray(state.settings.customBangs) ? state.settings.customBangs : [];
        const hiddenSet = new Set(Array.isArray(state.settings.hiddenBangs) ? state.settings.hiddenBangs : []);
        const frag = document.createDocumentFragment();

        if (customBangs.length > 0) {
            const customLabel = document.createElement('div');
            customLabel.className = 'bangs-section-label';
            customLabel.textContent = 'Custom';
            frag.appendChild(customLabel);

            customBangs.forEach((item, index) => {
                const editBtn = document.createElement('button');
                editBtn.type = 'button';
                editBtn.className = 'bang-row-btn';
                editBtn.textContent = 'Edit';
                editBtn.addEventListener('click', () => {
                    const keyInput = document.getElementById('i_bang_key');
                    const nameInput = document.getElementById('i_bang_name');
                    const urlInput = document.getElementById('i_bang_url');
                    const tplInput = document.getElementById('i_bang_search_tpl');
                    if (keyInput) keyInput.value = item.key;
                    if (nameInput) nameInput.value = item.name;
                    if (urlInput) urlInput.value = item.url;
                    if (tplInput) tplInput.value = item.searchUrl || '';
                    if (keyInput) keyInput.focus();
                });

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'bang-row-btn is-delete';
                delBtn.textContent = 'Delete';
                delBtn.addEventListener('click', async () => {
                    const next = [...customBangs];
                    next.splice(index, 1);
                    await updateSetting('customBangs', next);
                    renderBangsManager();
                });

                frag.appendChild(createBangRow({
                    key: item.key,
                    name: item.name,
                    urlText: item.searchUrl ? `${item.url} · ${item.searchUrl}` : item.url,
                    hasSearch: Boolean(item.searchUrl),
                    isHidden: false,
                    actions: [editBtn, delBtn]
                }));
            });
        }

        const builtinLabel = document.createElement('div');
        builtinLabel.className = 'bangs-section-label';
        builtinLabel.textContent = 'Built-in';
        frag.appendChild(builtinLabel);

        Object.values(BUILTIN_BANGS).forEach((bang) => {
            const isHidden = hiddenSet.has(bang.key);
            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'bang-row-btn' + (isHidden ? ' is-show' : '');
            toggleBtn.textContent = isHidden ? 'Show' : 'Hide';
            toggleBtn.addEventListener('click', async () => {
                const next = new Set(Array.isArray(state.settings.hiddenBangs) ? state.settings.hiddenBangs : []);
                if (next.has(bang.key)) next.delete(bang.key);
                else next.add(bang.key);
                await updateSetting('hiddenBangs', [...next]);
                renderBangsManager();
            });

            frag.appendChild(createBangRow({
                key: bang.key,
                name: bang.name,
                urlText: bang.desc,
                hasSearch: Boolean(bang.searchUrl),
                isHidden,
                actions: [toggleBtn]
            }));
        });

        bangsListEl.replaceChildren(frag);
    };

    if (btnManageBangs && bangsModal) {
        btnManageBangs.addEventListener('click', () => {
            renderBangsManager();
            if (!bangsModal.open) bangsModal.showModal();
        });
    }
    if (btnCloseBangs && bangsModal) {
        btnCloseBangs.addEventListener('click', () => {
            if (bangsModal.open) bangsModal.close();
        });
    }
    if (bangsModal) {
        bangsModal.addEventListener('click', (e) => {
            if (e.target === bangsModal) bangsModal.close();
        });
    }
    if (bangAddForm) {
        bangAddForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const keyInput = document.getElementById('i_bang_key');
            const nameInput = document.getElementById('i_bang_name');
            const urlInput = document.getElementById('i_bang_url');
            const tplInput = document.getElementById('i_bang_search_tpl');
            if (!keyInput || !nameInput || !urlInput) return;

            const key = normalizeBangKey(keyInput.value);
            const url = normalizeBangUrl(urlInput.value);
            const searchTplRaw = tplInput ? tplInput.value.trim() : '';
            const searchUrl = searchTplRaw ? normalizeBangSearchTemplate(searchTplRaw) : '';

            if (!key) {
                showToast('Invalid command (use letters/numbers, e.g. !gpt)');
                return;
            }
            if (!url) {
                showToast('Invalid URL');
                return;
            }
            if (searchTplRaw && !searchUrl) {
                showToast('Invalid search template URL');
                return;
            }

            const name = nameInput.value.trim().slice(0, 40) || key.slice(1).toUpperCase();
            const current = Array.isArray(state.settings.customBangs) ? [...state.settings.customBangs] : [];
            const existingIdx = current.findIndex(b => b.key === key);
            const entry = searchUrl ? { key, name, url, searchUrl } : { key, name, url };

            if (existingIdx !== -1) {
                current[existingIdx] = entry;
            } else {
                if (current.length >= 30) {
                    showToast('Maximum 30 custom bangs');
                    return;
                }
                current.unshift(entry);
            }

            await updateSetting('customBangs', current);
            bangAddForm.reset();
            renderBangsManager();
            showToast(`Bang ${key} saved`);
        });
    }

    const btnResetDefaults = document.getElementById('b_reset_defaults');
    if (btnResetDefaults) {
        btnResetDefaults.addEventListener('click', async () => {
            if (!window.confirm('Reset all settings to defaults? Local wallpapers will be kept.')) return;
            if (persistDebounceTimer) {
                clearTimeout(persistDebounceTimer);
                persistDebounceTimer = null;
            }
            state.settings = structuredClone(defaultSettings);
            state.activeDrawerTab = state.settings.bgType === 'local' ? 'local' : 'wallhaven';
            await storage.setSettings(state.settings);
            localStorage.removeItem('nova_weather_cache');
            localStorage.removeItem('nova_detailed_weather_cache_v6');
            localStorage.removeItem('nova_detailed_weather_cache_v7');
            applySettingsToDOM();
            renderShortcuts();
            updateWeather(true);
            loadBackground(false, false);
            if (bangsModal?.open) renderBangsManager();
            showToast('Settings reset to defaults');
        });
    }
    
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

    document.addEventListener('click', (e) => {
        if (e.target.closest('dialog')) return;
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