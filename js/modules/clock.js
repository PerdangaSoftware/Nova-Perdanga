import state from './state.js';

let lastTimeStr = "";
let lastDateStr = "";
let lastGreetStr = "";
let clockInterval = null;

let cachedTimeFormatter = null;
let cachedTimeFormatterKey = '';

function getTimeFormatter(hour12, withSeconds) {
    const key = `${hour12}_${withSeconds}`;
    if (cachedTimeFormatterKey !== key) {
        cachedTimeFormatterKey = key;
        cachedTimeFormatter = new Intl.DateTimeFormat([], {
            hour: '2-digit',
            minute: '2-digit',
            second: withSeconds ? '2-digit' : undefined,
            hour12: hour12
        });
    }
    return cachedTimeFormatter;
}

const dateFormatter = new Intl.DateTimeFormat([], { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric' 
});

export function hydrateUI() {
    try {
        const timeEnabled = localStorage.getItem('nova_time_enabled') !== 'false';
        const dateEnabled = localStorage.getItem('nova_date_enabled') !== 'false';
        const weatherEnabled = localStorage.getItem('nova_weather_enabled') !== 'false';
        const greetingsEnabled = localStorage.getItem('nova_greetings_enabled') !== 'false';

        if (timeEnabled) {
            const domClock = document.getElementById('clock');
            if (domClock) {
                let hour12 = false;
                let withSeconds = false;
                try {
                    const savedOpts = localStorage.getItem('nova_time_opts');
                    if (savedOpts) {
                        const parsed = JSON.parse(savedOpts);
                        hour12 = Boolean(parsed.hour12);
                        withSeconds = Boolean(parsed.second);
                    }
                } catch {}
                domClock.textContent = getTimeFormatter(hour12, withSeconds).format(new Date());
            }
        }

        if (dateEnabled) {
            const domDate = document.getElementById('date');
            if (domDate) {
                domDate.textContent = dateFormatter.format(new Date());
            }
        }

        if (greetingsEnabled) {
            const domGreeting = document.getElementById('greeting');
            if (domGreeting) {
                const hour = new Date().getHours();
                let greetText = "Good evening";
                if (hour < 12) greetText = "Good morning";
                else if (hour < 18) greetText = "Good afternoon";
                domGreeting.textContent = greetText;
            }
        }

        if (weatherEnabled) {
            const domWeather = document.getElementById('weather');
            if (domWeather) {
                try {
                    const cachedWeather = localStorage.getItem('nova_weather_cache');
                    if (cachedWeather) {
                        const w = JSON.parse(cachedWeather);
                        document.getElementById('weather-temp').textContent = w.temp;
                        document.getElementById('weather-desc').textContent = w.desc;
                        document.getElementById('weather-icon').textContent = w.icon;
                        if (w.serviceUrl) {
                            try { const u = new URL(String(w.serviceUrl)); if (u.protocol === 'http:' || u.protocol === 'https:') domWeather.href = u.href; } catch {}
                        }
                    } else {
                        document.getElementById('weather-desc').textContent = "Loading weather...";
                    }
                } catch {}
            }
        }
    } catch {}
}

export function updateClockAndDate() {
    const domClock = document.getElementById('clock');
    const domClockBlock = document.getElementById('time');
    const domDate = document.getElementById('date');
    const domGreeting = document.getElementById('greeting');
    if (!domClock || !domClockBlock || !domDate || !domGreeting) return;

    const now = new Date();
    const settings = state.settings;
    
    if (settings.timeEnabled) {
        domClockBlock.classList.remove('hidden');
        const formatter = getTimeFormatter(Boolean(settings.time12h), Boolean(settings.timeSeconds));
        const timeStr = formatter.format(now);
        if (timeStr !== lastTimeStr) {
            domClock.textContent = timeStr;
            lastTimeStr = timeStr;
        }
    } else {
        domClockBlock.classList.add('hidden');
    }

    if (settings.dateEnabled) {
        domDate.classList.remove('hidden');
        const dateStr = dateFormatter.format(now);
        if (dateStr !== lastDateStr) {
            domDate.textContent = dateStr;
            lastDateStr = dateStr;
        }
    } else {
        domDate.classList.add('hidden');
    }

    if (settings.greetingsEnabled) {
        domGreeting.classList.remove('hidden');
        const hour = now.getHours();
        let greetText = "Good evening";
        if (hour < 12) greetText = "Good morning";
        else if (hour < 18) greetText = "Good afternoon";
        
        if (greetText !== lastGreetStr) {
            domGreeting.textContent = greetText;
            lastGreetStr = greetText;
        }
    } else {
        domGreeting.classList.add('hidden');
    }
}

function getClockIntervalMs() {
    return state.settings.timeSeconds ? 250 : 1000;
}

export function syncClockInterval() {
    const ms = getClockIntervalMs();
    if (clockInterval) clearInterval(clockInterval);
    clockInterval = setInterval(updateClockAndDate, ms);
}

export function initClock() {
    updateClockAndDate();
    syncClockInterval();
}
