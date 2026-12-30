import state, { emit, defaultSettings } from './state.js';
import { storage, idb, clearDerivedCaches, resolveGalleryThumb } from './storage.js';
import { createZipAsync, parseZip, generateThumbnailMeta, base64ToBlob, showToast } from './utils.js';
import { loadBackground } from './background.js';
import { formatUrl } from './shortcuts.js';
import {
    BUILTIN_BANGS,
    normalizeBangKey,
    normalizeBangUrl,
    normalizeBangSearchTemplate
} from './search.js';

const VALID_PRESET_ICONS = new Set(['web', 'film', 'code', 'star', 'game', 'music', 'chat']);
const ALLOWED_RASTER_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const RASTER_DATA_URL_RE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const ALLOWED_FONTS = new Set([
    "'Onest', sans-serif", "'Outfit', sans-serif", "'Inter', sans-serif",
    "'Plus Jakarta Sans', sans-serif", "'Montserrat', sans-serif", "'Manrope', sans-serif",
    "'Jura', sans-serif", "'Space Grotesk', sans-serif", "'Comfortaa', sans-serif",
    "'Roboto Flex', sans-serif", "'Grenze Gotisch', serif", "'Philosopher', sans-serif",
    "'Lora', serif", "'JetBrains Mono', monospace", "'Fira Code', monospace"
]);

function sanitizeGalleryThumb(rawThumb) {
    if (typeof rawThumb !== 'string') return '';
    if (RASTER_DATA_URL_RE.test(rawThumb)) return rawThumb;
    return formatUrl(rawThumb);
}

export function sanitizeGalleryItem(rawItem) {
    if (!rawItem || typeof rawItem !== 'object' || typeof rawItem.id !== 'string' || !rawItem.id.trim()) {
        return null;
    }
    const id = rawItem.id.trim().slice(0, 120);
    if (id.includes('/') || id.includes('\\') || id.includes('..')) return null;
    const type = rawItem.type === 'wallhaven' ? 'wallhaven' : 'local';
    const pos = Number(rawItem.positionY);
    const item = {
        id,
        type,
        positionY: Number.isFinite(pos) ? Math.max(0, Math.min(100, Math.round(pos))) : 50
    };
    const w = Number(rawItem.width);
    const h = Number(rawItem.height);
    if (Number.isFinite(w) && w > 0 && w <= 32768) item.width = Math.round(w);
    if (Number.isFinite(h) && h > 0 && h <= 32768) item.height = Math.round(h);
    const safeUrl = formatUrl(rawItem.url);
    if (safeUrl) item.url = safeUrl;
    const safeSourceUrl = formatUrl(rawItem.sourceUrl);
    if (safeSourceUrl) item.sourceUrl = safeSourceUrl;
    const safeThumb = sanitizeGalleryThumb(rawItem.thumb);
    if (safeThumb) item.thumb = safeThumb;
    return item;
}

function getAppVersion() {
    if (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getManifest === 'function') {
        return chrome.runtime.getManifest().version || '1.5';
    }
    return '1.5';
}

