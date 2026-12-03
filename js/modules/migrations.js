export const SETTINGS_SCHEMA_VERSION = 1;
export const SNAPSHOT_SCHEMA_VERSION = 1;

export function migrateSettings(raw) {
    const s = (raw && typeof raw === 'object') ? { ...raw } : {};
    let v = Number(s.settingsSchemaVersion);
    if (!Number.isFinite(v) || v < 0) v = 0;

    if (v < 1) {
        if (s.bgFrequency === undefined && s.bgChangeNewTab !== undefined) {
            s.bgFrequency = s.bgChangeNewTab ? 'every_tab' : 'never';
        }
        s.settingsSchemaVersion = 1;
        v = 1;
    }

    s.settingsSchemaVersion = Math.max(v, SETTINGS_SCHEMA_VERSION);
    return s;
}

export function migrateSnapshot(raw) {
    const snap = (raw && typeof raw === 'object') ? { ...raw } : {};
    let v = Number(snap.snapshotVersion);
    if (!Number.isFinite(v) || v < 0) v = 0;
    if (v < 1) {
        snap.snapshotVersion = 1;
    } else {
        snap.snapshotVersion = Math.max(v, SNAPSHOT_SCHEMA_VERSION);
    }
    return snap;
}

export function migrateLocalCaches(ls = globalThis.localStorage) {
    if (!ls) return;
    try {
        const paletteRaw = ls.getItem('nova_palette_cache');
        if (paletteRaw) {
            const parsed = JSON.parse(paletteRaw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.v !== 1) {
                ls.setItem('nova_palette_cache', JSON.stringify({ v: 1, entries: parsed }));
            }
        }
    } catch (err) { console.warn('Nova: cache migration failed (palette)', err); }

    try {
        const colorsRaw = ls.getItem('nova_wh_colors');
        if (colorsRaw) {
            const parsed = JSON.parse(colorsRaw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.v !== 1) {
                ls.setItem('nova_wh_colors', JSON.stringify({ v: 1, entries: parsed }));
            }
        }
    } catch (err) { console.warn('Nova: cache migration failed (wh_colors)', err); }

    try {
        const tagsRaw = ls.getItem('nova_wh_tags_cache');
        if (tagsRaw) {
            const parsed = JSON.parse(tagsRaw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.v !== 1) {
                ls.setItem('nova_wh_tags_cache', JSON.stringify({ v: 1, entries: parsed }));
            }
        }
    } catch (err) { console.warn('Nova: cache migration failed (wh_tags)', err); }

    try {
        const weatherRaw = ls.getItem('nova_weather_cache');
        if (weatherRaw) {
            const parsed = JSON.parse(weatherRaw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.cacheVersion !== 1) {
                ls.setItem('nova_weather_cache', JSON.stringify({ ...parsed, cacheVersion: 1 }));
            }
        }
    } catch (err) { console.warn('Nova: cache migration failed (weather)', err); }

    try {
        const metaRaw = ls.getItem('nova_active_wh_meta');
        if (metaRaw) {
            const parsed = JSON.parse(metaRaw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.v !== 1) {
                ls.setItem('nova_active_wh_meta', JSON.stringify({ ...parsed, v: 1 }));
            }
        }
    } catch (err) { console.warn('Nova: cache migration failed (active_wh_meta)', err); }

    try {
        const poolRaw = ls.getItem('nova_wh_pool');
        if (poolRaw) {
            const parsed = JSON.parse(poolRaw);
            if (Array.isArray(parsed)) {
                ls.setItem('nova_wh_pool', JSON.stringify({ v: 1, items: parsed }));
            } else if (parsed && typeof parsed === 'object' && parsed.v === 1 && Array.isArray(parsed.items)) {
                // already migrated
            } else if (parsed && typeof parsed === 'object' && parsed.v !== 1) {
                ls.setItem('nova_wh_pool', JSON.stringify({ v: 1, items: [] }));
            }
        }
    } catch (err) {
        try { ls.setItem('nova_wh_pool', JSON.stringify({ v: 1, items: [] })); } catch (_e) {}
        console.warn('Nova: cache migration failed (wh_pool)', err);
    }

    try {
        const shortcutRaw = ls.getItem('nova_shortcut_cache_v4');
        if (shortcutRaw) {
            const parsed = JSON.parse(shortcutRaw);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.v !== 1) {
                ls.setItem('nova_shortcut_cache_v4', JSON.stringify({ ...parsed, v: 1 }));
            }
        }
    } catch (err) {
        try { ls.removeItem('nova_shortcut_cache_v4'); } catch (_e) {}
        console.warn('Nova: cache migration failed (shortcut_cache_v4)', err);
    }

    // Normalize UI flags
    try {
        ['nova_settings_open', 'nova_drawer_open', 'nova_zen_mode'].forEach((k) => {
            const v = ls.getItem(k);
            if (v !== null && v !== '1') ls.removeItem(k);
        });
    } catch (err) {
        console.warn('Nova: cache migration failed (ui flags)', err);
    }

    // Normalize numeric counters/offsets
    try {
        ['nova_wh_total', 'nova_wh_preview_offset', 'nova_local_preview_offset'].forEach((k) => {
            const v = ls.getItem(k);
            if (v === null) return;
            const n = parseInt(v, 10);
            if (!Number.isFinite(n) || n < 0) ls.setItem(k, '0');
        });
    } catch (err) {
        console.warn('Nova: cache migration failed (numeric keys)', err);
    }

    // Normalize active wallpaper URL (must be http/https if present)
    try {
        const u = ls.getItem('nova_active_wh_url');
        if (u !== null && u !== '') {
            try {
                const parsed = new URL(u);
                if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ls.removeItem('nova_active_wh_url');
            } catch (_e) {
                ls.removeItem('nova_active_wh_url');
            }
        }
    } catch (err) {
        console.warn('Nova: cache migration failed (active_wh_url)', err);
    }

    // Normalize gallery count
    try {
        const gc = ls.getItem('nova_gallery_count');
        if (gc !== null) {
            const n = parseInt(gc, 10);
            if (!Number.isFinite(n) || n < 0) ls.removeItem('nova_gallery_count');
        }
    } catch (err) {
        console.warn('Nova: cache migration failed (gallery_count)', err);
    }

    // Normalize startup bg position
    try {
        const pos = ls.getItem('nova_startup_bg_pos');
        if (pos !== null && pos !== '') {
            const n = parseFloat(pos);
            if (!Number.isFinite(n)) ls.removeItem('nova_startup_bg_pos');
            else ls.setItem('nova_startup_bg_pos', String(Math.max(0, Math.min(100, n))));
        }
    } catch (err) {
        console.warn('Nova: cache migration failed (startup_bg_pos)', err);
    }

    // Normalize startup bg wh url
    try {
        const u = ls.getItem('nova_startup_bg_wh_url');
        if (u !== null && u !== '') {
            try {
                const parsed = new URL(u);
                if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ls.removeItem('nova_startup_bg_wh_url');
            } catch (e) {
                ls.removeItem('nova_startup_bg_wh_url');
            }
        }
    } catch (err) {
        console.warn('Nova: cache migration failed (startup_bg_wh_url)', err);
    }

    // Normalize startup bg color (basic hex)
    try {
        const c = ls.getItem('nova_startup_bg_color');
        if (c !== null && c !== '' && !/^#[0-9a-fA-F]{6}$/.test(c)) {
            ls.removeItem('nova_startup_bg_color');
        }
    } catch (err) {
        console.warn('Nova: cache migration failed (startup_bg_color)', err);
    }
}
