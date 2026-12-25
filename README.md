<div align="center">
  <img src="assets/icons/NovaPerdanga.png" alt="NovaPerdanga Logo" width="128">
  <h1>Nova-Perdanga</h1>
  <p><i>Your browser's window to Wallhaven!</i></p>
</div>

<div align="center">
  <a href="assets/screenshots/nova-perdanga-showcase.png?v=1.4">
    <img src="assets/screenshots/nova-perdanga-showcase.png?raw=true&v=1.4" alt="Nova-Perdanga Interface" width="100%">
  </a>
</div>

---

<details>
  <summary><b>Smart Search & Real-Time Suggestions</b></summary>
  <br>
  <div align="center">
    <a href="assets/screenshots/nova-perdanga-search.png?v=1.5">
      <img src="assets/screenshots/nova-perdanga-search.png?raw=true&v=1.5" alt="Smart Search & Real-Time Suggestions" width="75%">
    </a>
  </div>
</details>

<details>
  <summary><b>Search Bangs & Custom Commands</b></summary>
  <br>
  <div align="center">
    <table>
      <tr>
        <td align="center" valign="middle" width="58%">
          <a href="assets/screenshots/nova-perdanga-bangs.png?v=1.5">
            <img src="assets/screenshots/nova-perdanga-bangs.png?raw=true&v=1.5" alt="Search Bangs Menu" width="100%">
          </a>
        </td>
        <td align="center" valign="middle" width="42%">
          <a href="assets/screenshots/nova-perdanga-bangs-settings.png?v=1.5">
            <img src="assets/screenshots/nova-perdanga-bangs-settings.png?raw=true&v=1.5" alt="Manage Search Bangs" width="100%">
          </a>
        </td>
      </tr>
    </table>
  </div>
</details>

<details>
  <summary><b>Wallhaven Hub & Color Palette Filter</b></summary>
  <br>
  <div align="center">
    <a href="assets/screenshots/nova-perdanga-wallhaven.png?v=1.5">
      <img src="assets/screenshots/nova-perdanga-wallhaven.png?raw=true&v=1.5" alt="Wallhaven Hub & Color Palette Filter" width="100%">
    </a>
  </div>
</details>

<details>
  <summary><b>Offline Local Library</b></summary>
  <br>
  <div align="center">
    <a href="assets/screenshots/nova-perdanga-dual.png">
      <img src="assets/screenshots/nova-perdanga-dual.png?raw=true" alt="Offline Local Library" width="85%">
    </a>
  </div>
</details>

<details>
  <summary><b>Weather & Greetings</b></summary>
  <br>
  <div align="center">
    <table>
      <tr>
        <td align="center" valign="middle" width="58%">
          <a href="assets/screenshots/nova-perdanga-weather.png?v=1.5">
            <img src="assets/screenshots/nova-perdanga-weather.png?raw=true&v=1.5" alt="Live Weather & Forecast Card" width="100%">
          </a>
        </td>
        <td align="center" valign="middle" width="42%">
          <a href="assets/screenshots/nova-perdanga-weather-settings.png">
            <img src="assets/screenshots/nova-perdanga-weather-settings.png?raw=true" alt="Weather & Greetings Settings" width="100%">
          </a>
        </td>
      </tr>
    </table>
  </div>
</details>

<details>
  <summary><b>Draggable Floating Timer</b></summary>
  <br>
  <div align="center">
    <a href="assets/screenshots/nova-perdanga-timer.png?v=1.5">
      <img src="assets/screenshots/nova-perdanga-timer.png?raw=true&v=1.5" alt="Draggable Floating Timer" width="55%">
    </a>
  </div>
</details>

## 🗻 Overview

**Nova-Perdanga** transforms your browser's default New Tab into a personal dashboard. It combines the infinite library of **Wallhaven** with your own offline wallpaper collection, smart color adaptation, and power-user keyboard controls.

## Installation

1. Git clone this repository:
   ```bash
   git clone https://github.com/PerdangaSoftware/Nova-Perdanga.git
   ```