export function sanitizeImportedSettings(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const s = structuredClone(defaultSettings);
    for (const key of Object.keys(defaultSettings)) {
        if (Object.prototype.hasOwnProperty.call(raw, key) && raw[key] !== undefined) {
            s[key] = raw[key];
        }
    }

    if (typeof s.font !== 'string' || !ALLOWED_FONTS.has(s.font)) {
        s.font = defaultSettings.font;
    }
    if (typeof s.textColor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(s.textColor)) {
        s.textColor = defaultSettings.textColor;
    }
    if (typeof s.searchBgColor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(s.searchBgColor)) {
        s.searchBgColor = defaultSettings.searchBgColor;
    }
    if (typeof s.wallhavenColor !== 'string' || (s.wallhavenColor !== '' && !/^[0-9a-fA-F]{6}$/.test(s.wallhavenColor))) {
        s.wallhavenColor = '';
    }
    if (!['google', 'ddg', 'brave', 'startpage', 'qwant'].includes(s.engine)) {
        s.engine = defaultSettings.engine;
    }
    if (!['local', 'wallhaven'].includes(s.bgType)) {
        s.bgType = defaultSettings.bgType;
    }
    if (!['every_tab', 'every_hour', 'every_day', 'never'].includes(s.bgFrequency)) {
        s.bgFrequency = defaultSettings.bgFrequency;
    }
    if (!['sequential', 'random'].includes(s.localOrder)) {
        s.localOrder = defaultSettings.localOrder;
    }
    if (!['search', 'latest', 'hot', 'top', 'random'].includes(s.wallhavenMode)) {
        s.wallhavenMode = defaultSettings.wallhavenMode;
    }
    if (!['1d', '3d', '1w', '1M', '3M', '1y'].includes(s.wallhavenTopRange)) {
        s.wallhavenTopRange = defaultSettings.wallhavenTopRange;
    }
    if (!['atleast', 'exact'].includes(s.wallhavenResolutionMode)) {
        s.wallhavenResolutionMode = defaultSettings.wallhavenResolutionMode;
    }
    s.wallhavenQuery = typeof s.wallhavenQuery === 'string' ? s.wallhavenQuery.trim().slice(0, 120) : defaultSettings.wallhavenQuery;
    s.wallhavenResolution = (typeof s.wallhavenResolution === 'string' && /^(|\d{3,4}x\d{3,4})$/.test(s.wallhavenResolution)) ? s.wallhavenResolution : '';
    s.wallhavenRatio = (typeof s.wallhavenRatio === 'string' && /^(|\d{1,2}x\d{1,2}(,\d{1,2}x\d{1,2})*)$/.test(s.wallhavenRatio)) ? s.wallhavenRatio : '';
    s.wallhavenQueue = Array.isArray(s.wallhavenQueue)
        ? s.wallhavenQueue.slice(0, 50).map(u => formatUrl(u)).filter(Boolean)
        : [];
    s.wallhavenHistory = Array.isArray(s.wallhavenHistory)
        ? s.wallhavenHistory.slice(-50).map(u => formatUrl(u)).filter(Boolean)
        : [];
    s.localHistory = Array.isArray(s.localHistory)
        ? s.localHistory.slice(-50).filter(id => typeof id === 'string' && id.trim()).map(id => id.trim().slice(0, 120))
        : [];
    s.selectedLocalBg = typeof s.selectedLocalBg === 'string' ? s.selectedLocalBg.trim().slice(0, 120) : '';
    s.weatherCity = typeof s.weatherCity === 'string' ? s.weatherCity.trim().slice(0, 80) : '';
    if (!['bottom', 'top'].includes(s.shortcutsPosition)) {
        s.shortcutsPosition = defaultSettings.shortcutsPosition;
    }
    if (!['small', 'medium', 'large'].includes(s.shortcutsSize)) {
        s.shortcutsSize = defaultSettings.shortcutsSize;
    }
    if (!['celsius', 'fahrenheit'].includes(s.weatherUnit)) {
        s.weatherUnit = defaultSettings.weatherUnit;
    }
    if (!['auto', 'openmeteo', 'metno', '7timer', 'wttr'].includes(s.weatherProvider)) {
        s.weatherProvider = defaultSettings.weatherProvider;
    }

    for (const boolKey of ['searchAutoColor', 'shortcutsEnabled', 'timeEnabled', 'time12h', 'timeSeconds', 'dateEnabled', 'weatherEnabled', 'greetingsEnabled']) {
        s[boolKey] = Boolean(s[boolKey]);
    }

    if (Array.isArray(s.shortcuts)) {
        s.shortcuts = s.shortcuts
            .slice(0, 8)
            .map((item, idx) => {
                if (!item || typeof item !== 'object') return null;
                const safeUrl = formatUrl(item.url);
                if (!safeUrl) return null;
                const entry = {
                    id: (typeof item.id === 'string' && item.id.trim()) ? item.id : `s_${Date.now()}_${idx}`,
                    title: (typeof item.title === 'string' && item.title.trim()) ? item.title.trim().slice(0, 80) : 'Site',
                    url: safeUrl
                };
                if (typeof item.customIcon === 'string') {
                    if (item.customIcon.startsWith('preset:') && VALID_PRESET_ICONS.has(item.customIcon.slice(7))) {
                        entry.customIcon = item.customIcon;
                    } else if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(item.customIcon)) {
                        entry.customIcon = item.customIcon;
                    }
                }
                return entry;
            })
            .filter(Boolean);
    } else {
        s.shortcuts = structuredClone(defaultSettings.shortcuts);
    }

    const numericBounds = [
        ['bgBlur', 0, 20],
        ['bgBrightness', 10, 100],
        ['bgFade', 0, 3000],
        ['searchBlur', 0, 30],
        ['searchBgOpacity', 0, 100],
        ['searchWidth', 300, 1000],
        ['searchFontSize', 8, 24],
        ['clockSize', 40, 150],
        ['dateSize', 10, 30],
        ['greetingSize', 15, 50],
        ['weatherSize', 8, 25]
    ];
    for (const [key, min, max] of numericBounds) {
        const n = Number(s[key]);
        s[key] = Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : defaultSettings[key];
    }

    s.greetingName = typeof s.greetingName === 'string' ? s.greetingName.trim().slice(0, 40) : '';

    if (Array.isArray(s.customBangs)) {
        const seen = new Set();
        s.customBangs = s.customBangs
            .slice(0, 30)
            .map((item) => {
                if (!item || typeof item !== 'object') return null;
                const key = normalizeBangKey(item.key);
                const url = normalizeBangUrl(item.url);
                if (!key || !url || seen.has(key)) return null;
                seen.add(key);
                const name = (typeof item.name === 'string' && item.name.trim()) ? item.name.trim().slice(0, 40) : key.slice(1).toUpperCase();
                const searchUrl = normalizeBangSearchTemplate(item.searchUrl);
                return searchUrl ? { key, name, url, searchUrl } : { key, name, url };
            })
            .filter(Boolean);
    } else {
        s.customBangs = [];
    }

    if (Array.isArray(s.hiddenBangs)) {
        s.hiddenBangs = [...new Set(
            s.hiddenBangs
                .map(k => normalizeBangKey(k))
                .filter(k => k && Object.prototype.hasOwnProperty.call(BUILTIN_BANGS, k))
        )];
    } else {
        s.hiddenBangs = [];
    }

    return s;
}

