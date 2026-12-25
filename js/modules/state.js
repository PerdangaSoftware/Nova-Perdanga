export const defaultSettings = {
    font: "'Onest', sans-serif",
    textColor: "#ffffff",
    searchAutoColor: true,
    searchBgColor: "#ffffff",
    searchBgOpacity: 25,
    shortcutsEnabled: false,
    shortcutsPosition: "bottom",
    shortcutsSize: "medium",
    shortcuts: [
        { id: "s1", title: "YouTube", url: "https://www.youtube.com" },
        { id: "s2", title: "GitHub", url: "https://github.com" },
        { id: "s3", title: "Reddit", url: "https://www.reddit.com" },
        { id: "s4", title: "Wikipedia", url: "https://www.wikipedia.org" }
    ],
    engine: "google",
    bgType: "wallhaven", 
    bgFrequency: "every_tab",
    localOrder: "sequential",
    wallhavenMode: "search",
    wallhavenTopRange: "1M",
    wallhavenQuery: "landscape",
    wallhavenResolution: "",
    wallhavenResolutionMode: "atleast",
    wallhavenRatio: "",
    wallhavenColor: "",
    wallhavenQueue: [], 
    wallhavenHistory: [],
    localHistory: [],
    selectedLocalBg: "",
    bgBlur: 0,
    bgBrightness: 100,
    bgFadeEnabled: true, 
    bgFade: 1000,
    searchBlur: 10,
    searchWidth: 500,
    searchFontSize: 12,
    clockSize: 80,
    dateSize: 15,
    greetingSize: 25,
    weatherSize: 11,
    timeEnabled: true,
    time12h: false,
    timeSeconds: false,
    dateEnabled: true,
    weatherEnabled: true,
    weatherCity: "",
    weatherUnit: "celsius",
    weatherProvider: "auto",
    greetingsEnabled: true,
    greetingName: "",
    customBangs: [],
    hiddenBangs: []
};

function getInitialSettings() {
    try {
        const validEngines = ['google', 'ddg', 'brave', 'startpage', 'qwant'];
        const rawSnap = localStorage.getItem('nova_snapshot');
        if (rawSnap) {
            const snap = JSON.parse(rawSnap);
            if (snap && snap.settings) {
                const s = { ...defaultSettings, ...snap.settings };
                if (!validEngines.includes(s.engine)) s.engine = 'google';
                if (!['sequential', 'random'].includes(s.localOrder)) s.localOrder = 'sequential';
                if (s.shortcutsEnabled === undefined) s.shortcutsEnabled = false;
                if (!['bottom', 'top'].includes(s.shortcutsPosition)) s.shortcutsPosition = 'bottom';
                if (!['small', 'medium', 'large'].includes(s.shortcutsSize)) s.shortcutsSize = 'medium';
                if (!Array.isArray(s.shortcuts)) s.shortcuts = structuredClone(defaultSettings.shortcuts);
                if (typeof s.greetingName !== 'string') s.greetingName = '';
                if (!Array.isArray(s.customBangs)) s.customBangs = [];
                if (!Array.isArray(s.hiddenBangs)) s.hiddenBangs = [];
                return s;
            }
        }
    } catch {}
    return { ...defaultSettings };
}

const state = {
    settings: getInitialSettings(),
    activeBg: 1,
    activeObjectUrl: null,
    isLoadingBg: false,
    currentActiveWallhavenUrl: (typeof localStorage !== 'undefined' ? (localStorage.getItem('nova_active_wh_url') || localStorage.getItem('nova_startup_bg') || '') : ''),
    activeDrawerTab: (getInitialSettings().bgType === 'local') ? 'local' : 'wallhaven',
    currentLocalOffset: null,
    currentWhOffset: null,
    bgSwitchSeq: 0,
    isPagingPreview: false,
    rootStyle: typeof document !== 'undefined' ? document.documentElement.style : null
};

const bus = new EventTarget();

export function emit(eventName, detail = {}) {
    bus.dispatchEvent(new CustomEvent(eventName, { detail }));
}

export function on(eventName, callback) {
    bus.addEventListener(eventName, (e) => callback(e.detail));
}

export default state;