2. Open your Chromium-based browser.
3. Navigate to `chrome://extensions/`.
4. Toggle **Developer mode** on (top right corner).
5. Click **Load unpacked** and select the extension folder.
6. Open a new tab and enjoy!

## Features

### Wallpaper Engine
- **Wallhaven Integration**: Automatically stream wallpapers by tags, collections, or color palette. Press **S** or click **★ Save** to store in local storage.
- **Wallhaven Hub Drawer**: Browse wallpapers with live pagination, quick filters (**Latest**, **Hot**, **Toplist**, **Random**), ratio/resolution/color filters, clickable wallpaper tags, and instant thumbnail preview.
- **Local Storage Gallery**: Upload your personal wallpapers directly into browser-native IndexedDB.
- **One-Click Batch Download (.zip)**: Export your entire wallpaper collection into a neat `.zip` archive with a single click.
- **Custom Framing**: Adjust vertical alignment per wallpaper for optimal positioning.

### Search & Shortcuts
- **Search Engines**: Google, DuckDuckGo, Brave, Startpage, and Qwant.
- **Search Autocomplete**: Real-time suggestions.
- **Dynamic Color Matching**: Automatically extracts the dominant background color to tint the search bar.
- **Quick Access Shortcuts**: Optional shortcut bar positioned above or below the search bar (Small / Medium / Large), drag-and-drop reordering, local browser favicons, preset icons, and custom icon uploads.
- **Search Bangs**: Jump directly to popular services by prefixing queries:
  - `!y <query>` → YouTube
  - `!wiki <query>` → Wikipedia (supports multilingual & Cyrillic queries)
  - `!r <query>` → Reddit
  - `!gh <query>` → GitHub
  - `!pss` → Perdanga Software Solutions (GitLab)
  - `!nova` → Nova-Perdanga (GitHub)

### Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `/` or `Space` | Focus search |
| `W` | Toggle Wallpaper Hub drawer |
| `O` or `,` | Toggle settings |
| `N` or `→` | Next wallpaper |
| `P` or `←` | Previous wallpaper |
| `M` | Switch mode (Wallhaven ⟷ Local) |
| `S` | Save to local |
| `H` / `Z`  | Zen Mode (hide UI) |
| `?` | Keyboard shortcuts help |
| `Esc` | Close / Exit |

### Timer Widget
- Draggable, collapsible floating timer with circular progress, chime alarms, and cross-tab sync.

### Weather & Clock
- Multi-provider weather with automatic fallback (**Open-Meteo**, **MET Norway**, **7Timer!**, **wttr.in**) and an interactive 7-day forecast card (wind, humidity, daily temperature range).
- Fully customizable clock (12h/24h, optional seconds), date format, and dynamic greetings.

### Customization
- **15 Curated Fonts + System UI (Offline)**: Outfit *(default)*, System UI (Offline), Inter, Plus Jakarta Sans, Montserrat, Manrope, Onest, Unbounded, Space Grotesk, Comfortaa, Roboto Flex, Playfair Display, Cormorant Garamond, Cinzel, JetBrains Mono, and Roboto Mono — loaded dynamically on demand.
- **Visual Controls**: Background blur, search bar blur, opacity, brightness, transition speed, and typography sizing.
- **Live Value Badges**: Real-time numerical feedback for all sliders.

### Safe Configuration Backup & Restore
- **Binary ZIP Export**: Back up your settings, timers, and high-resolution wallpapers into `novaperdanga_backup.zip`.
- **Universal Importer**: Effortlessly restore settings from `.zip` backups (`STORE` and `DEFLATE`) as well as legacy `.json` files with built-in input validation.

## Privacy

Nova-Perdanga respects your privacy:
- **No tracking**: All data, settings, and images stay strictly inside your browser.
- **Local favicons & on-demand fonts**: Shortcut favicons use Chrome's local Favicon API, and fonts load only for the selected family (or completely offline with `System UI`).