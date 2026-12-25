# Nova-Perdanga Project Architecture & Structure

Architectural overview, directory layout, and module interactions of the Nova-Perdanga browser extension.

---

## 1. File & Directory Structure

```text
Nova-Perdanga 1.5/
├── index.html                       # Root New Tab page markup
├── manifest.json                    # Chrome Manifest V3 extension manifest
├── ARCHITECTURE.md                  # Project architecture guide (RU)
├── ARCHITECTURE.en.md               # Project architecture guide (EN)
├── README.md                        # Project overview and documentation
├── LICENSE                          # Project license
├── rules.md                         # Local development rules
├── .gitignore                       # Git ignore rules
├── assets/
│   ├── icons/                       # Extension graphics and icons
│   │   ├── icon-16.png              # 16×16 extension icon
│   │   ├── icon-32.png              # 32×32 extension icon
│   │   ├── icon-48.png              # 48×48 extension icon
│   │   ├── icon-128.png             # 128×128 extension icon
│   │   ├── NovaPerdanga.ico         # Page favicon
│   │   └── NovaPerdanga.png         # Extension logo
│   └── screenshots/                 # UI screenshots for documentation
├── css/
│   ├── main.css                     # Base styles, background, search, weather card, A11y, reduced-motion
│   ├── settings.css                 # Settings sidebar and hotkeys dialog styles
│   ├── drawer.css                   # Wallpaper Hub drawer, active card, and Zen mode styles
│   ├── timer.css                    # Floating timer widget styles
│   └── shortcuts.css                # Shortcuts bar and add/edit dialog styles
├── js/
│   ├── startup.js                   # Synchronous zero-frame script in <head>
│   ├── hydrate.js                   # Synchronous DOM hydration right after panel markup
│   ├── timer.js                     # Standalone timer / alarm widget
│   ├── main.js                      # Main entry point (ES Module Bootstrapper)
│   └── modules/                     # Isolated functional modules
│       ├── state.js                 # Central application state and event bus
│       ├── storage.js               # Persistence layer (IndexedDB + Chrome Storage + cross-tab sync)
│       ├── utils.js                 # Utilities (Toast, palette, ZIP STORE/DEFLATE, CRC32, Thumbnails)
│       ├── clock.js                 # Clock, date, greeting, and adaptive tick pausing in background tabs
│       ├── weather.js               # Geolocation, 4 weather providers, cache, and forecast card
│       ├── preloader.js             # In-memory wallpaper preloader (LRU)
│       ├── wallhaven.js             # Wallhaven API client, pagination, and deduplicated saving
│       ├── background.js            # Wallpaper switcher, crossfade, and next-background precalculation
│       ├── gallery.js               # Local gallery, file uploads, ZIP/JSON export & import
│       ├── search.js                # Search bar, bangs, suggestions, dynamic layout shift, and navigation
│       ├── shortcuts.js             # Quick access shortcuts bar, drag-and-drop, local favicons
│       ├── drawer.js                # Wallpaper Hub drawer controller and event delegation
│       ├── drawer-card.js           # Active ON SCREEN card, downloads, and ObjectURL cache
│       ├── drawer-local.js          # Local library preview grid
│       ├── drawer-wallhaven.js      # Wallhaven preview grid, filters, and tag loading
│       ├── settings.js              # Settings UI bindings, debounced sliders, palette, toggles
│       └── hotkeys.js               # Hotkeys, Zen mode, native help <dialog>
└── tests/
    └── core.test.js                 # Zero-dependency unit tests (node:test)
```

---

## 2. Page Boot Sequence

1. **Zero-Paint Phase (`js/startup.js` in `<head>`)**:
   - Runs synchronously before DOM parsing and the first paint frame.
   - Reads `nova_snapshot` and open-panel flags, adding `init-settings-open`, `init-drawer-open`, `zen-mode`, and `init-bg-local` classes to `<html>`.
   - Injects a dynamic `<link id="nova-dynamic-font">` for the selected Google Font from 15 supported fonts (`GOOGLE_FONT_SPECS`), falling back to `Outfit`.
   - Injects `#startup-hide-css`: sizing and palette CSS variables (in `every_tab` mode immediately uses `nova_startup_bg_color` of the precalculated next wallpaper), hidden widget states, collapsed drawer sections, `#local-order-wrapper`, `#manual-color-wrapper`, and slider fill states (including timer volume).
   - Creates a fault-tolerant `window.novaStartupBgPromise` (handling `onupgradeneeded`/`onblocked`) to resolve precalculated wallpapers into `#startup-bg-style` in parallel.