function clampFinite(val, min, max, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

export function sanitizeImportedTimerSettings(raw) {
    if (!raw || typeof raw !== 'object') return null;
    return {
        timerEnabled: raw.timerEnabled !== undefined ? Boolean(raw.timerEnabled) : true,
        timerDuration: Math.round(clampFinite(raw.timerDuration, 60, 10800, 600)),
        timerSoundEnabled: raw.timerSoundEnabled !== undefined ? Boolean(raw.timerSoundEnabled) : true,
        timerSoundVolume: Math.round(clampFinite(raw.timerSoundVolume, 0, 100, 60))
    };
}

export function sanitizeImportedTimerState(raw, fallbackDuration = 600) {
    if (!raw || typeof raw !== 'object') return null;
    const duration = Math.round(clampFinite(raw.duration, 60, 10800, fallbackDuration));
    const remaining = Math.round(clampFinite(raw.remaining, 0, duration, duration));
    const clampPos = (pos) => ({
        x: Math.round(clampFinite(pos?.x, 0, 10000, 20)),
        y: Math.round(clampFinite(pos?.y, 0, 10000, 20))
    });
    return {
        isRunning: false,
        endTime: null,
        remaining,
        duration,
        isExpanded: Boolean(raw.isExpanded),
        buttonPos: clampPos(raw.buttonPos),
        widgetPos: clampPos(raw.widgetPos),
        lastCompletedTime: 0,
        isAlarmPlaying: false
    };
}

export async function uploadLocalImages(files) {
    if (!files || !files.length) return;
    const settings = state.settings;
    const gallery = await storage.getGallery();
    let uploadedCount = 0;
    let failedCount = 0;

    for (const file of files) {
        if (!ALLOWED_RASTER_MIMES.has(file.type)) {
            failedCount++;
            continue;
        }
        const meta = await generateThumbnailMeta(file);
        if (!meta) {
            failedCount++;
            continue;
        }
        const newImg = {
            id: 'img_' + Date.now() + Math.random().toString(36).substring(2, 7),
            width: meta.width,
            height: meta.height,
            type: 'local',
            positionY: 50
        };
        await idb.set(newImg.id, file);
        await idb.setThumb(newImg.id, meta.thumb);
        gallery.unshift(newImg);
        settings.selectedLocalBg = newImg.id;
        uploadedCount++;
    }

    if (failedCount > 0) {
        showToast(uploadedCount > 0 ? `Skipped ${failedCount} invalid image(s)` : 'Failed to load image file');
    }
    if (uploadedCount === 0) return;

    await storage.setGallery(gallery);
    await storage.setSettings(settings);
    if (settings.bgType === 'local') loadBackground(false, false);
    emit('preview:sync');
}

export async function downloadAllWallpapersZip(btnElement = null) {
    const gallery = await storage.getGallery();
    if (!gallery || gallery.length === 0) return;

    const btn = btnElement || document.getElementById('b_drawer_download_all_local');
    const origText = btn ? btn.innerHTML : '';
    if (btn) {
        btn.style.pointerEvents = 'none';
        btn.disabled = true;
    }

    try {
        const filesToZip = [];
        const usedNames = new Set();

        for (let i = 0; i < gallery.length; i++) {
            if (btn) btn.innerHTML = `Packaging (${i + 1}/${gallery.length})...`;
            await new Promise(r => setTimeout(r, 10));

            const item = gallery[i];
            let blob = null;
            let filename = '';

            if (item.type === 'local') {
                blob = await idb.get(item.id);
                if (!blob) {
                    const thumb = await resolveGalleryThumb(item);
                    if (thumb && thumb.startsWith('data:')) {
                        blob = await base64ToBlob(thumb);
                    }
                }
            } else if (item.type === 'wallhaven' || item.url) {
                try {
                    const res = await fetch(item.url);
                    if (res.ok) blob = await res.blob();
                } catch (err) {}

                if (!blob && item.thumb && item.thumb.startsWith('http')) {
                    try {
                        const res = await fetch(item.thumb);
                        if (res.ok) blob = await res.blob();
                    } catch (err) {}
                }

                if (item.url) {
                    const parts = item.url.split('/');
                    filename = parts[parts.length - 1] || '';
                }
            }

            if (blob) {
                let ext = '.jpg';
                if (blob.type === 'image/png') ext = '.png';
                else if (blob.type === 'image/webp') ext = '.webp';
                else if (blob.type === 'image/gif') ext = '.gif';
                else if (blob.type === 'image/jpeg') ext = '.jpg';

                if (!filename) {
                    filename = `wallpaper_${String(i + 1).padStart(2, '0')}${ext}`;
                } else if (!filename.includes('.')) {
                    filename += ext;
                }

                let finalName = filename;
                let counter = 1;
                while (usedNames.has(finalName)) {
                    const dotIdx = filename.lastIndexOf('.');
                    if (dotIdx !== -1) {
                        finalName = `${filename.slice(0, dotIdx)}_${counter}${filename.slice(dotIdx)}`;
                    } else {
                        finalName = `${filename}_${counter}`;
                    }
                    counter++;
                }
                usedNames.add(finalName);

                filesToZip.push({ name: finalName, blob });
            }
        }

        if (filesToZip.length === 0) throw new Error("No wallpapers found");

        if (btn) btn.innerHTML = "Creating ZIP...";
        await new Promise(r => setTimeout(r, 10));

        const zipBlob = await createZipAsync(filesToZip);
        const zipUrl = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = zipUrl;
        a.download = `Nova_Wallpapers_${Date.now()}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(zipUrl), 10000);

        if (btn) {
            btn.innerHTML = "Saved ✓";
            btn.style.color = "var(--accent-green)";
        }
    } catch (e) {
        if (btn) {
            btn.innerHTML = "Error!";
            btn.style.color = "var(--accent-red)";
        }
    }

    setTimeout(() => {
        if (btn) {
            btn.innerHTML = origText;
            btn.style.color = "";
            btn.style.pointerEvents = "auto";
            btn.disabled = false;
        }
    }, 2000);
}

export function initGallery() {
    const drawerUpload = document.getElementById('i_drawer_local_upload');
    if (drawerUpload) {
        drawerUpload.addEventListener('change', async (e) => {
            const files = e.target.files;
            if (!files.length) return;
            await uploadLocalImages(files);
            e.target.value = '';
        });
    }

    const btnDownloadAllLocal = document.getElementById('b_drawer_download_all_local');
    if (btnDownloadAllLocal) {
        btnDownloadAllLocal.addEventListener('click', async (e) => {
            e.stopPropagation();
            await downloadAllWallpapersZip(btnDownloadAllLocal);
        });
    }

    const btnExport = document.getElementById('b_export');
    if (btnExport) {
        btnExport.addEventListener('click', async () => {
            const origText = btnExport.innerHTML;
            btnExport.innerHTML = "Exporting..."; 
            btnExport.style.pointerEvents = "none";

            try {
                const gallery = await storage.getGallery();
                const currentSettings = await storage.getSettings();
                const zipFiles = [];

                const cleanSettings = { ...currentSettings };
                if (cleanSettings.wallhavenQueue && cleanSettings.wallhavenQueue.length > 10) {
                    cleanSettings.wallhavenQueue = cleanSettings.wallhavenQueue.slice(0, 10);
                }
                if (cleanSettings.wallhavenHistory && cleanSettings.wallhavenHistory.length > 10) {
                    cleanSettings.wallhavenHistory = cleanSettings.wallhavenHistory.slice(-10);
                }

                const cleanGallery = gallery.map(item => {
                    const entry = { ...item };
                    delete entry.thumb;
                    return entry;
                });

                for (let i = 0; i < gallery.length; i++) {
                    const item = gallery[i];
                    btnExport.innerHTML = `Exporting (${i + 1}/${gallery.length})...`;
                    await new Promise(r => setTimeout(r, 0));

                    let blob = null;
                    if (item.type === 'local') {
                        blob = await idb.get(item.id);
                    } else if (item.url) {
                        blob = await idb.get(item.id);
                    }

                    if (blob) {
                        zipFiles.push({
                            name: `images/${item.id}`,
                            blob
                        });
                    }
                }

                const timerData = await new Promise(res => 
                    chrome.storage.local.get(['nova_timer_settings', 'nova_timer_state'], res)
                );

                const configObj = { 
                    version: getAppVersion(), 
                    settings: cleanSettings, 
                    gallery: cleanGallery, 
                    timerSettings: timerData.nova_timer_settings,
                    timerState: timerData.nova_timer_state
                };

                const configString = JSON.stringify(configObj);
                const configBytes = new TextEncoder().encode(configString);
                zipFiles.unshift({
                    name: "config.json",
                    data: configBytes
                });

                btnExport.innerHTML = "Creating ZIP...";
                await new Promise(r => setTimeout(r, 0));

                const zipBlob = await createZipAsync(zipFiles);
                const downloadUrl = URL.createObjectURL(zipBlob);
                
                const downloadAnchorNode = document.createElement('a');
                downloadAnchorNode.setAttribute("href", downloadUrl);
                downloadAnchorNode.setAttribute("download", "novaperdanga_backup.zip");
                document.body.appendChild(downloadAnchorNode);
                downloadAnchorNode.click();
                document.body.removeChild(downloadAnchorNode);
                
                setTimeout(() => URL.revokeObjectURL(downloadUrl), 5000);
                
                btnExport.innerHTML = "Success ✓";
                btnExport.style.color = "var(--accent-green)";
            } catch (err) {
                btnExport.innerHTML = "Error!";
                btnExport.style.color = "var(--accent-red)";
            }
            
            setTimeout(() => { 
                btnExport.innerHTML = origText; 
                btnExport.style.color = ""; 
                btnExport.style.pointerEvents = "auto"; 
            }, 2000);
        });
    }

    const inputImport = document.getElementById('i_import');
    if (inputImport) {
        inputImport.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const btnLabel = document.getElementById('b_import_label');
            const origText = btnLabel ? btnLabel.innerHTML : '';
            if (btnLabel) {
                btnLabel.innerHTML = "Importing..."; 
                btnLabel.style.pointerEvents = "none";
            }

            try {
                const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
                const isZip = (head[0] === 0x50 && head[1] === 0x4B && head[2] === 0x03 && head[3] === 0x04) || file.name.endsWith('.zip');

                const commitBackup = async (importedData, preparedBlobs, preparedThumbs, preparedGallery) => {
                    const sanitizedSettings = sanitizeImportedSettings(importedData.settings);
                    clearDerivedCaches();
                    if (preparedGallery !== null) {
                        await idb.clear();
                        await idb.clearThumbs();
                        for (const [id, blob] of preparedBlobs) {
                            await idb.set(id, blob);
                        }
                        for (const [id, thumb] of preparedThumbs) {
                            await idb.setThumb(id, thumb);
                        }
                        await storage.setGallery(preparedGallery);
                    }
                    if (sanitizedSettings) await storage.setSettings(sanitizedSettings);
                    const sanitizedTimerSettings = sanitizeImportedTimerSettings(importedData.timerSettings);
                    if (sanitizedTimerSettings) {
                        await chrome.storage.local.set({ nova_timer_settings: sanitizedTimerSettings });
                    }
                    const sanitizedTimerState = sanitizeImportedTimerState(
                        importedData.timerState,
                        sanitizedTimerSettings?.timerDuration || 600
                    );
                    if (sanitizedTimerState) {
                        await chrome.storage.local.set({ nova_timer_state: sanitizedTimerState });
                    }
                };

                if (isZip) {
                    if (btnLabel) btnLabel.innerHTML = "Reading ZIP...";
                    await new Promise(r => setTimeout(r, 0));

                    const files = await parseZip(file);
                    if (!files['config.json']) throw new Error("Missing config.json in backup archive");

                    const configText = new TextDecoder().decode(files['config.json']);
                    const importedData = JSON.parse(configText);
                    if (!importedData || typeof importedData !== 'object') throw new Error("Invalid backup payload");
                    if (importedData.gallery !== undefined && !Array.isArray(importedData.gallery)) {
                        throw new Error("Invalid gallery payload");
                    }

                    const preparedBlobs = [];
                    const preparedThumbs = [];
                    let preparedGallery = null;

                    if (Array.isArray(importedData.gallery)) {
                        preparedGallery = [];
                        const total = importedData.gallery.length;
                        for (let i = 0; i < total; i++) {
                            const item = sanitizeGalleryItem(importedData.gallery[i]);
                            if (!item) {
                                continue;
                            }
                            if (btnLabel) btnLabel.innerHTML = `Importing (${i + 1}/${total})...`;
                            await new Promise(r => setTimeout(r, 0));

                            const imgKey = `images/${item.id}`;
                            if (files[imgKey]) {
                                const imgData = files[imgKey];
                                let mime = 'image/jpeg';
                                if (imgData[0] === 0x89 && imgData[1] === 0x50 && imgData[2] === 0x4E && imgData[3] === 0x47) mime = 'image/png';
                                else if (imgData[0] === 0x52 && imgData[1] === 0x49 && imgData[2] === 0x46 && imgData[3] === 0x46) mime = 'image/webp';
                                else if (imgData[0] === 0x47 && imgData[1] === 0x49 && imgData[2] === 0x46) mime = 'image/gif';

                                const blob = new Blob([imgData], { type: mime });
                                preparedBlobs.push([item.id, blob]);

                                const meta = await generateThumbnailMeta(blob);
                                if (meta) {
                                    preparedThumbs.push([item.id, meta.thumb]);
                                    if (!item.width) item.width = meta.width;
                                    if (!item.height) item.height = meta.height;
                                }
                            } else if (item.thumb && item.thumb.startsWith('data:')) {
                                preparedThumbs.push([item.id, item.thumb]);
                            }
                            if (item.thumb && item.thumb.startsWith('data:')) {
                                delete item.thumb;
                            }
                            preparedGallery.push(item);
                        }
                    }

                    await commitBackup(importedData, preparedBlobs, preparedThumbs, preparedGallery);
                } else {
                    const fileContent = await file.text();
                    await new Promise(r => setTimeout(r, 10));

                    const importedData = JSON.parse(fileContent);
                    if (!importedData || typeof importedData !== 'object') throw new Error("Invalid backup payload");
                    if (importedData.gallery !== undefined && !Array.isArray(importedData.gallery)) {
                        throw new Error("Invalid gallery payload");
                    }

                    const preparedBlobs = [];
                    const preparedThumbs = [];
                    const preparedGallery = Array.isArray(importedData.gallery)
                        ? importedData.gallery.map(sanitizeGalleryItem).filter(Boolean)
                        : null;

                    if (preparedGallery) {
                        for (const gItem of preparedGallery) {
                            if (gItem.thumb && gItem.thumb.startsWith('data:')) {
                                preparedThumbs.push([gItem.id, gItem.thumb]);
                                delete gItem.thumb;
                            }
                        }
                    }

                    if (importedData.images && typeof importedData.images === 'object') {
                        const imageEntries = Object.entries(importedData.images);
                        for (let i = 0; i < imageEntries.length; i++) {
                            const [id, base64] = imageEntries[i];
                            if (typeof base64 !== 'string' || !RASTER_DATA_URL_RE.test(base64)) continue;
                            if (btnLabel) btnLabel.innerHTML = `Importing (${i + 1}/${imageEntries.length})...`;
                            await new Promise(r => setTimeout(r, 0));

                            const blob = await base64ToBlob(base64);
                            preparedBlobs.push([id, blob]);

                            if (preparedGallery) {
                                const gItem = preparedGallery.find(g => g.id === id);
                                if (gItem && !preparedThumbs.some(([tid]) => tid === id)) {
                                    const meta = await generateThumbnailMeta(blob);
                                    if (meta) {
                                        preparedThumbs.push([id, meta.thumb]);
                                        if (!gItem.width) gItem.width = meta.width;
                                        if (!gItem.height) gItem.height = meta.height;
                                    }
                                }
                            }
                        }
                    }

                    await commitBackup(importedData, preparedBlobs, preparedThumbs, preparedGallery);
                }

                if (btnLabel) {
                    btnLabel.innerHTML = "Success! Reloading...";
                    btnLabel.style.color = "var(--accent-green)";
                }
                setTimeout(() => window.location.reload(), 1200);
            } catch (err) {
                console.error('Backup import failed:', err);
                showToast(err?.message || 'Invalid backup file');
                if (btnLabel) {
                    btnLabel.innerHTML = "Invalid File";
                    btnLabel.style.color = "var(--accent-red)";
                    setTimeout(() => { 
                        btnLabel.innerHTML = origText; 
                        btnLabel.style.pointerEvents = "auto"; 
                        btnLabel.style.color = "";
                    }, 2000);
                }
            }

            e.target.value = '';
        });
    }
}
