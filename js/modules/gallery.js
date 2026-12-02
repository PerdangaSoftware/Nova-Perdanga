import state, { emit, on, defaultSettings } from './state.js';
import { storage, idb } from './storage.js';
import { createZip, parseZip, generateThumbnail, base64ToBlob } from './utils.js';
import { loadBackground, preCalculateNextBackground } from './background.js';
import { sanitizeSettings, sanitizeHttpUrl, sanitizeDataImageUrl, sanitizeTimerSettings, sanitizeTimerState } from './sanitize.js';

export async function renderGallery() {
    const counterEl = document.getElementById('gallery-count');
    if (counterEl) {
        const gallery = await storage.getGallery();
        counterEl.textContent = gallery.length;
    }
}

export async function uploadLocalImages(files) {
    if (!files || !files.length) return;
    const settings = state.settings;
    const gallery = await storage.getGallery();
    
    for (const file of files) {
        const thumb = await generateThumbnail(file);
        const newImg = { 
            id: 'img_' + Date.now() + Math.random().toString(36).substring(2, 7), 
            thumb: thumb, 
            type: 'local', 
            positionY: 50 
        };
        await idb.set(newImg.id, file); 
        gallery.unshift(newImg);
        settings.selectedLocalBg = newImg.id;
    }
    
    await storage.setGallery(gallery);
    await storage.setSettings(settings);
    renderGallery();
    if (settings.bgType === 'local') loadBackground(false, false);
    emit('preview:sync');
}

