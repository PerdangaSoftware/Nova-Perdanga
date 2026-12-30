export function showToast(message, duration = 2200) {
    const container = document.getElementById('toast-container') || document.body;
    const toast = document.createElement('div');
    toast.className = 'nova-toast';
    toast.textContent = message;
    container.appendChild(toast);
    
    requestAnimationFrame(() => toast.classList.add('show'));
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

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

export async function extractPalette(url, source = null, shouldApply = true) {
    try {
        if (!url) return null;
        const cacheRaw = localStorage.getItem('nova_palette_cache');
        const cache = cacheRaw ? JSON.parse(cacheRaw) : {};
        if (cache[url]) {
            if (shouldApply) {
                applyPalette(cache[url]);
                try {
                    localStorage.setItem('nova_active_palette', JSON.stringify(cache[url]));
                } catch {}
            }
            return cache[url];
        }

        const target = source || url;
        let objectUrl = '';
        let isBlob = false;

        if (target instanceof Blob) {
            objectUrl = URL.createObjectURL(target);
            isBlob = true;
        } else if (typeof target === 'string') {
            if (target.startsWith('http')) {
                const res = await fetch(target);
                if (!res.ok) return null;
                const blob = await res.blob();
                objectUrl = URL.createObjectURL(blob);
                isBlob = true;
            } else {
                objectUrl = target;
            }
        } else {
            return null;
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
                    localStorage.setItem('nova_palette_cache', JSON.stringify(cache));
                    if (shouldApply) {
                        localStorage.setItem('nova_active_palette', JSON.stringify(result));
                    }
                } catch {}

                if (shouldApply) {
                    applyPalette(result);
                }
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

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[i] = c;
}

export function crc32(uint8, initial = 0xFFFFFFFF) {
    let crc = initial;
    for (let i = 0; i < uint8.length; i++) {
        crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ uint8[i]) & 0xFF];
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

async function crc32Blob(blob) {
    let crc = 0xFFFFFFFF;
    const reader = blob.stream().getReader();
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            for (let i = 0; i < value.length; i++) {
                crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ value[i]) & 0xFF];
            }
        }
    } finally {
        reader.releaseLock();
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function buildZipEntryHeaders(nameBytes, crc, size, dosTime, dosDate, offset) {
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const cdEntry = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdEntry.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cdEntry.set(nameBytes, 46);

    return { localHeader, cdEntry };
}

function buildZipEocd(entryCount, cdSize, cdOffset) {
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entryCount, true);
    ev.setUint16(10, entryCount, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, cdOffset, true);
    ev.setUint16(20, 0, true);
    return eocd;
}

export function createZip(files) {
    const textEncoder = new TextEncoder();
    const localHeaders = [];
    const centralEntries = [];
    let offset = 0;

    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    for (const file of files) {
        const nameBytes = textEncoder.encode(file.name);
        const crc = crc32(file.data);
        const size = file.data.length;
        const { localHeader, cdEntry } = buildZipEntryHeaders(nameBytes, crc, size, dosTime, dosDate, offset);
        localHeaders.push(localHeader, file.data);
        centralEntries.push(cdEntry);
        offset += localHeader.length + size;
    }

    const cdSize = centralEntries.reduce((sum, entry) => sum + entry.length, 0);
    return new Blob([...localHeaders, ...centralEntries, buildZipEocd(files.length, cdSize, offset)], { type: 'application/zip' });
}

export async function createZipAsync(files) {
    const textEncoder = new TextEncoder();
    const localParts = [];
    const centralEntries = [];
    let offset = 0;

    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    for (const file of files) {
        const nameBytes = textEncoder.encode(file.name);
        const payload = file.blob instanceof Blob ? file.blob : file.data;
        const size = payload instanceof Blob ? payload.size : payload.length;
        const crc = payload instanceof Blob ? await crc32Blob(payload) : crc32(payload);
        const { localHeader, cdEntry } = buildZipEntryHeaders(nameBytes, crc, size, dosTime, dosDate, offset);
        localParts.push(localHeader, payload);
        centralEntries.push(cdEntry);
        offset += localHeader.length + size;
    }

    const cdSize = centralEntries.reduce((sum, entry) => sum + entry.length, 0);
    return new Blob([...localParts, ...centralEntries, buildZipEocd(files.length, cdSize, offset)], { type: 'application/zip' });
}

const MAX_ZIP_ENTRIES = 500;
const MAX_ZIP_ENTRY_BYTES = 50 * 1024 * 1024;
const MAX_ZIP_TOTAL_BYTES = 250 * 1024 * 1024;

async function inflateRaw(compressedBytes, maxBytes = MAX_ZIP_ENTRY_BYTES) {
    if (typeof DecompressionStream === 'undefined') {
        throw new Error('DEFLATE decompression is not supported');
    }
    const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = stream.getReader();
    const chunks = [];
    let total = 0;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.byteLength;
            if (total > maxBytes) {
                await reader.cancel();
                throw new Error('ZIP entry exceeds maximum allowed size');
            }
            chunks.push(value);
        }
    } finally {
        reader.releaseLock();
    }
    const result = new Uint8Array(total);
    let pos = 0;
    for (const chunk of chunks) {
        result.set(chunk, pos);
        pos += chunk.byteLength;
    }
    return result;
}

