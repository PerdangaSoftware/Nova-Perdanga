import state from './state.js';

let lastTimeStr = "";
let lastDateStr = "";
let lastGreetStr = "";
let clockTimeout = null;
let clockActive = false;
let visibilityListenerBound = false;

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
        const s = state.settings;

        if (s.timeEnabled !== false) {
            const domClock = document.getElementById('clock');
            if (domClock) {
                domClock.textContent = getTimeFormatter(Boolean(s.time12h), Boolean(s.timeSeconds)).format(new Date());
            }
        }

        if (s.dateEnabled !== false) {
            const domDate = document.getElementById('date');
            if (domDate) {
                domDate.textContent = dateFormatter.format(new Date());
            }
        }

        if (s.greetingsEnabled !== false) {
            const domGreeting = document.getElementById('greeting');
            if (domGreeting) {
                const hour = new Date().getHours();
                let greetText = "Good evening";
                if (hour < 12) greetText = "Good morning";
                else if (hour < 18) greetText = "Good afternoon";
                domGreeting.textContent = greetText;
            }
        }

        if (s.weatherEnabled !== false) {
            const domWeather = document.getElementById('weather');
            if (domWeather) {
                try {
                    const cachedWeather = localStorage.getItem('nova_weather_cache');
                    if (cachedWeather) {
                        const w = JSON.parse(cachedWeather);
                        document.getElementById('weather-temp').textContent = w.temp;
                        document.getElementById('weather-desc').textContent = w.desc;
                        document.getElementById('weather-icon').textContent = w.icon;
                        if (w.serviceUrl) domWeather.href = w.serviceUrl;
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
    if (clockActive) {
        scheduleNextTick();
    }
}

function scheduleNextTick() {
    if (clockTimeout) {
        clearTimeout(clockTimeout);
        clockTimeout = null;
    }
    if (document.hidden) return;
    const settings = state.settings;
    if (!settings.timeEnabled && !settings.dateEnabled && !settings.greetingsEnabled) return;

    const now = Date.now();
    const delay = (settings.timeEnabled && settings.timeSeconds)
        ? (1000 - (now % 1000) + 15)
        : (60000 - (now % 60000) + 25);

    clockTimeout = setTimeout(() => {
        clockTimeout = null;
        updateClockAndDate();
    }, delay);
}

export function initClock() {
    clockActive = true;
    updateClockAndDate();
    if (!visibilityListenerBound) {
        visibilityListenerBound = true;
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                if (clockTimeout) {
                    clearTimeout(clockTimeout);
                    clockTimeout = null;
                }
            } else {
                updateClockAndDate();
            }
        });
    }
}
