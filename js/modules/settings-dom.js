import state from './state.js';
import { applyPalette } from './utils.js';
import { updateClockAndDate } from './clock.js';
import { applyShortcutsLayout } from './shortcuts.js';
import { updateSliderFill, updateBadge, updateWallhavenColorUI } from './settings-wallhaven-colors.js';

export function applySettingsToDOM() {
    const settings = state.settings;
    const rootStyle = state.rootStyle;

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

    const inputFont = document.getElementById('i_font');
    const inputTextColor = document.getElementById('i_text_color');
    const inputEngine = document.getElementById('i_engine');
    const inputBgType = document.getElementById('i_bg_type');
    const inputBgFrequency = document.getElementById('i_bg_frequency');
    const inputLocalOrder = document.getElementById('i_local_order');
    const inputWhMode = document.getElementById('i_wallhaven_mode');
    const inputWhTopRange = document.getElementById('i_wallhaven_toprange');
    const inputWh = document.getElementById('i_wallhaven');
    const inputWhRes = document.getElementById('i_wallhaven_resolution');
    const inputWhResMode = document.getElementById('i_wallhaven_resolution_mode');
    const inputWhRatio = document.getElementById('i_wallhaven_ratio');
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
    if (inputWhMode) inputWhMode.value = settings.wallhavenMode;
    if (inputWhTopRange) inputWhTopRange.value = settings.wallhavenTopRange;
    if (inputWh) inputWh.value = settings.wallhavenQuery;
    if (inputWhRes) inputWhRes.value = settings.wallhavenResolution;
    if (inputWhResMode) inputWhResMode.value = settings.wallhavenResolutionMode;
    if (inputWhRatio) inputWhRatio.value = settings.wallhavenRatio;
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

    if (timeEnable) timeEnable.checked = settings.timeEnabled;
    if (time12h) time12h.checked = settings.time12h;
    if (timeSec) timeSec.checked = settings.timeSeconds;
    if (dateEnable) dateEnable.checked = settings.dateEnabled;
    if (weatherEnable) weatherEnable.checked = settings.weatherEnabled;
    if (weatherCity) weatherCity.value = settings.weatherCity;
    if (weatherUnit) weatherUnit.value = settings.weatherUnit;
    if (weatherProvider) weatherProvider.value = settings.weatherProvider || 'auto';
    if (greetingsEnable) greetingsEnable.checked = settings.greetingsEnabled;

    const elWhOptions = document.getElementById('wallhaven-options');
    if (elWhOptions) elWhOptions.classList.toggle('hidden', settings.bgType !== 'wallhaven');
    const elWhQueryWrap = document.getElementById('wallhaven-query-wrapper');
    if (elWhQueryWrap) elWhQueryWrap.classList.toggle('hidden', settings.wallhavenMode !== 'search');
    const elWhTopRangeWrap = document.getElementById('wallhaven-top-range-wrapper');
    if (elWhTopRangeWrap) elWhTopRangeWrap.classList.toggle('hidden', settings.wallhavenMode !== 'top');
    const elWhResModeWrap = document.getElementById('wallhaven-res-mode-wrapper');
    if (elWhResModeWrap) elWhResModeWrap.classList.toggle('hidden', !settings.wallhavenResolution);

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

    const opts = {
        hour: '2-digit',
        minute: '2-digit',
        second: settings.timeSeconds ? '2-digit' : undefined,
        hour12: settings.time12h
    };
    localStorage.setItem('nova_time_opts', JSON.stringify(opts));

    updateClockAndDate();
}
