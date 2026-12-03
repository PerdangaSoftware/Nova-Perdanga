export function readWhColorMap(ls = globalThis.localStorage) {
    try {
        const raw = JSON.parse(ls.getItem('nova_wh_colors') || '{}');
        if (raw && raw.v === 1 && raw.entries && typeof raw.entries === 'object') return raw.entries;
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
    } catch (err) {
        console.warn('Nova: failed to read wh color map', err);
    }
    return {};
}

export function writeWhColorMap(map, ls = globalThis.localStorage) {
    try {
        ls.setItem('nova_wh_colors', JSON.stringify({ v: 1, entries: (map && typeof map === 'object') ? map : {} }));
    } catch (err) { console.warn('Nova: failed to write wh color map', err); }
}
