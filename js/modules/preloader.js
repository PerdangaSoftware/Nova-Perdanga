import state from './state.js';
import { idb } from './storage.js';

export const BackgroundPreloader = (() => {
    const queue = new Map();
    const lruCache = new Map();
    const MAX_LRU = 12;

    const addToLru = (key, data) => {
        if (lruCache.has(key)) {
            lruCache.delete(key);
        } else if (lruCache.size >= MAX_LRU) {
            for (const oldestKey of lruCache.keys()) {
                const evicted = lruCache.get(oldestKey);
                if (evicted && evicted.objectUrl && evicted.objectUrl === state.activeObjectUrl) {
                    continue;
                }
                if (evicted && evicted.objectUrl && evicted.objectUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(evicted.objectUrl);
                }
                lruCache.delete(oldestKey);
                break;
            }
        }
        lruCache.set(key, data);
    };

    const preload = (url, highPriority = false) => {
        if (!url || !url.startsWith('http')) return null;
        if (lruCache.has(url)) {
            const data = lruCache.get(url);
            lruCache.delete(url);
            lruCache.set(url, data);
            return Promise.resolve(data);
        }
        if (queue.has(url)) return queue.get(url).promise;

        const controller = new AbortController();
        const promise = (async () => {
            try {
                const res = await fetch(url, { priority: highPriority ? 'high' : 'low', signal: controller.signal });
                if (!res.ok) throw new Error("Fetch failed");
                const blob = await res.blob();
                if (controller.signal.aborted) {
                    queue.delete(url);
                    return null;
                }
                const objectUrl = URL.createObjectURL(blob);
                
                const img = new Image();
                img.src = objectUrl;
                await img.decode().catch(() => null);
                if (controller.signal.aborted) {
                    URL.revokeObjectURL(objectUrl);
                    queue.delete(url);
                    return null;
                }
                
                const result = { objectUrl, blob };
                addToLru(url, result);
                queue.delete(url);
                return result;
            } catch (e) {
                queue.delete(url);
                if (e && e.name === 'AbortError') return null;
                return { objectUrl: url, blob: null };
            }
        })();

        queue.set(url, { promise, controller });
        return promise;
    };

    const preloadLocal = (id, existingBlob = null) => {
        if (!id) return null;
        if (lruCache.has(id)) {
            const data = lruCache.get(id);
            lruCache.delete(id);
            lruCache.set(id, data);
            return Promise.resolve(data);
        }
        if (queue.has(id)) return queue.get(id).promise;

        const promise = (async () => {
            try {
                let blob = existingBlob;
                if (!blob) {
                    blob = await idb.get(id);
                }
                if (!blob) {
                    queue.delete(id);
                    return null;
                }
                const objectUrl = URL.createObjectURL(blob);
                const img = new Image();
                img.src = objectUrl;
                await img.decode().catch(() => null);
                const result = { objectUrl, blob };
                addToLru(id, result);
                queue.delete(id);
                return result;
            } catch (e) {
                queue.delete(id);
                return null;
            }
        })();

        queue.set(id, { promise, controller: null });
        return promise;
    };

    const get = (key) => {
        if (!key) return null;
        if (lruCache.has(key)) {
            const data = lruCache.get(key);
            lruCache.delete(key);
            lruCache.set(key, data);
            return Promise.resolve(data);
        }
        if (queue.has(key)) {
            return queue.get(key).promise;
        }
        return null;
    };

    const ownsUrl = (url) => {
        if (!url) return false;
        for (const entry of lruCache.values()) {
            if (entry && entry.objectUrl === url) return true;
        }
        return false;
    };

    const maintain = (activeUrls) => {
        if (!Array.isArray(activeUrls)) return;
        for (const [url, entry] of queue.entries()) {
            if (!activeUrls.includes(url)) {
                if (entry.controller) entry.controller.abort();
                queue.delete(url);
            }
        }
    };

    return { preload, preloadLocal, get, ownsUrl, maintain };
})();

export default BackgroundPreloader;