2. **Synchronous Hydration Phase (`js/hydrate.js`)**:
   - Executes synchronously right after `</aside>`, before first paint.
   - Populates settings controls and the `#nova-timer-settings` section (from `nova_timer_settings_cache`), preventing height shifts and scrollbar flicker.
   - Hydrates the drawer: active tab, counters, collapsed sections, `.wh-preview-item` buttons, `ON SCREEN` card, cached Wallhaven tags, clock, date, greeting, cached weather (including cached inline SVG `iconSvg` without emoji flash), and the shortcuts bar with `shortcuts-pos-*` positioning and local favicons (`/_favicon/`).

3. **DOM Initialization Phase (`js/main.js`)**:
   - Restores open panels (`toggleSettings(true)`, `toggleWhDrawer(true, false)` without prematurely re-rendering stale wallpapers).
   - On `DOMContentLoaded`, initializes modules, loads up-to-date settings from `chrome.storage.local` (`initSettings()`), enables cross-tab sync (`initStorageSync()`), applies settings to DOM, initializes shortcuts and weather, and awaits `loadBackground(false, true)`.
   - In the `finally` block, uses nested `requestAnimationFrame` calls to add `html.ready`, remove `init-*` classes, and remove `#startup-hide-css` and `#startup-bg-style`, re-enabling smooth CSS transitions.

---

## 3. Functional Modules (`js/modules/`)

### `state.js`
* **Role**: Single Source of Truth and event bus.
* **Contents**:
  * Shared `state` object (`settings`, `activeBg`, `currentActiveWallhavenUrl`, `activeDrawerTab`, `isLoadingBg`, `rootStyle`).
  * Event bus helpers: `emit(eventName, detail)` and `on(eventName, callback)`.
* **Purpose**: Eliminates circular dependencies between the drawer, settings, and background engine.

### `storage.js`
* **Role**: Persistent storage layer.
* **Contents**:
  * `idb`: Lazy async IndexedDB wrapper (`NovaPerdangaDB`, `images` store, `get`/`set`/`remove`/`clear` rejecting on transaction errors) for local files and wallpaper Blobs.
  * `storage`: Access to `chrome.storage.local` for settings and local gallery metadata.
  * `saveSnapshot()`: Builds the synchronous `nova_snapshot` for zero-paint startup.
  * `initStorageSync()`: Subscribes to `chrome.storage.onChanged` to sync settings, shortcuts, and gallery across open tabs with own-write echo suppression (`trackLocalSettingsWrite()` / `consumeLocalSettingsEcho()`) and transient wallpaper-queue diff filtering (`classifySettingsDiff()`).
  * `initSettings()`: Loads and merges settings, runs migrations, and cleans up legacy duplicate `localStorage` keys.

### `utils.js`
* **Role**: Shared algorithms and helper functions.
* **Contents**:
  * `showToast()`: Animated toast notifications.
  * `extractPalette(url, source, shouldApply)` / `applyPalette()`: Extracts dominant and accent colors on a `64×64` canvas from a thumbnail or `Blob` without re-downloading 4K originals; `shouldApply = false` supports background precalculation for the next tab.
  * `createZip()`, `parseZip()`, `crc32()`: Built-in ZIP packer and parser supporting `STORE` (0) and `DEFLATE` (8) via `DecompressionStream('deflate-raw')`.
  * `generateThumbnailMeta()` / `generateThumbnail()`: Generates scaled previews returning `width`/`height` with broken-file protection (`img.onerror`).
  * `base64ToBlob()`: Converts DataURLs into binary `Blob` objects.

### `clock.js`
* **Role**: Time, date, and greeting management.
* **Contents**:
  * `updateClockAndDate()`: Switches 12/24-hour format, optional seconds, date, and greeting text.
  * `initClock()`: Aligned `setTimeout` (every second when seconds are enabled, every minute otherwise) that pauses in hidden tabs via `visibilitychange`.

