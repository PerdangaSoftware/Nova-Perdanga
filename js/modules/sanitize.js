const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const HEX6_RE = /^[0-9A-Fa-f]{6}$/;
const DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|gif|webp|avif|bmp);/i;

export function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (m) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[m]));
}

export function sanitizeHexColor(value, fallback = '#ffffff') {
    if (typeof value !== 'string') return fallback;
    const v = value.trim();
    if (HEX_COLOR_RE.test(v)) return v.toLowerCase();
    if (HEX6_RE.test(v)) return `#${v.toLowerCase()}`;
    return fallback;
}

export function sanitizeWallhavenColor(value) {
    if (typeof value !== 'string') return '';
    const v = value.trim().replace(/^#/, '');
    return HEX6_RE.test(v) ? v.toLowerCase() : '';
}

export function sanitizeHttpUrl(value, { allowEmpty = true } = {}) {
    if (typeof value !== 'string') return allowEmpty ? '' : null;
    const raw = value.trim();
    if (!raw) return allowEmpty ? '' : null;
    try {
        const u = new URL(raw);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return allowEmpty ? '' : null;
        return u.href;
    } catch {
        return allowEmpty ? '' : null;
    }
}

export function sanitizeShortcutUrl(value) {
    if (typeof value !== 'string') return '';
    let raw = value.trim();
    if (!raw) return '';
    if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
    return sanitizeHttpUrl(raw, { allowEmpty: true });
}

export function sanitizeDataImageUrl(value, maxLen = 500000) {
    if (typeof value !== 'string') return '';
    const v = value.trim();
    if (!v || v.length > maxLen) return '';
    return DATA_IMAGE_RE.test(v) ? v : '';
}

function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

function pickEnum(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
}

function sanitizeString(value, fallback = '', maxLen = 500) {
    if (typeof value !== 'string') return fallback;
    const v = value.trim();
    return v.length > maxLen ? v.slice(0, maxLen) : v;
}

function sanitizeStringArray(value, maxItems = 200, maxLen = 1000) {
    if (!Array.isArray(value)) return [];
    const out = [];
    for (const item of value) {
        if (typeof item !== 'string') continue;
        const v = item.trim();
        if (!v) continue;
        out.push(v.length > maxLen ? v.slice(0, maxLen) : v);
        if (out.length >= maxItems) break;
    }
    return out;
}

function sanitizeShortcuts(value, fallback) {
    const src = Array.isArray(value) ? value : fallback;
    const out = [];
    for (const item of src) {
        if (!item || typeof item !== 'object') continue;
        const url = sanitizeShortcutUrl(item.url);
        if (!url) continue;
        const title = sanitizeString(item.title, 'Site', 80) || 'Site';
        const id = sanitizeString(item.id, `s_${Date.now()}_${out.length}`, 80);
        const clean = { id, title, url };
        if (typeof item.customIcon === 'string' && item.customIcon) {
            const icon = item.customIcon.trim();
            if (icon.startsWith('preset:')) {
                const preset = icon.slice(7);
                if (/^[a-z0-9_-]{1,32}$/i.test(preset)) clean.customIcon = `preset:${preset}`;
            } else {
                const safeIcon = sanitizeHttpUrl(icon, { allowEmpty: true });
                if (safeIcon) clean.customIcon = safeIcon;
                else {
                    const safeData = sanitizeDataImageUrl(icon);
                    if (safeData) clean.customIcon = safeData;
                }
            }
        }
        out.push(clean);
        if (out.length >= 8) break;
    }
    return out.length ? out : structuredClone(fallback);
}

export function sanitizeSettings(input, base) {
    const s = (input && typeof input === 'object') ? input : {};
    const d = structuredClone(base || {});

    d.settingsSchemaVersion = clampNumber(s.settingsSchemaVersion, 0, 1000, Number(d.settingsSchemaVersion) || 1);
    d.font = sanitizeString(s.font, d.font, 120);
    d.textColor = sanitizeHexColor(s.textColor, d.textColor);
    d.searchAutoColor = typeof s.searchAutoColor === 'boolean' ? s.searchAutoColor : d.searchAutoColor;
    d.searchBgColor = sanitizeHexColor(s.searchBgColor, d.searchBgColor);
    d.searchBgOpacity = clampNumber(s.searchBgOpacity, 0, 100, d.searchBgOpacity);
    d.shortcutsEnabled = typeof s.shortcutsEnabled === 'boolean' ? s.shortcutsEnabled : d.shortcutsEnabled;
    d.shortcutsPosition = pickEnum(s.shortcutsPosition, ['bottom', 'top'], d.shortcutsPosition);
    d.shortcutsSize = pickEnum(s.shortcutsSize, ['small', 'medium', 'large'], d.shortcutsSize);
    d.shortcuts = sanitizeShortcuts(s.shortcuts, d.shortcuts);
    d.engine = pickEnum(s.engine, ['google', 'ddg', 'brave', 'startpage', 'qwant'], d.engine);
    d.bgType = pickEnum(s.bgType, ['local', 'wallhaven'], d.bgType);
    d.bgFrequency = pickEnum(s.bgFrequency, ['every_tab', 'every_hour', 'every_day', 'never'], d.bgFrequency);
    d.localOrder = pickEnum(s.localOrder, ['sequential', 'random'], d.localOrder);
    d.wallhavenMode = pickEnum(s.wallhavenMode, ['search', 'latest', 'hot', 'top', 'random'], d.wallhavenMode);
    d.wallhavenTopRange = pickEnum(s.wallhavenTopRange, ['1d', '3d', '1w', '1M', '3M', '6M', '1y'], d.wallhavenTopRange);
    d.wallhavenQuery = sanitizeString(s.wallhavenQuery, d.wallhavenQuery, 120);
    d.wallhavenResolution = sanitizeString(s.wallhavenResolution, d.wallhavenResolution, 64);
    d.wallhavenResolutionMode = pickEnum(s.wallhavenResolutionMode, ['atleast', 'exact'], d.wallhavenResolutionMode);
    d.wallhavenRatio = sanitizeString(s.wallhavenRatio, d.wallhavenRatio, 64);
    d.wallhavenColor = sanitizeWallhavenColor(s.wallhavenColor);
    d.wallhavenQueue = sanitizeStringArray(s.wallhavenQueue, 50, 500).filter(u => sanitizeHttpUrl(u));
    d.wallhavenHistory = sanitizeStringArray(s.wallhavenHistory, 100, 500).filter(u => sanitizeHttpUrl(u));
    d.localHistory = sanitizeStringArray(s.localHistory, 100, 200);
    d.selectedLocalBg = sanitizeString(s.selectedLocalBg, d.selectedLocalBg, 200);
    d.bgBlur = clampNumber(s.bgBlur, 0, 50, d.bgBlur);
    d.bgBrightness = clampNumber(s.bgBrightness, 10, 150, d.bgBrightness);
    d.bgFadeEnabled = typeof s.bgFadeEnabled === 'boolean' ? s.bgFadeEnabled : d.bgFadeEnabled;
    d.bgFade = clampNumber(s.bgFade, 0, 5000, d.bgFade);
    d.searchBlur = clampNumber(s.searchBlur, 0, 50, d.searchBlur);
    d.searchWidth = clampNumber(s.searchWidth, 300, 1400, d.searchWidth);
    d.searchFontSize = clampNumber(s.searchFontSize, 8, 40, d.searchFontSize);
    d.clockSize = clampNumber(s.clockSize, 20, 200, d.clockSize);
    d.dateSize = clampNumber(s.dateSize, 8, 60, d.dateSize);
    d.greetingSize = clampNumber(s.greetingSize, 8, 80, d.greetingSize);
    d.weatherSize = clampNumber(s.weatherSize, 8, 40, d.weatherSize);
    d.timeEnabled = typeof s.timeEnabled === 'boolean' ? s.timeEnabled : d.timeEnabled;
    d.time12h = typeof s.time12h === 'boolean' ? s.time12h : d.time12h;
    d.timeSeconds = typeof s.timeSeconds === 'boolean' ? s.timeSeconds : d.timeSeconds;
    d.dateEnabled = typeof s.dateEnabled === 'boolean' ? s.dateEnabled : d.dateEnabled;
    d.weatherEnabled = typeof s.weatherEnabled === 'boolean' ? s.weatherEnabled : d.weatherEnabled;
    d.weatherCity = sanitizeString(s.weatherCity, d.weatherCity, 120);
    d.weatherUnit = pickEnum(s.weatherUnit, ['celsius', 'fahrenheit'], d.weatherUnit);
    d.weatherProvider = pickEnum(s.weatherProvider, ['auto', 'openmeteo', 'metno', '7timer', 'wttr'], d.weatherProvider);
    d.greetingsEnabled = typeof s.greetingsEnabled === 'boolean' ? s.greetingsEnabled : d.greetingsEnabled;

    return d;
}

export function sanitizeTimerSettings(input) {
    const s = (input && typeof input === 'object') ? input : {};
    return {
        timerEnabled: typeof s.timerEnabled === 'boolean' ? s.timerEnabled : true,
        timerDuration: clampNumber(s.timerDuration, 1, 86400, 600),
        timerSoundEnabled: typeof s.timerSoundEnabled === 'boolean' ? s.timerSoundEnabled : true,
        timerSoundVolume: clampNumber(s.timerSoundVolume, 0, 100, 60),
    };
}

export function sanitizeTimerState(input) {
    const s = (input && typeof input === 'object') ? input : {};
    const duration = clampNumber(s.duration, 1, 86400, 600);
    const remaining = clampNumber(s.remaining, 0, 86400, duration);
    const endTime = Number.isFinite(Number(s.endTime)) ? Number(s.endTime) : null;
    const lastCompletedTime = clampNumber(s.lastCompletedTime, 0, Number.MAX_SAFE_INTEGER, 0);
    const pos = (v, fallback) => {
        const p = (v && typeof v === 'object') ? v : {};
        return {
            x: clampNumber(p.x, 0, 20000, fallback.x),
            y: clampNumber(p.y, 0, 20000, fallback.y),
        };
    };
    return {
        isRunning: typeof s.isRunning === 'boolean' ? s.isRunning : false,
        endTime,
        remaining: Math.min(remaining, duration),
        duration,
        isExpanded: typeof s.isExpanded === 'boolean' ? s.isExpanded : false,
        buttonPos: pos(s.buttonPos, { x: 20, y: 20 }),
        widgetPos: pos(s.widgetPos, { x: 20, y: 20 }),
        lastCompletedTime,
        isAlarmPlaying: typeof s.isAlarmPlaying === 'boolean' ? s.isAlarmPlaying : false,
    };
}
