(() => {
    try {
        if ('scrollRestoration' in history) {
            history.scrollRestoration = 'manual';
        }
        let snapshot = null;
        try {
            const raw = localStorage.getItem('nova_snapshot');
            if (raw) snapshot = JSON.parse(raw);
        } catch {}

        let s = snapshot?.settings || null;
        if (!s) {
            try {
                const cached = localStorage.getItem('nova_settings_cache');
                if (cached) s = JSON.parse(cached);
            } catch {}
        }
        if (!s) s = {};

        const isSettingsOpen = snapshot?.ui?.settingsOpen ?? (localStorage.getItem('nova_settings_open') === '1');
        const isDrawerOpen = snapshot?.ui?.drawerOpen ?? (localStorage.getItem('nova_drawer_open') === '1');
        const isZenMode = snapshot?.ui?.zenMode ?? (localStorage.getItem('nova_zen_mode') === '1');

        if (isSettingsOpen) {
            document.documentElement.classList.add('init-settings-open');
        }
        if (isDrawerOpen) {
            document.documentElement.classList.add('init-drawer-open');
        }
        if (isZenMode) {
            document.documentElement.classList.add('zen-mode');
        }
        if (s.bgType === 'local') {
            document.documentElement.classList.add('init-bg-local');
        }

        const getBoolSetting = (snapVal, key, defaultVal) => {
            if (snapVal !== undefined) return snapVal;
            const val = localStorage.getItem(key);
            return val !== null ? val === 'true' : defaultVal;
        };

        const timeEnabled = getBoolSetting(s.timeEnabled, 'nova_time_enabled', true);
        const dateEnabled = getBoolSetting(s.dateEnabled, 'nova_date_enabled', true);
        const weatherEnabled = getBoolSetting(s.weatherEnabled, 'nova_weather_enabled', true);
        const greetingsEnabled = getBoolSetting(s.greetingsEnabled, 'nova_greetings_enabled', true);

        let hideCss = '';
        if (!timeEnabled) hideCss += 'html:not(.ready) #time { display: none !important; }\n';
        if (!dateEnabled) hideCss += 'html:not(.ready) #date { display: none !important; }\n';
        if (!weatherEnabled) hideCss += 'html:not(.ready) #weather { display: none !important; }\n';
        if (!greetingsEnabled) hideCss += 'html:not(.ready) #greeting { display: none !important; }\n';
        if (!s.shortcutsEnabled) hideCss += 'html:not(.ready) #shortcuts-bar, html:not(.ready) #shortcuts-position-wrapper, html:not(.ready) #shortcuts-size-wrapper { display: none !important; }\n';
        if (s.bgType === 'local') {
            hideCss += 'html:not(.ready) #local-order-wrapper { display: flex !important; }\n';
            hideCss += 'html:not(.ready) #drawer-search-bar, html:not(.ready) #b_drawer_filter_toggle, html:not(.ready) #drawer-quick-filters, html:not(.ready) #b_drawer_save, html:not(.ready) #drawer-wh-details-card { display: none !important; }\n';
            hideCss += 'html:not(.ready) #drawer-local-upload-card, html:not(.ready) #drawer-local-actions, html:not(.ready) #drawer-local-pos-card { display: block !important; }\n';
            const localTotal = parseInt(localStorage.getItem('nova_gallery_count') || '0');
            const localOffset = parseInt(localStorage.getItem('nova_local_preview_offset') || '0');
            if (localTotal > 0) {
                const countOnPage = Math.min(10, Math.max(1, localTotal - localOffset));
                const rows = Math.ceil(countOnPage / 2);
                const approxHeight = rows * 88 + (rows - 1) * 8;
                hideCss += `html:not(.ready) #wallhaven-preview-grid { min-height: ${approxHeight}px; }\n`;
            }
        } else {
            let whCount = 10;
            try {
                const pool = JSON.parse(localStorage.getItem('nova_wh_pool') || '[]');
                if (Array.isArray(pool) && pool.length > 0) {
                    const whOff = parseInt(localStorage.getItem('nova_wh_preview_offset') || '0');
                    const onPage = Math.min(10, Math.max(1, pool.length - whOff));
                    whCount = onPage;
                }
            } catch {}
            const whRows = Math.ceil(whCount / 2);
            const whHeight = whRows * 88 + (whRows - 1) * 8;
            hideCss += `html:not(.ready) #wallhaven-preview-grid { min-height: ${whHeight}px; }\n`;
        }
        if (localStorage.getItem('nova_wh_tags_collapsed') === '1') {
            hideCss += 'html:not(.ready) #drawer-wh-tags { display: none !important; }\n';
        }
        if (localStorage.getItem('nova_wh_color_collapsed') === '1') {
            hideCss += 'html:not(.ready) #wallhaven-color-grid { display: none !important; }\n';
        }
        if (localStorage.getItem('nova_local_pos_collapsed') === '1') {
            hideCss += 'html:not(.ready) #drawer-local-pos-wrap { display: none !important; }\n';
        }
        if (s.searchAutoColor === false) {
            hideCss += 'html:not(.ready) #manual-color-wrapper { display: flex !important; }\n';
        } else if (s.searchAutoColor === true) {
            hideCss += 'html:not(.ready) #manual-color-wrapper { display: none !important; }\n';
        }

        const GOOGLE_FONT_SPECS = {
            'Cinzel': 'Cinzel:wght@400;500;600',
            'Comfortaa': 'Comfortaa:wght@300;400;500',
            'Cormorant Garamond': 'Cormorant+Garamond:ital,wght@0,400;0,500;1,400',
            'Inter': 'Inter:wght@300;400;500',
            'JetBrains Mono': 'JetBrains+Mono:wght@300;400;500',
            'Manrope': 'Manrope:wght@300;400;500',
            'Montserrat': 'Montserrat:wght@300;400;500',
            'Onest': 'Onest:wght@300;400;500',
            'Outfit': 'Outfit:wght@300;400;500',
            'Playfair Display': 'Playfair+Display:wght@400;500',
            'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@300;400;500',
            'Roboto Flex': 'Roboto+Flex:opsz,wght@8..144,300;8..144,400;8..144,500',
            'Roboto Mono': 'Roboto+Mono:wght@300;400',
            'Space Grotesk': 'Space+Grotesk:wght@300;400;500',
            'Unbounded': 'Unbounded:wght@300;400;500'
        };

        const loadNovaFont = (fontCss) => {
            const match = typeof fontCss === 'string' ? fontCss.match(/['"]([^'"]+)['"]/) : null;
            const fontName = match ? match[1] : '';
            const spec = GOOGLE_FONT_SPECS[fontName];
            let link = document.getElementById('nova-dynamic-font');
            if (!spec) {
                if (link) link.remove();
                return;
            }
            const href = `https://fonts.googleapis.com/css2?family=${spec}&display=swap`;
            if (link && link.href === href) return;
            if (!link) {
                link = document.createElement('link');
                link.id = 'nova-dynamic-font';
                link.rel = 'stylesheet';
                document.head.appendChild(link);
            }
            link.href = href;
            if (document.fonts && document.fonts.load) {
                document.fonts.load(`400 16px "${fontName}"`).catch(() => {});
                document.fonts.load(`300 16px "${fontName}"`).catch(() => {});
                document.fonts.load(`500 16px "${fontName}"`).catch(() => {});
            }
        };
        window.loadNovaFont = loadNovaFont;

        const rawFont = s.font || localStorage.getItem('nova_font_cache') || "'Outfit', sans-serif";
        const cachedFont = (typeof rawFont === 'string' && !/[;{}<>]/.test(rawFont)) ? rawFont : "'Outfit', sans-serif";
        if (cachedFont) {
            hideCss += `:root { --font-family: ${cachedFont}; }\n`;
            loadNovaFont(cachedFont);
        }

        if (typeof s.textColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.textColor)) {
            hideCss += `:root { --text-color: ${s.textColor}; }\n`;
        }
        if (s.bgBlur !== undefined) hideCss += `:root { --bg-blur: ${Number(s.bgBlur) || 0}px; }\n`;
        if (s.searchBlur !== undefined) hideCss += `:root { --search-blur: ${Number(s.searchBlur) || 0}px; }\n`;
        if (s.searchBgOpacity !== undefined) hideCss += `:root { --search-bg-opacity: ${(Number(s.searchBgOpacity) || 0) / 100}; }\n`;
        if (s.bgBrightness !== undefined) hideCss += `:root { --bg-brightness: ${(Number(s.bgBrightness) || 100) / 100}; }\n`;
        if (s.bgFade !== undefined) hideCss += `:root { --bg-fade: ${Number(s.bgFade) || 0}ms; }\n`;
        if (s.searchWidth !== undefined) hideCss += `:root { --search-width: ${Number(s.searchWidth) || 500}px; }\n`;
        if (s.searchFontSize !== undefined) hideCss += `:root { --search-font-size: ${(Number(s.searchFontSize) || 12) / 10}rem; }\n`;
        if (s.clockSize !== undefined) hideCss += `:root { --clock-size: ${(Number(s.clockSize) || 80) / 10}rem; }\n`;
        if (s.dateSize !== undefined) hideCss += `:root { --date-size: ${(Number(s.dateSize) || 15) / 10}rem; }\n`;
        if (s.greetingSize !== undefined) hideCss += `:root { --greeting-size: ${(Number(s.greetingSize) || 25) / 10}rem; }\n`;
        if (s.weatherSize !== undefined) hideCss += `:root { --weather-size: ${(Number(s.weatherSize) || 11) / 10}rem; }\n`;

        if (s.searchAutoColor === false && typeof s.searchBgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.searchBgColor)) {
            const hex = s.searchBgColor;
            const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
            if (!isNaN(r)) {
                hideCss += `:root { --search-bg-r: ${r}; --search-bg-g: ${g}; --search-bg-b: ${b}; --palette-r: ${r}; --palette-g: ${g}; --palette-b: ${b}; --palette-accent-r: ${r}; --palette-accent-g: ${g}; --palette-accent-b: ${b}; --palette-accent: rgb(${r}, ${g}, ${b}); --palette-glow: rgba(${r}, ${g}, ${b}, 0.35); --palette-border: rgba(${r}, ${g}, ${b}, 0.3); --palette-glass: rgba(${r}, ${g}, ${b}, var(--search-bg-opacity, 0.25)); }\n`;
            }
        } else {
            const preferStartupColor = (s.bgFrequency === 'every_tab');
            const savedColor = preferStartupColor
                ? (localStorage.getItem('nova_startup_bg_color') || localStorage.getItem('nova_active_palette'))
                : (localStorage.getItem('nova_active_palette') || localStorage.getItem('nova_startup_bg_color'));
            if (savedColor) {
                try {
                    const c = JSON.parse(savedColor);
                    const amb = c.ambient || c;
                    const acc = c.accent || c;
                    hideCss += `:root { --search-bg-r: ${amb.r}; --search-bg-g: ${amb.g}; --search-bg-b: ${amb.b}; --palette-r: ${amb.r}; --palette-g: ${amb.g}; --palette-b: ${amb.b}; --palette-accent-r: ${acc.r}; --palette-accent-g: ${acc.g}; --palette-accent-b: ${acc.b}; --palette-accent: rgb(${acc.r}, ${acc.g}, ${acc.b}); --palette-glow: rgba(${acc.r}, ${acc.g}, ${acc.b}, 0.35); --palette-border: rgba(${acc.r}, ${acc.g}, ${acc.b}, 0.3); --palette-glass: rgba(${amb.r}, ${amb.g}, ${amb.b}, var(--search-bg-opacity, 0.25)); }\n`;
                } catch {}
            }
        }

        let timerVol = 60;
        try {
            const rawTimer = localStorage.getItem('nova_timer_settings_cache');
            if (rawTimer) {
                const parsedTimer = JSON.parse(rawTimer);
                if (typeof parsedTimer.timerSoundVolume === 'number') timerVol = parsedTimer.timerSoundVolume;
            }
        } catch {}
        const startupPosVal = parseInt(localStorage.getItem('nova_startup_bg_pos') || String(s.bgPosition ?? 50), 10);
        const ranges = [
            ['i_search_width', s.searchWidth ?? 500, 300, 1000],
            ['i_search_font', s.searchFontSize ?? 12, 8, 24],
            ['i_search_blur', s.searchBlur ?? 10, 0, 30],
            ['i_search_opacity', s.searchBgOpacity ?? 25, 0, 100],
            ['i_clock_size', s.clockSize ?? 80, 40, 150],
            ['i_date_size', s.dateSize ?? 15, 10, 30],
            ['i_greeting_size', s.greetingSize ?? 25, 15, 50],
            ['i_weather_size', s.weatherSize ?? 11, 8, 25],
            ['i_drawer_local_pos', isNaN(startupPosVal) ? 50 : startupPosVal, 0, 100],
            ['i_blur', s.bgBlur ?? 0, 0, 20],
            ['i_brightness', s.bgBrightness ?? 100, 10, 100],
            ['i_fade', s.bgFade ?? 1000, 0, 3000],
            ['i_timer_volume', timerVol, 0, 100]
        ];
        for (const [id, val, min, max] of ranges) {
            const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
            hideCss += `#${id} { --slider-fill: ${pct}% !important; }\n`;
        }

        if (hideCss) {
            const style = document.createElement('style');
            style.id = 'startup-hide-css';
            style.textContent = hideCss;
            document.head.appendChild(style);
        }

        window.novaStartupBgPromise = new Promise((resolve) => {
            const startupBgId = localStorage.getItem('nova_startup_bg_id');
            const startupBgUrl = localStorage.getItem('nova_startup_bg');
            const startupBgType = localStorage.getItem('nova_startup_bg_type') || 'local';
            const startupBgPos = localStorage.getItem('nova_startup_bg_pos') || '50';

            const applyBgStyles = (url) => {
                const bgStyle = document.createElement('style');
                bgStyle.id = 'startup-bg-style';
                bgStyle.textContent = `#bg-1 { background-image: url('${url}'); background-position: center ${startupBgPos}%; }`;
                document.head.appendChild(bgStyle);
            };

            const resolveFallback = () => {
                if (startupBgUrl) applyBgStyles(startupBgUrl);
                resolve({ url: startupBgUrl, id: startupBgId });
            };

            if (startupBgId && startupBgType === 'local') {
                try {
                    const req = indexedDB.open('NovaPerdangaDB', 1);
                    req.onupgradeneeded = (e) => {
                        const db = e.target.result;
                        if (!db.objectStoreNames.contains('images')) {
                            db.createObjectStore('images');
                        }
                    };
                    req.onsuccess = (e) => {
                        try {
                            const db = e.target.result;
                            if (!db.objectStoreNames.contains('images')) {
                                resolveFallback();
                                return;
                            }
                            const tx = db.transaction('images', 'readonly');
                            const store = tx.objectStore('images');
                            const getReq = store.get(startupBgId);

                            getReq.onsuccess = () => {
                                if (getReq.result) {
                                    const url = URL.createObjectURL(getReq.result);
                                    applyBgStyles(url);
                                    resolve({ url, id: startupBgId });
                                } else {
                                    resolveFallback();
                                }
                            };
                            getReq.onerror = resolveFallback;
                        } catch {
                            resolveFallback();
                        }
                    };
                    req.onerror = resolveFallback;
                    req.onblocked = resolveFallback;
                } catch {
                    resolveFallback();
                }
            } else {
                resolveFallback();
            }
        });

    } catch (err) {
        console.error("Startup error:", err);
    }
})();