### `weather.js`
* **Role**: Weather subsystem.
* **Contents**:
  * `fetchIpLocation()` and `resolveCoordinates()`: IP geolocation (`geojs.io` / `freeipapi.com`) and city geocoding (`geocoding-api.open-meteo.com` / `nominatim.openstreetmap.org`) with coordinate caching.
  * 4 providers with sequential fallback: `Open-Meteo` (`current=` + `hourly=` + `daily=`), `MET Norway`, `7Timer!`, `wttr.in` (day/night resolved from local city time via `parseWttrIsDay()`).
  * `WEATHER_SVG_ICONS`, `getWeatherSvg()`, `renderWeatherSvg()`: Inline vector SVG weather icon set with `iconSvg` cached in `nova_weather_cache` for seamless layout-stable hydration.
  * `renderWeatherCard()`, `openWeatherCard()`, `closeWeatherCard()`: Interactive forecast card (current metrics, wheel-scrollable hourly strip, and 7-day forecast with thermal range bars) backed by `nova_detailed_weather_cache_v6`.
  * `updateWeather()`: Refreshes weather with 20-minute caching and guarded `localStorage` writes.

### `preloader.js`
* **Role**: In-memory background wallpaper preloading.
* **Contents**:
  * Singleton `BackgroundPreloader` (LRU up to 12 entries): prefetches adjacent Wallhaven and local wallpapers into `Blob`s with `img.decode()`, ownership checks via `ownsUrl()`, and `URL.revokeObjectURL()` only upon eviction.

### `wallhaven.js`
* **Role**: Wallhaven catalog API client.
* **Contents**:
  * `buildWallhavenUrl()`: Query builder (mode, sorting, aspect ratio, resolution, color, seed).
  * `fetchWallhavenApi()`, `fetchWallhavenBatch()`, `doFetchWallhaven()`: Fetching with capped pool caching (200 entries with `localStorage` quota protection) and `navigator.locks` coordination.
  * `saveCurrentWallhaven()`: Saves the active wallpaper to IndexedDB with `sourceUrl`, `width`, `height`, and duplicate detection.

### `background.js`
* **Role**: Wallpaper dispatcher and rendering engine.
* **Contents**:
  * `loadBackground()`: Loads wallpapers according to schedule (`every_tab`, `every_hour`, `every_day`, `never`) and fast-path startup via `window.novaStartupBgPromise`.
  * `applyBackground()`: Seamless crossfade between `#bg-1` and `#bg-2` with vertical `posY` positioning.
  * `preCalculateNextBackground()`: Precalculates the next wallpaper, preview slice, and palette without affecting the active tab.

### `gallery.js`
* **Role**: Local user file library and backups.
* **Contents**:
  * `uploadLocalImages()`: Uploads files into IndexedDB saving `thumb`, `width`, `height`, skipping corrupted images.
  * `downloadAllWallpapersZip()`: Exports the entire local collection as a `.zip`.
  * Full backup (settings, timer, images) to `.zip` tagged with the version from `manifest.json` and atomic restore from `.zip` / `.json`: validates via `sanitizeImportedSettings()` and prepares all `Blob`s in memory first, then runs `idb.clear()` and writes the new state.

### `search.js`
* **Role**: Central search widget.
* **Contents**:
  * `initSearch()`: Search engines Google, DuckDuckGo, Brave, Startpage, Qwant.
  * Search bangs with HUD and glass click-to-open menu: `!y`, `!wiki`, `!r`, `!gh`, `!pss`, `!nova`, `!p11` (left-click opens target URL, middle-click / `Ctrl`+click opens in a new tab, dedicated quick-search button).
  * Autocomplete: up to 6 suggestions with typed-prefix highlighting, 150 ms debounce, `AbortController`, `${engine}:${query}` cache, and `↑` / `↓` / `Tab` keyboard navigation.
  * `adjustSuggestionsLayout()` / `resetSuggestionsLayout()`: Dynamically measures available space above the search bar, shifts `#main-content` upward when needed, and recalculates on `resize`.

### `shortcuts.js`
* **Role**: Quick Access Shortcuts bar.
* **Contents**:
  * Shortcuts CRUD (up to 8 items), drag-and-drop reordering, position (above/below search), and size settings.
  * URL protocol validation (`http:` / `https:`), local favicons via `chrome.runtime.getURL('/_favicon/')`, SVG presets, and `96×96` square cropping for uploaded custom icons.