export async function parseZip(blob, limits = {}) {
    const maxEntries = limits.maxEntries ?? MAX_ZIP_ENTRIES;
    const maxEntryBytes = limits.maxEntryBytes ?? MAX_ZIP_ENTRY_BYTES;
    const maxTotalBytes = limits.maxTotalBytes ?? MAX_ZIP_TOTAL_BYTES;
    const buffer = await blob.arrayBuffer();
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const textDecoder = new TextDecoder();
    const files = Object.create(null);
    let entryCount = 0;
    let totalDecodedBytes = 0;

    const extractEntryData = async (method, dataStart, compSize, expectedCrc) => {
        if (dataStart < 0 || compSize < 0 || dataStart + compSize > buffer.byteLength) {
            throw new Error('Corrupted ZIP entry bounds');
        }
        const slice = bytes.subarray(dataStart, dataStart + compSize);
        let decoded;
        if (method === 0) {
            decoded = slice;
        } else if (method === 8) {
            const remainingBudget = Math.min(maxEntryBytes, maxTotalBytes - totalDecodedBytes);
            if (remainingBudget < 0) {
                throw new Error('ZIP archive exceeds maximum allowed size');
            }
            decoded = await inflateRaw(slice, remainingBudget);
            totalDecodedBytes += decoded.byteLength;
        } else {
            throw new Error(`Unsupported ZIP compression method: ${method}`);
        }
        if (expectedCrc !== undefined && crc32(decoded) !== expectedCrc) {
            throw new Error('Corrupted ZIP entry CRC32');
        }
        return decoded;
    };

    const isSafeEntryName = (name) => Boolean(name) && name !== '__proto__' && name !== 'constructor' && name !== 'prototype';

    let eocdOffset = -1;
    for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
        if (view.getUint32(i, true) === 0x06054b50) {
            eocdOffset = i;
            break;
        }
    }

    if (eocdOffset !== -1) {
        const cdOffset = view.getUint32(eocdOffset + 16, true);
        const cdTotal = view.getUint16(eocdOffset + 10, true);
        if (cdTotal > maxEntries) {
            throw new Error('ZIP archive exceeds maximum entry count');
        }
        let cur = cdOffset;

        for (let i = 0; i < cdTotal && cur + 46 <= buffer.byteLength; i++) {
            if (view.getUint32(cur, true) !== 0x02014b50) break;
            const method = view.getUint16(cur + 10, true);
            const expectedCrc = view.getUint32(cur + 16, true);
            const compSize = view.getUint32(cur + 20, true);
            const nameLen = view.getUint16(cur + 28, true);
            const extraLen = view.getUint16(cur + 30, true);
            const commLen = view.getUint16(cur + 32, true);
            const localOffset = view.getUint32(cur + 42, true);

            const nameBytes = bytes.subarray(cur + 46, cur + 46 + nameLen);
            const filename = textDecoder.decode(nameBytes);

            if (isSafeEntryName(filename) && localOffset + 30 <= buffer.byteLength && view.getUint32(localOffset, true) === 0x04034b50) {
                if (++entryCount > maxEntries) {
                    throw new Error('ZIP archive exceeds maximum entry count');
                }
                const locNameLen = view.getUint16(localOffset + 26, true);
                const locExtraLen = view.getUint16(localOffset + 28, true);
                const dataStart = localOffset + 30 + locNameLen + locExtraLen;
                files[filename] = await extractEntryData(method, dataStart, compSize, expectedCrc);
            }

            cur += 46 + nameLen + extraLen + commLen;
        }
    } else {
        let offset = 0;
        while (offset + 30 <= buffer.byteLength) {
            if (view.getUint32(offset, true) !== 0x04034b50) break;
            if (++entryCount > maxEntries) {
                throw new Error('ZIP archive exceeds maximum entry count');
            }
            const method = view.getUint16(offset + 8, true);
            const expectedCrc = view.getUint32(offset + 14, true);
            const compSize = view.getUint32(offset + 18, true);
            const nameLen = view.getUint16(offset + 26, true);
            const extraLen = view.getUint16(offset + 28, true);
            const filename = textDecoder.decode(bytes.subarray(offset + 30, offset + 30 + nameLen));
            const dataStart = offset + 30 + nameLen + extraLen;
            const decoded = await extractEntryData(method, dataStart, compSize, expectedCrc);
            if (isSafeEntryName(filename)) {
                files[filename] = decoded;
            }
            offset = dataStart + compSize;
        }
    }

    return files;
}

export function generateThumbnailMeta(file, maxWidth = 300, quality = 0.6) {
    return new Promise(resolve => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => {
            try {
                const origWidth = img.naturalWidth || img.width;
                const origHeight = img.naturalHeight || img.height;
                let w = origWidth;
                let h = origHeight;
                if (w > maxWidth) {
                    h = Math.round((maxWidth / w) * h);
                    w = maxWidth;
                }
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, w);
                canvas.height = Math.max(1, h);
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const thumb = canvas.toDataURL('image/jpeg', quality);
                URL.revokeObjectURL(objectUrl);
                resolve({ thumb, width: origWidth, height: origHeight });
            } catch {
                URL.revokeObjectURL(objectUrl);
                resolve(null);
            }
        };
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(null);
        };
        img.src = objectUrl;
    });
}

export async function generateThumbnail(file, maxWidth = 300, quality = 0.6) {
    const meta = await generateThumbnailMeta(file, maxWidth, quality);
    return meta ? meta.thumb : null;
}

export const base64ToBlob = async (base64) => {
    const res = await fetch(base64);
    return await res.blob();
};
