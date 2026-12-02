export function applyPalette(palette) {
    if (!palette) return;
    const root = document.documentElement;
    const amb = palette.ambient || palette;
    const acc = palette.accent || palette;

    root.style.setProperty('--palette-r', amb.r);
    root.style.setProperty('--palette-g', amb.g);
    root.style.setProperty('--palette-b', amb.b);

    root.style.setProperty('--palette-accent-r', acc.r);
    root.style.setProperty('--palette-accent-g', acc.g);
    root.style.setProperty('--palette-accent-b', acc.b);

    root.style.setProperty('--palette-accent', `rgb(${acc.r}, ${acc.g}, ${acc.b})`);
    root.style.setProperty('--palette-glow', `rgba(${acc.r}, ${acc.g}, ${acc.b}, 0.35)`);
    root.style.setProperty('--palette-border', `rgba(${acc.r}, ${acc.g}, ${acc.b}, 0.3)`);
    root.style.setProperty('--palette-glass', `rgba(${amb.r}, ${amb.g}, ${amb.b}, var(--search-bg-opacity, 0.25))`);

    root.style.setProperty('--search-bg-r', amb.r);
    root.style.setProperty('--search-bg-g', amb.g);
    root.style.setProperty('--search-bg-b', amb.b);
}

try {
    if (localStorage.getItem('nova_search_auto') !== 'false') {
        const saved = localStorage.getItem('nova_active_palette');
        if (saved) applyPalette(JSON.parse(saved));
    }
} catch (err) { console.warn('Nova: non-critical error', err); }

export async function extractPalette(url) {
    try {
        const cacheRaw = localStorage.getItem('nova_palette_cache');
        const parsedCache = cacheRaw ? JSON.parse(cacheRaw) : {};
        const cache = (parsedCache && parsedCache.v === 1 && parsedCache.entries && typeof parsedCache.entries === 'object')
            ? parsedCache.entries
            : (parsedCache && typeof parsedCache === 'object' ? parsedCache : {});
        if (cache[url]) {
            applyPalette(cache[url]);
            return cache[url];
        }

        let objectUrl = url;
        let isBlob = false;
        
        if (url.startsWith('http')) {
            const res = await fetch(url);
            const blob = await res.blob();
            objectUrl = URL.createObjectURL(blob);
            isBlob = true;
        }

        return new Promise(resolve => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                canvas.width = 64; 
                canvas.height = 64;
                ctx.drawImage(img, 0, 0, 64, 64);
                if (isBlob) URL.revokeObjectURL(objectUrl);

                const data = ctx.getImageData(0, 0, 64, 64).data;
                let sumR = 0, sumG = 0, sumB = 0, count = 0;
                let bestVibrantScore = -1;
                let accentR = 255, accentG = 255, accentB = 255;

                for (let i = 0; i < data.length; i += 16) {
                    const r = data[i], g = data[i+1], b = data[i+2];
                    const max = Math.max(r, g, b), min = Math.min(r, g, b);
                    const sat = max === 0 ? 0 : (max - min) / max;
                    const bright = max / 255;

                    if (max > 25 && min < 240) {
                        const vibrantScore = sat * 0.7 + bright * 0.3;
                        if (vibrantScore > bestVibrantScore) {
                            bestVibrantScore = vibrantScore;
                            accentR = r;
                            accentG = g;
                            accentB = b;
                        }
                    }

                    sumR += r;
                    sumG += g;
                    sumB += b;
                    count++;
                }

                const avgR = count > 0 ? Math.round(sumR / count) : 255;
                const avgG = count > 0 ? Math.round(sumG / count) : 255;
                const avgB = count > 0 ? Math.round(sumB / count) : 255;

                const ambientR = Math.round((avgR * 0.65) + (accentR * 0.35));
                const ambientG = Math.round((avgG * 0.65) + (accentG * 0.35));
                const ambientB = Math.round((avgB * 0.65) + (accentB * 0.35));

                const result = {
                    ambient: { r: ambientR, g: ambientG, b: ambientB },
                    accent: { r: accentR, g: accentG, b: accentB },
                    r: ambientR,
                    g: ambientG,
                    b: ambientB
                };

                try {
                    cache[url] = result;
                    const keys = Object.keys(cache);
                    if (keys.length > 50) delete cache[keys[0]];
                    localStorage.setItem('nova_palette_cache', JSON.stringify({ v: 1, entries: cache }));
                    localStorage.setItem('nova_active_palette', JSON.stringify(result));
                } catch (err) { console.warn('Nova: non-critical error', err); }

                applyPalette(result);
                resolve(result);
            };
            img.onerror = () => {
                if (isBlob) URL.revokeObjectURL(objectUrl);
                resolve(null);
            };
            img.src = objectUrl;
        });
    } catch { 
        return null; 
    }
}

export const extractAverageColor = extractPalette;