### `drawer.js`, `drawer-card.js`, `drawer-local.js`, `drawer-wallhaven.js`
* **Role**: Slide-out Wallpaper Hub drawer.
* **Contents**:
  * `drawer.js`: Unified click delegation for `.wh-preview-item` thumbnail buttons, declarative `Wallhaven` / `Local` tab visibility (`tablist`/`tab`) via `data-tab` in `drawer.css`, filters, and keyboard-accessible collapsible sections (`Enter`/`Space`).
  * `drawer-card.js`: `ON SCREEN` card (single-bound events in `initActiveCardEvents()`, resolution, colors, download, delete, `ObjectURL` cache cleaned on `pagehide`).
  * `drawer-local.js`: Pagination and rendering of the local files grid (`<button type="button">` with `aria-pressed`).
  * `drawer-wallhaven.js`: Pagination and rendering of the Wallhaven grid, quick filters, and clickable tags cached in `nova_wh_tags_cache`.

### `settings.js`
* **Role**: Main settings sidebar.
* **Contents**:
  * `applySettingsToDOM()`: Syncs CSS variables, dynamic font (`window.loadNovaFont` validated against `#i_font` options with fallback to `Outfit`), version badge from `manifest.json`, and form controls.
  * Instant CSS variable updates while dragging sliders/pickers with 200 ms debounced persistence flushed on `change`; triggers next-background recalculation only for `BG_RECALC_KEYS`.
  * Interactive 30-swatch Wallhaven color palette built via DOM API.

### `hotkeys.js`
* **Role**: Global keyboard navigation and quick actions.
* **Contents**:
  * Ignores modifier combos (`Ctrl`, `Meta`, `Alt`), open `<dialog>` elements, text inputs/selects, and interactive controls for `Space`.
  * <kbd>O</kbd> / <kbd>,</kbd> — Toggle settings panel.
  * <kbd>W</kbd> — Toggle Wallpaper Hub drawer.
  * <kbd>M</kbd> — Switch Wallhaven ↔ Local mode.
  * <kbd>H</kbd> / <kbd>Z</kbd> (or double-click background) — Zen mode (hides all UI and persists `nova_snapshot`).
  * <kbd>N</kbd> / <kbd>→</kbd> — Next wallpaper.
  * <kbd>P</kbd> / <kbd>←</kbd> — Previous wallpaper.
  * <kbd>S</kbd> — Save current wallpaper to local files.
  * <kbd>/</kbd> / <kbd>Space</kbd> — Focus search bar.
  * <kbd>?</kbd> — Native `<dialog id="shortcuts-modal">` hotkeys reference.
  * <kbd>Esc</kbd> — Close open panels and modals.

### `timer.js`
* **Role**: Standalone timer and alarm widget with drag-and-drop, keyboard accessibility, reusable `AudioContext`, `chrome.storage.local` sync, and cross-tab alarm deduplication via `navigator.locks`. Its static `#nova-timer-settings` section lives in `index.html`.

---

## 4. Event Bus

Modules communicate without direct circular imports using these events:

| Event | Emitters | Subscribers | Purpose |
| :--- | :--- | :--- | :--- |
| `preview:sync` | `background.js`, `gallery.js`, `drawer.js`, `storage.js` | `drawer.js` | Sync preview grid and active drawer card with the current screen |
| `preview:rerender` | `wallhaven.js` | `drawer.js` | Re-render the current preview page after background pool fetching |
| `settings:dom_sync` | `drawer.js`, `storage.js` | `settings.js` | Sync settings UI controls on mode switch or cross-tab updates |
| `shortcuts:sync` | `storage.js` | `shortcuts.js` | Re-render the shortcuts bar on cross-tab changes |
| `color:update` | `drawer-wallhaven.js` | `settings.js` | Update active color swatch highlight in the palette |
| `weather:setProvider` | `weather.js` | `settings.js` | Sync weather provider when cycled from the forecast card |

---

## 5. Testing

Unit tests for pure logic live in `tests/core.test.js` and run with Node.js's built-in test runner without external dependencies:

```bash
node --test tests/core.test.js
```

Coverage (12 tests): `crc32`, ZIP packing and unpacking (`STORE` and `DEFLATE`, corrupted bounds), URL normalization and protocol filtering (`formatUrl`), imported settings sanitization (`sanitizeImportedSettings`), wallpaper URL/ID comparison (`isSameWallpaper`), weather provider parsers (`Open-Meteo`, `MET Norway`, `7Timer!`, `wttr.in`) and temperature formatting, storage sync echo filter (`trackLocalSettingsWrite` / `consumeLocalSettingsEcho`), timer import sanitizers, Wallhaven pool trim index shifting (`resolveShiftedNextIndex`), and settings diff classification (`classifySettingsDiff`).