export async function downloadAllWallpapersZip(btnElement = null) {
    const gallery = await storage.getGallery();
    if (!gallery || gallery.length === 0) return;

    const btn = btnElement || document.getElementById('b_drawer_download_all_local') || document.getElementById('b_download_all_local');
    const origText = btn ? btn.innerHTML : '';
    if (btn) {
        btn.style.pointerEvents = 'none';
        btn.disabled = true;
    }

    try {
        const filesToZip = [];
        const usedNames = new Set();

        for (let i = 0; i < gallery.length; i++) {
            if (btn) btn.textContent = `Packaging (${i + 1}/${gallery.length})...`;
            await new Promise(r => setTimeout(r, 10));

            const item = gallery[i];
            let blob = null;
            let filename = '';

            if (item.type === 'local') {
                blob = await idb.get(item.id);
                if (!blob && item.thumb && item.thumb.startsWith('data:')) {
                    blob = await base64ToBlob(item.thumb);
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

                const arrayBuffer = await blob.arrayBuffer();
                filesToZip.push({ name: finalName, data: new Uint8Array(arrayBuffer) });
            }
        }

        if (filesToZip.length === 0) throw new Error("No wallpapers found");

        if (btn) btn.textContent = "Creating ZIP...";
        await new Promise(r => setTimeout(r, 10));

        const zipBlob = createZip(filesToZip);
        const zipUrl = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = zipUrl;
        a.download = `Nova_Wallpapers_${Date.now()}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(zipUrl), 10000);

        if (btn) {
            btn.textContent = "Saved ✓";
            btn.style.color = "var(--accent-green)";
        }
    } catch (e) {
        if (btn) {
            btn.textContent = "Error!";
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
    on('gallery:updated', () => renderGallery());

    const drawerUpload = document.getElementById('i_drawer_local_upload');
    if (drawerUpload) {
        drawerUpload.addEventListener('change', async (e) => {
            const files = e.target.files;
            if (!files.length) return;
            await uploadLocalImages(files);
            e.target.value = '';
        });
    }

    const btnDownloadAllLocal = document.getElementById('b_drawer_download_all_local') || document.getElementById('b_download_all_local');
    if (btnDownloadAllLocal) {
        btnDownloadAllLocal.addEventListener('click', async () => {
            await downloadAllWallpapersZip(btnDownloadAllLocal);
        });
    }

    const btnExport = document.getElementById('b_export');
    if (btnExport) {
        btnExport.addEventListener('click', async () => {
            const origText = btnExport.innerHTML;
            btnExport.textContent = "Exporting..."; 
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
                    btnExport.textContent = `Exporting (${i + 1}/${gallery.length})...`;
                    await new Promise(r => setTimeout(r, 0));

                    let blob = null;
                    if (item.type === 'local') {
                        blob = await idb.get(item.id);
                    } else if (item.url) {
                        blob = await idb.get(item.id);
                    }

                    if (blob) {
                        const arrayBuffer = await blob.arrayBuffer();
                        zipFiles.push({
                            name: `images/${item.id}`,
                            data: new Uint8Array(arrayBuffer)
                        });
                    }
                }

                const timerData = await new Promise(res => 
                    chrome.storage.local.get(['nova_timer_settings', 'nova_timer_state'], res)
                );

                const configObj = { 
                    version: "1.4", 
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

                btnExport.textContent = "Creating ZIP...";
                await new Promise(r => setTimeout(r, 0));

                const zipBlob = createZip(zipFiles);
                const downloadUrl = URL.createObjectURL(zipBlob);
                
                const downloadAnchorNode = document.createElement('a');
                downloadAnchorNode.setAttribute("href", downloadUrl);
                downloadAnchorNode.setAttribute("download", "novaperdanga_backup.zip");
                document.body.appendChild(downloadAnchorNode);
                downloadAnchorNode.click();
                document.body.removeChild(downloadAnchorNode);
                
                setTimeout(() => URL.revokeObjectURL(downloadUrl), 5000);
                
                btnExport.textContent = "Success ✓";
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
                btnLabel.textContent = "Importing..."; 
                btnLabel.style.pointerEvents = "none";
            }

            try {
                const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
                const isZip = (head[0] === 0x50 && head[1] === 0x4B && head[2] === 0x03 && head[3] === 0x04) || file.name.endsWith('.zip');

                if (isZip) {
                    if (btnLabel) btnLabel.textContent = "Reading ZIP...";
                    await new Promise(r => setTimeout(r, 0));

                    const files = await parseZip(file);
                    if (!files['config.json']) throw new Error("Missing config.json in backup archive");

                    const configText = new TextDecoder().decode(files['config.json']);
                    const importedData = JSON.parse(configText);
                    if (!importedData || typeof importedData !== 'object') throw new Error('Invalid config');

                    if (importedData.settings && typeof importedData.settings === 'object') {
                        await storage.setSettings(sanitizeSettings(importedData.settings, defaultSettings));
                    }
                    if (importedData.timerSettings && typeof importedData.timerSettings === 'object' && !Array.isArray(importedData.timerSettings)) {
                        await chrome.storage.local.set({ nova_timer_settings: sanitizeTimerSettings(importedData.timerSettings) });
                    }
                    if (importedData.timerState && typeof importedData.timerState === 'object' && !Array.isArray(importedData.timerState)) {
                        await chrome.storage.local.set({ nova_timer_state: sanitizeTimerState(importedData.timerState) });
                    }

                    if (Array.isArray(importedData.gallery)) {
                        const safeGallery = [];
                        const total = importedData.gallery.length;
                        for (let i = 0; i < total; i++) {
                            const rawItem = importedData.gallery[i];
                            if (!rawItem || typeof rawItem !== 'object') continue;
                            const item = {
                                id: String(rawItem.id || '').slice(0, 120),
                                type: rawItem.type === 'wallhaven' ? 'wallhaven' : 'local',
                                positionY: Number.isFinite(Number(rawItem.positionY)) ? Math.min(100, Math.max(0, Number(rawItem.positionY))) : 50
                            };
                            if (!item.id) continue;
                            if (typeof rawItem.url === 'string') {
                                const safeUrl = sanitizeHttpUrl(rawItem.url, { allowEmpty: true });
                                if (safeUrl) item.url = safeUrl;
                            }
                            if (typeof rawItem.thumb === 'string') {
                                const safeDataThumb = sanitizeDataImageUrl(rawItem.thumb);
                                if (safeDataThumb) item.thumb = safeDataThumb;
                                else {
                                    const safeThumb = sanitizeHttpUrl(rawItem.thumb, { allowEmpty: true });
                                    if (safeThumb) item.thumb = safeThumb;
                                }
                            }

                            if (btnLabel) btnLabel.textContent = `Importing (${i + 1}/${total})...`;
                            await new Promise(r => setTimeout(r, 0));

                            const imgKey = `images/${item.id}`;
                            if (files[imgKey]) {
                                const imgData = files[imgKey];
                                
                                let mime = 'image/jpeg';
                                if (imgData[0] === 0x89 && imgData[1] === 0x50 && imgData[2] === 0x4E && imgData[3] === 0x47) mime = 'image/png';
                                else if (imgData[0] === 0x52 && imgData[1] === 0x49 && imgData[2] === 0x46 && imgData[3] === 0x46) mime = 'image/webp';
                                else if (imgData[0] === 0x47 && imgData[1] === 0x49 && imgData[2] === 0x46) mime = 'image/gif';

                                const blob = new Blob([imgData], { type: mime });
                                await idb.set(item.id, blob);

                                item.thumb = await generateThumbnail(blob);
                            }
                            if (item.type === 'wallhaven' && !item.url && !item.thumb) continue;
                            safeGallery.push(item);
                        }
                        await storage.setGallery(safeGallery);
                    }
                } else {
                    const fileContent = await file.text();
                    await new Promise(r => setTimeout(r, 10)); 
                    
                    const importedData = JSON.parse(fileContent);
                    if (!importedData || typeof importedData !== 'object') throw new Error('Invalid config');

                    if (importedData.settings && typeof importedData.settings === 'object') {
                        await storage.setSettings(sanitizeSettings(importedData.settings, defaultSettings));
                    }
                    if (importedData.timerSettings && typeof importedData.timerSettings === 'object' && !Array.isArray(importedData.timerSettings)) {
                        await chrome.storage.local.set({ nova_timer_settings: sanitizeTimerSettings(importedData.timerSettings) });
                    }
                    if (importedData.timerState && typeof importedData.timerState === 'object' && !Array.isArray(importedData.timerState)) {
                        await chrome.storage.local.set({ nova_timer_state: sanitizeTimerState(importedData.timerState) });
                    }

                    const galleryMap = new Map();
                    if (Array.isArray(importedData.gallery)) {
                        for (const rawItem of importedData.gallery) {
                            if (!rawItem || typeof rawItem !== 'object') continue;
                            const id = String(rawItem.id || '').slice(0, 120);
                            if (!id) continue;
                            const item = {
                                id,
                                type: rawItem.type === 'wallhaven' ? 'wallhaven' : 'local',
                                positionY: Number.isFinite(Number(rawItem.positionY)) ? Math.min(100, Math.max(0, Number(rawItem.positionY))) : 50
                            };
                            if (typeof rawItem.url === 'string') {
                                const safeUrl = sanitizeHttpUrl(rawItem.url, { allowEmpty: true });
                                if (safeUrl) item.url = safeUrl;
                            }
                            if (typeof rawItem.thumb === 'string') {
                                const safeDataThumb = sanitizeDataImageUrl(rawItem.thumb);
                                if (safeDataThumb) item.thumb = safeDataThumb;
                                else {
                                    const safeThumb = sanitizeHttpUrl(rawItem.thumb, { allowEmpty: true });
                                    if (safeThumb) item.thumb = safeThumb;
                                }
                            }
                            galleryMap.set(id, item);
                        }
                    }

                    if (importedData.images && typeof importedData.images === 'object' && !Array.isArray(importedData.images)) {
                        const imageEntries = Object.entries(importedData.images);
                        for (let i = 0; i < imageEntries.length; i++) {
                            const [rawId, base64] = imageEntries[i];
                            const id = String(rawId || '').slice(0, 120);
                            const safeBase64 = sanitizeDataImageUrl(base64, 15_000_000);
                            if (!id || !safeBase64) continue;
                            if (btnLabel) btnLabel.textContent = `Importing (${i + 1}/${imageEntries.length})...`;
                            await new Promise(r => setTimeout(r, 0));

                            const blob = await base64ToBlob(safeBase64);
                            await idb.set(id, blob);

                            const gItem = galleryMap.get(id);
                            if (gItem && (!gItem.thumb || !gItem.thumb.startsWith('data:image/'))) {
                                gItem.thumb = await generateThumbnail(blob);
                            }
                        }
                    }

                    if (galleryMap.size > 0) {
                        const safeGallery = Array.from(galleryMap.values()).filter(item => item.type !== 'wallhaven' || item.url || item.thumb);
                        await storage.setGallery(safeGallery);
                    }
                }

                if (btnLabel) {
                    btnLabel.textContent = "Success! Reloading...";
                    btnLabel.style.color = "var(--accent-green)";
                }
                setTimeout(() => window.location.reload(), 1200);
            } catch (err) {
                console.error('Nova: import failed', err);
                if (btnLabel) {
                    btnLabel.textContent = "Invalid File";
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
