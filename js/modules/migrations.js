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
}
