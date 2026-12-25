import state, { emit } from './state.js';

const WEATHER_SVG_ICONS = {
    'clear-day': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="5" fill="#fbbf24"/>
        <circle cx="12" cy="12" r="8.5" stroke="#fbbf24" stroke-opacity="0.22" stroke-width="2"/>
        <g stroke="#fcd34d" stroke-width="1.8" stroke-linecap="round">
            <line x1="12" y1="2" x2="12" y2="4"/>
            <line x1="12" y1="20" x2="12" y2="22"/>
            <line x1="2" y1="12" x2="4" y2="12"/>
            <line x1="20" y1="12" x2="22" y2="12"/>
            <line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/>
            <line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/>
            <line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/>
            <line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/>
        </g>
    </svg>`,
    'clear-night': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" fill="#e2e8f0"/>
        <path d="M17.5 5.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z" fill="#93c5fd"/>
        <circle cx="14.5" cy="9.5" r="0.8" fill="#bae6fd"/>
    </svg>`,
    'mainly-clear-day': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="9.5" cy="9.5" r="4.2" fill="#fbbf24"/>
        <g stroke="#fcd34d" stroke-width="1.6" stroke-linecap="round">
            <line x1="9.5" y1="2.5" x2="9.5" y2="4"/>
            <line x1="2.5" y1="9.5" x2="4" y2="9.5"/>
            <line x1="4.5" y1="4.5" x2="5.6" y2="5.6"/>
            <line x1="14.5" y1="4.5" x2="13.4" y2="5.6"/>
            <line x1="4.5" y1="14.5" x2="5.6" y2="13.4"/>
        </g>
        <path d="M10.5 18.5h7.2a3.3 3.3 0 0 0 .4-6.58A4.6 4.6 0 0 0 9.4 11a3.6 3.6 0 0 0 1.1 7.5Z" fill="#f1f5f9"/>
    </svg>`,
    'partly-cloudy-day': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="16" cy="8" r="3.6" fill="#fbbf24"/>
        <g stroke="#fcd34d" stroke-width="1.5" stroke-linecap="round">
            <line x1="16" y1="2" x2="16" y2="3.2"/>
            <line x1="22" y1="8" x2="20.8" y2="8"/>
            <line x1="20.2" y1="3.8" x2="19.3" y2="4.7"/>
            <line x1="11.8" y1="3.8" x2="12.7" y2="4.7"/>
        </g>
        <path d="M6.8 19h10.4a3.6 3.6 0 0 0 .35-7.18A5 5 0 0 0 8 10.6 4.1 4.1 0 0 0 6.8 19Z" fill="#f8fafc"/>
    </svg>`,
    'cloudy': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M9.5 14.5h8.2a3 3 0 0 0 .35-5.98A4.2 4.2 0 0 0 10 7.6a3.4 3.4 0 0 0-.5 6.9Z" fill="#94a3b8" fill-opacity="0.65"/>
        <path d="M6.5 19h10.5a3.5 3.5 0 0 0 .38-6.98A4.9 4.9 0 0 0 8 10.7 4.1 4.1 0 0 0 6.5 19Z" fill="#e2e8f0"/>
    </svg>`,
    'fog': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 12.2H17.4a2.7 2.7 0 0 0 .45-5.36A4.2 4.2 0 0 0 9.6 5.9a3.5 3.5 0 0 0-3.1 6.3Z" fill="#cbd5e1" fill-opacity="0.88"/>
        <g stroke-width="1.7" stroke-linecap="round">
            <line x1="3.5" y1="15.1" x2="15.5" y2="15.1" stroke="#e2e8f0" stroke-opacity="0.88"/>
            <line x1="18" y1="15.1" x2="20.5" y2="15.1" stroke="#94a3b8" stroke-opacity="0.65"/>
            <line x1="5.5" y1="18" x2="20.2" y2="18" stroke="#94a3b8" stroke-opacity="0.82"/>
            <line x1="4.2" y1="20.9" x2="11.8" y2="20.9" stroke="#cbd5e1" stroke-opacity="0.58"/>
            <line x1="14.5" y1="20.9" x2="18.6" y2="20.9" stroke="#94a3b8" stroke-opacity="0.48"/>
        </g>
    </svg>`,
    'rain-light': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="16.5" cy="7" r="3" fill="#fbbf24"/>
        <path d="M6.5 15.5h10.5a3.3 3.3 0 0 0 .35-6.58A4.6 4.6 0 0 0 8.5 7.8a3.8 3.8 0 0 0-2 7.7Z" fill="#e2e8f0"/>
        <g stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round">
            <line x1="9" y1="18" x2="8" y2="20.8"/>
            <line x1="14" y1="18" x2="13" y2="20.8"/>
        </g>
    </svg>`,
    'rain': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 15.5h10.7a3.4 3.4 0 0 0 .35-6.78A4.7 4.7 0 0 0 8.4 7.6a3.9 3.9 0 0 0-1.9 7.9Z" fill="#cbd5e1"/>
        <g stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round">
            <line x1="8" y1="17.8" x2="6.8" y2="21"/>
            <line x1="12.2" y1="17.8" x2="11" y2="21"/>
            <line x1="16.4" y1="17.8" x2="15.2" y2="21"/>
        </g>
    </svg>`,
    'snow-light': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 15.5h10.7a3.4 3.4 0 0 0 .35-6.78A4.7 4.7 0 0 0 8.4 7.6a3.9 3.9 0 0 0-1.9 7.9Z" fill="#e2e8f0"/>
        <circle cx="8.5" cy="18.6" r="1.2" fill="#bae6fd"/>
        <circle cx="12.5" cy="20.2" r="1.2" fill="#7dd3fc"/>
        <circle cx="16" cy="18.4" r="1.2" fill="#bae6fd"/>
    </svg>`,
    'snow': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 14.5h10.7a3.4 3.4 0 0 0 .35-6.78A4.7 4.7 0 0 0 8.4 6.6a3.9 3.9 0 0 0-1.9 7.9Z" fill="#e2e8f0"/>
        <circle cx="7.8" cy="17.6" r="1.25" fill="#7dd3fc"/>
        <circle cx="12" cy="17.8" r="1.25" fill="#bae6fd"/>
        <circle cx="16.2" cy="17.6" r="1.25" fill="#7dd3fc"/>
        <circle cx="9.8" cy="20.6" r="1.1" fill="#bae6fd"/>
        <circle cx="14.2" cy="20.6" r="1.1" fill="#7dd3fc"/>
    </svg>`,
    'sleet': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 15h10.7a3.4 3.4 0 0 0 .35-6.78A4.7 4.7 0 0 0 8.4 7.1a3.9 3.9 0 0 0-1.9 7.9Z" fill="#cbd5e1"/>
        <line x1="8.5" y1="17.4" x2="7.4" y2="20.6" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="12.4" cy="19" r="1.25" fill="#bae6fd"/>
        <line x1="16" y1="17.4" x2="14.9" y2="20.6" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
    'thunderstorm': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 15h10.7a3.4 3.4 0 0 0 .35-6.78A4.7 4.7 0 0 0 8.4 7.1a3.9 3.9 0 0 0-1.9 7.9Z" fill="#cbd5e1"/>
        <path d="M12.8 14.5l-2.6 4h2.4l-1.2 3.5 3.8-4.7h-2.4l1.3-2.8h-1.3Z" fill="#fbbf24"/>
    </svg>`,
    'offline': `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 17h10.7a3.4 3.4 0 0 0 .35-6.78A4.7 4.7 0 0 0 8.4 9.1a3.9 3.9 0 0 0-1.9 7.9Z" fill="#94a3b8" fill-opacity="0.7"/>
        <line x1="5" y1="5" x2="19" y2="19" stroke="#f87171" stroke-width="2" stroke-linecap="round"/>
    </svg>`
};

function resolveIconKey(iconOrEmoji, desc = '') {
    const d = String(desc || '').toLowerCase();
    const e = String(iconOrEmoji || '').trim();
    if (WEATHER_SVG_ICONS[e]) return e;
    if (e === '❌') return 'offline';
    if (d.includes('thunder')) return 'thunderstorm';
    if (d.includes('sleet')) return 'sleet';
    if (d.includes('light snow') || d.includes('snow grains') || d.includes('snow showers')) return 'snow-light';
    if (d.includes('snow') || d.includes('blizzard')) return 'snow';
    if (d.includes('fog') || d.includes('mist')) return 'fog';
    if (d.includes('light rain') || d.includes('drizzle') || d.includes('showers')) return e === '🌧️' ? 'rain' : 'rain-light';
    if (d.includes('rain')) return 'rain';
    if (d.includes('mainly clear') || d.includes('fair')) return e === '🌙' ? 'clear-night' : 'mainly-clear-day';
    if (d.includes('partly cloudy')) return e === '☁️' ? 'cloudy' : 'partly-cloudy-day';
    if (d.includes('overcast') || d.includes('cloudy')) return 'cloudy';
    if (d.includes('night') || e === '🌙') return 'clear-night';
    if (e === '⛈️') return 'thunderstorm';
    if (e === '❄️') return 'snow';
    if (e === '🌨️') return 'snow-light';
    if (e === '🌧️') return 'rain';
    if (e === '🌦️') return 'rain-light';
    if (e === '🌁' || e === '🌫️') return 'fog';
    if (e === '☁️') return 'cloudy';
    if (e === '⛅') return 'partly-cloudy-day';
    if (e === '🌤️') return 'mainly-clear-day';
    return 'clear-day';
}

function getWeatherSvg(iconKey, fallbackEmoji = '', desc = '') {
    const key = resolveIconKey(iconKey || fallbackEmoji, desc);
    return WEATHER_SVG_ICONS[key] || WEATHER_SVG_ICONS['clear-day'];
}

function renderWeatherSvg(el, iconKey, fallbackEmoji = '', desc = '') {
    if (!el) return;
    el.innerHTML = getWeatherSvg(iconKey, fallbackEmoji, desc);
}

function getTempColorHex(tempVal, isFahrenheit) {
    const tC = isFahrenheit ? ((Number(tempVal) - 32) * 5) / 9 : Number(tempVal);
    if (isNaN(tC)) return '#60a5fa';
    const stops = [
        [-20, [96, 165, 250]],
        [-5, [56, 189, 248]],
        [6, [45, 212, 191]],
        [16, [250, 204, 21]],
        [25, [251, 146, 60]],
        [34, [244, 63, 94]]
    ];
    if (tC <= stops[0][0]) return `rgb(${stops[0][1].join(',')})`;
    if (tC >= stops[stops.length - 1][0]) return `rgb(${stops[stops.length - 1][1].join(',')})`;
    for (let i = 0; i < stops.length - 1; i++) {
        const [t0, c0] = stops[i];
        const [t1, c1] = stops[i + 1];
        if (tC >= t0 && tC <= t1) {
            const p = (tC - t0) / (t1 - t0);
            const r = Math.round(c0[0] + (c1[0] - c0[0]) * p);
            const g = Math.round(c0[1] + (c1[1] - c0[1]) * p);
            const b = Math.round(c0[2] + (c1[2] - c0[2]) * p);
            return `rgb(${r},${g},${b})`;
        }
    }
    return '#60a5fa';
}

function computeFeelsLikeC(tempC, windMs, humidityPct) {
    if (tempC == null || isNaN(tempC)) return null;
    const t = Number(tempC);
    const vMs = windMs != null && !isNaN(windMs) ? Number(windMs) : 0;
    const vKmh = vMs * 3.6;
    const rh = humidityPct != null && !isNaN(humidityPct) ? Number(humidityPct) : 50;

    if (t <= 10 && vKmh > 4.8) {
        return 13.12 + 0.6215 * t - 11.37 * Math.pow(vKmh, 0.16) + 0.3965 * t * Math.pow(vKmh, 0.16);
    }
    if (t >= 27 && rh >= 40) {
        const tF = (t * 9) / 5 + 32;
        const hiF = -42.379 + 2.04901523 * tF + 10.14333127 * rh - 0.22475541 * tF * rh
            - 0.00683783 * tF * tF - 0.05481717 * rh * rh + 0.00122874 * tF * tF * rh
            + 0.00085282 * tF * rh * rh - 0.00000199 * tF * tF * rh * rh;
        return ((hiF - 32) * 5) / 9;
    }
    return t;
}

function formatHourLabel(date) {
    if (!(date instanceof Date) || isNaN(date)) return '';
    return `${String(date.getHours()).padStart(2, '0')}:00`;
}

export function getForecastUrl(provider, city, lat, lon) {
    const encodedCity = encodeURIComponent((city || '').trim());
    const key = String(provider || '').toLowerCase();
    if (key.includes('met') || key === 'metno') {
        return (lat != null && lon != null)
            ? `https://www.yr.no/en/forecast/daily-table/${Number(lat).toFixed(4)},${Number(lon).toFixed(4)}`
            : `https://www.yr.no/en/search?q=${encodedCity}`;
    }
    if (key.includes('7timer')) {
        return (lat != null && lon != null)
            ? `https://www.7timer.info/index.php?product=civil&lon=${Number(lon).toFixed(4)}&lat=${Number(lat).toFixed(4)}`
            : `https://www.7timer.info/`;
    }
    if (key.includes('wttr')) {
        return encodedCity
            ? `https://wttr.in/${encodedCity}`
            : (lat != null && lon != null ? `https://wttr.in/${Number(lat).toFixed(4)},${Number(lon).toFixed(4)}` : `https://wttr.in/`);
    }
    return (lat != null && lon != null)
        ? `https://www.ventusky.com/?p=${Number(lat).toFixed(4)};${Number(lon).toFixed(4)};10`
        : `https://yandex.ru/search/?text=${encodeURIComponent('погода ' + (city || '').trim())}`;
}

export function parseWeatherCondition(code, provider = 'openmeteo', isDay = true) {
    const c = Number(code);
    let desc = "Clear";
    let icon = isDay ? "☀️" : "🌙";

    if (provider === 'wttr') {
        if (c === 113) {
            desc = isDay ? "Clear" : "Clear night";
            icon = isDay ? "☀️" : "🌙";
        } else if (c === 116) {
            desc = "Partly cloudy";
            icon = isDay ? "⛅" : "☁️";
        } else if (c === 119) {
            desc = "Cloudy";
            icon = "☁️";
        } else if (c === 122) {
            desc = "Overcast";
            icon = "☁️";
        } else if (c === 143) {
            desc = "Mist";
            icon = "🌁";
        } else if (c === 248 || c === 260) {
            desc = c === 260 ? "Freezing fog" : "Fog";
            icon = "🌁";
        } else if (c === 200 || c === 386 || c === 389) {
            desc = "Thunderstorm";
            icon = "⛈️";
        } else if (c === 392 || c === 395) {
            desc = "Thundersnow";
            icon = "⛈️";
        } else if (c === 227 || c === 230 || c === 329 || c === 332 || c === 335 || c === 338 || c === 371) {
            desc = c === 230 ? "Blizzard" : "Heavy snow";
            icon = "❄️";
        } else if (c === 179 || c === 323 || c === 326 || c === 368) {
            desc = "Light snow";
            icon = "🌨️";
        } else if (c === 182 || c === 311 || c === 314 || c === 317 || c === 320 || c === 350 || c === 362 || c === 365 || c === 374 || c === 377) {
            desc = "Sleet";
            icon = "🌨️";
        } else if (c === 176 || c === 263 || c === 266 || c === 293 || c === 353) {
            desc = "Light rain";
            icon = isDay ? "🌦️" : "🌧️";
        } else if (c === 185 || c === 281 || c === 284) {
            desc = "Freezing drizzle";
            icon = "🌧️";
        } else if (c === 296 || c === 299 || c === 302 || c === 305 || c === 308 || c === 356 || c === 359) {
            desc = (c === 308 || c === 359) ? "Heavy rain" : "Rain";
            icon = "🌧️";
        }
    } else {
        if (c === 0) {
            desc = isDay ? "Clear sky" : "Clear night";
            icon = isDay ? "☀️" : "🌙";
        } else if (c === 1) {
            desc = "Mainly clear";
            icon = isDay ? "🌤️" : "🌙";
        } else if (c === 2) {
            desc = "Partly cloudy";
            icon = isDay ? "⛅" : "☁️";
        } else if (c === 3) {
            desc = "Overcast";
            icon = "☁️";
        } else if (c === 45 || c === 48) {
            desc = c === 48 ? "Freezing fog" : "Fog";
            icon = "🌁";
        } else if (c === 51 || c === 53 || c === 55) {
            desc = c === 51 ? "Light drizzle" : "Drizzle";
            icon = isDay ? "🌦️" : "🌧️";
        } else if (c === 56 || c === 57) {
            desc = "Freezing drizzle";
            icon = "🌧️";
        } else if (c === 61) {
            desc = "Light rain";
            icon = isDay ? "🌦️" : "🌧️";
        } else if (c === 63) {
            desc = "Rain";
            icon = "🌧️";
        } else if (c === 65) {
            desc = "Heavy rain";
            icon = "🌧️";
        } else if (c === 66 || c === 67) {
            desc = "Freezing rain";
            icon = "🌧️";
        } else if (c === 71) {
            desc = "Light snow";
            icon = "🌨️";
        } else if (c === 73) {
            desc = "Snow";
            icon = "❄️";
        } else if (c === 75) {
            desc = "Heavy snow";
            icon = "❄️";
        } else if (c === 77) {
            desc = "Snow grains";
            icon = "🌨️";
        } else if (c === 80) {
            desc = "Light showers";
            icon = isDay ? "🌦️" : "🌧️";
        } else if (c === 81 || c === 82) {
            desc = c === 82 ? "Violent showers" : "Heavy showers";
            icon = "🌧️";
        } else if (c === 85) {
            desc = "Snow showers";
            icon = "🌨️";
        } else if (c === 86) {
            desc = "Heavy snow showers";
            icon = "❄️";
        } else if (c === 95) {
            desc = "Thunderstorm";
            icon = "⛈️";
        } else if (c === 96 || c === 99) {
            desc = c === 99 ? "Severe thunderstorm" : "Thunderstorm & hail";
            icon = "⛈️";
        }
    }
    return { desc, icon, iconKey: resolveIconKey(icon, desc) };
}

export function formatTemperature(val, isFahrenheit) {
    let rounded = Math.round(Number(val));
    if (Object.is(rounded, -0) || rounded === -0) rounded = 0;
    return `${rounded}${isFahrenheit ? '°F' : '°C'}`;
}

export async function fetchIpLocation(timeoutMs = 2500) {
    try {
        const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: AbortSignal.timeout(timeoutMs) });
        if (res.ok) {
            const data = await res.json();
            return {
                lat: Number(data.latitude),
                lon: Number(data.longitude),
                city: data.city || ""
            };
        }
    } catch {}

    try {
        const res = await fetch('https://freeipapi.com/api/json', { signal: AbortSignal.timeout(timeoutMs) });
        if (res.ok) {
            const data = await res.json();
            return {
                lat: Number(data.latitude),
                lon: Number(data.longitude),
                city: data.cityName || ""
            };
        }
    } catch {}

    return null;
}

export function parseMetNorwaySymbol(symbolCode) {
    if (!symbolCode) return { desc: 'Clear', icon: '☀️', iconKey: 'clear-day' };
    const code = String(symbolCode).toLowerCase();
    const isNight = code.includes('night');
    const isDay = !isNight;

    let res;
    if (code.includes('thunder')) {
        res = code.includes('snow')
            ? { desc: 'Thundersnow', icon: '⛈️' }
            : { desc: 'Thunderstorm', icon: '⛈️' };
    } else if (code.includes('heavysnow')) {
        res = { desc: 'Heavy snow', icon: '❄️' };
    } else if (code.includes('lightsnow')) {
        res = { desc: 'Light snow', icon: '🌨️' };
    } else if (code.includes('snow')) {
        res = { desc: 'Snow', icon: '❄️' };
    } else if (code.includes('sleet')) {
        res = { desc: 'Sleet', icon: '🌨️' };
    } else if (code.includes('heavyrain')) {
        res = { desc: 'Heavy rain', icon: '🌧️' };
    } else if (code.includes('lightrain')) {
        res = { desc: 'Light rain', icon: isDay ? '🌦️' : '🌧️' };
    } else if (code.includes('rain')) {
        res = { desc: 'Rain', icon: '🌧️' };
    } else if (code.includes('fog')) {
        res = { desc: 'Fog', icon: '🌁' };
    } else if (code.includes('partlycloudy')) {
        res = { desc: 'Partly cloudy', icon: isDay ? '⛅' : '☁️' };
    } else if (code.includes('cloudy')) {
        res = { desc: 'Cloudy', icon: '☁️' };
    } else if (code.includes('fair')) {
        res = { desc: 'Fair', icon: isDay ? '🌤️' : '🌙' };
    } else {
        res = { desc: isDay ? 'Clear sky' : 'Clear night', icon: isDay ? '☀️' : '🌙' };
    }
    return { ...res, iconKey: resolveIconKey(res.icon, res.desc) };
}

export function parseWttrIsDay(localObsDateTime) {
    if (typeof localObsDateTime === 'string') {
        const match = localObsDateTime.match(/(\d{1,2}):\d{2}\s*(AM|PM)?/i);
        if (match) {
            let hour = parseInt(match[1], 10);
            const period = match[2] ? match[2].toUpperCase() : '';
            if (period === 'PM' && hour < 12) hour += 12;
            else if (period === 'AM' && hour === 12) hour = 0;
            return hour >= 6 && hour < 21;
        }
    }
    const hour = new Date().getHours();
    return hour >= 6 && hour < 21;
}

export async function fetchMetNorwayWeather(city, lat, lon, isFahrenheit, timeoutMs = 3500) {
    const coords = await resolveCoordinates(city, lat, lon, timeoutMs);
    if (coords.lat == null || coords.lon == null) {
        throw new Error("Missing coordinates for MET Norway");
    }

    const latParam = Number(coords.lat).toFixed(4);
    const lonParam = Number(coords.lon).toFixed(4);
    const res = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${latParam}&lon=${lonParam}`, {
        signal: AbortSignal.timeout(timeoutMs)
    });
    if (!res.ok) throw new Error(`MET Norway HTTP ${res.status}`);
    const data = await res.json();
    const series = data.properties?.timeseries;
    if (!series || series.length === 0) throw new Error("MET Norway empty timeseries");

    const currItem = series[0];
    const currDetails = currItem.data?.instant?.details;
    const currSymbol = currItem.data?.next_1_hours?.summary?.symbol_code || currItem.data?.next_6_hours?.summary?.symbol_code;
    const { desc, icon, iconKey } = parseMetNorwaySymbol(currSymbol);

    let rawTemp = currDetails?.air_temperature ?? 0;
    if (isFahrenheit) rawTemp = (rawTemp * 9 / 5) + 32;

    return {
        temp: formatTemperature(rawTemp, isFahrenheit),
        desc,
        icon,
        iconKey,
        city: coords.city,
        lat: coords.lat,
        lon: coords.lon
    };
}

export async function fetchWttrWeather(city, lat, lon, isFahrenheit, timeoutMs = 4000) {
    let target = '';
    if (city) {
        target = encodeURIComponent(city);
    } else if (lat != null && lon != null) {
        target = `${lat},${lon}`;
    }
    const res = await fetch(`https://wttr.in/${target}?format=j1`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`wttr HTTP ${res.status}`);
    const data = await res.json();
    const curr = data.current_condition?.[0];
    if (!curr) throw new Error("wttr empty condition");
    const rawTemp = isFahrenheit ? curr.temp_F : curr.temp_C;
    const area = data.nearest_area?.[0];
    const resolvedCity = city || area?.areaName?.[0]?.value || area?.region?.[0]?.value || "";
    const resolvedLat = area?.latitude ? Number(area.latitude) : lat;
    const resolvedLon = area?.longitude ? Number(area.longitude) : lon;
    const isDay = parseWttrIsDay(curr.localObsDateTime);
    const condition = parseWeatherCondition(curr.weatherCode, 'wttr', isDay);
    const descText = curr.weatherDesc?.[0]?.value ? curr.weatherDesc[0].value.trim() : condition.desc;
    return {
        temp: formatTemperature(rawTemp, isFahrenheit),
        desc: descText,
        icon: condition.icon,
        iconKey: resolveIconKey(condition.icon, descText),
        city: resolvedCity,
        lat: resolvedLat,
        lon: resolvedLon
    };
}

export async function resolveCoordinates(city, lat, lon, timeoutMs = 3500) {
    let resolvedLat = lat;
    let resolvedLon = lon;
    let resolvedCity = city;

    if (city && (resolvedLat == null || resolvedLon == null)) {
        try {
            const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`, { signal: AbortSignal.timeout(timeoutMs) });
            if (geoRes.ok) {
                const geoData = await geoRes.json();
                if (geoData.results && geoData.results.length > 0) {
                    resolvedLat = geoData.results[0].latitude;
                    resolvedLon = geoData.results[0].longitude;
                    resolvedCity = geoData.results[0].name;
                }
            }
        } catch {}

        if (resolvedLat == null || resolvedLon == null) {
            try {
                const nomRes = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1`, { signal: AbortSignal.timeout(timeoutMs) });
                if (nomRes.ok) {
                    const nomData = await nomRes.json();
                    if (Array.isArray(nomData) && nomData.length > 0) {
                        resolvedLat = Number(nomData[0].lat);
                        resolvedLon = Number(nomData[0].lon);
                        resolvedCity = nomData[0].name || city;
                    }
                }
            } catch {}
        }
    }

    return { lat: resolvedLat, lon: resolvedLon, city: resolvedCity };
}

export function parse7TimerWeather(weatherCode) {
    const code = String(weatherCode || '').toLowerCase();
    const isNight = code.endsWith('night');
    const isDay = !isNight;
    const base = code.replace(/(day|night)$/, '');

    let res;
    switch (base) {
        case 'clear':
            res = { desc: isDay ? 'Clear sky' : 'Clear night', icon: isDay ? '☀️' : '🌙' };
            break;
        case 'pcloudy':
            res = { desc: 'Partly cloudy', icon: isDay ? '⛅' : '☁️' };
            break;
        case 'mcloudy':
            res = { desc: 'Mostly cloudy', icon: '☁️' };
            break;
        case 'cloudy':
            res = { desc: 'Overcast', icon: '☁️' };
            break;
        case 'humid':
            res = { desc: 'Foggy', icon: '🌁' };
            break;
        case 'lightrain':
            res = { desc: 'Light rain', icon: isDay ? '🌦️' : '🌧️' };
            break;
        case 'oshower':
        case 'ishower':
            res = { desc: 'Showers', icon: isDay ? '🌦️' : '🌧️' };
            break;
        case 'rain':
            res = { desc: 'Rain', icon: '🌧️' };
            break;
        case 'lightsnow':
            res = { desc: 'Light snow', icon: '🌨️' };
            break;
        case 'snow':
            res = { desc: 'Snow', icon: '❄️' };
            break;
        case 'rainsnow':
            res = { desc: 'Sleet', icon: '🌨️' };
            break;
        case 'ts':
        case 'tsrain':
            res = { desc: 'Thunderstorm', icon: '⛈️' };
            break;
        default:
            res = { desc: 'Cloudy', icon: '☁️' };
    }
    return { ...res, iconKey: resolveIconKey(res.icon, res.desc) };
}

export async function fetch7TimerWeather(city, lat, lon, isFahrenheit, timeoutMs = 4500) {
    const coords = await resolveCoordinates(city, lat, lon, timeoutMs);
    if (coords.lat == null || coords.lon == null) {
        throw new Error("Missing coordinates for 7Timer");
    }

    const url = `https://www.7timer.info/bin/civil.php?lon=${Number(coords.lon).toFixed(4)}&lat=${Number(coords.lat).toFixed(4)}&ac=0&unit=metric&output=json&tzshift=0`;
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`7Timer HTTP ${res.status}`);
    const data = await res.json();
    const series = data.dataseries;
    if (!Array.isArray(series) || series.length === 0) throw new Error("7Timer empty dataseries");

    const curr = series[0];
    let rawTemp = Number(curr.temp2m ?? 0);
    if (isFahrenheit) rawTemp = (rawTemp * 9 / 5) + 32;
    const { desc, icon, iconKey } = parse7TimerWeather(curr.weather);

    return {
        temp: formatTemperature(rawTemp, isFahrenheit),
        desc,
        icon,
        iconKey,
        city: coords.city,
        lat: coords.lat,
        lon: coords.lon
    };
}

export async function fetchOpenMeteoWeather(city, lat, lon, isFahrenheit, timeoutMs = 3000) {
    const coords = await resolveCoordinates(city, lat, lon, timeoutMs);
    if (coords.lat == null || coords.lon == null) {
        throw new Error("Missing coordinates for Open-Meteo");
    }

    const unit = isFahrenheit ? '&temperature_unit=fahrenheit' : '';
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current_weather=true${unit}`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const data = await res.json();
    if (!data.current_weather) throw new Error("Open-Meteo empty current_weather");
    const isDay = data.current_weather.is_day !== undefined
        ? Boolean(data.current_weather.is_day)
        : (new Date().getHours() >= 6 && new Date().getHours() < 21);
    const { desc, icon, iconKey } = parseWeatherCondition(data.current_weather.weathercode, 'openmeteo', isDay);
    return {
        temp: formatTemperature(data.current_weather.temperature, isFahrenheit),
        desc,
        icon,
        iconKey,
        city: coords.city,
        lat: coords.lat,
        lon: coords.lon
    };
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatShortDate(date) {
    if (!(date instanceof Date) || isNaN(date)) return '';
    return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

export async function fetchOpenMeteoDetailed(city, lat, lon, isFahrenheit, timeoutMs = 3500) {
    const coords = await resolveCoordinates(city, lat, lon, timeoutMs);
    if (coords.lat == null || coords.lon == null) {
        throw new Error("Missing coordinates for Open-Meteo");
    }

    const tempUnit = isFahrenheit ? '&temperature_unit=fahrenheit' : '';
    const windUnit = isFahrenheit ? '&wind_speed_unit=mph' : '&wind_speed_unit=ms';
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7${tempUnit}${windUnit}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const data = await res.json();

    const curr = data.current;
    if (!curr) throw new Error("Open-Meteo empty current");

    const isDay = curr.is_day !== undefined ? Boolean(curr.is_day) : true;
    const cond = parseWeatherCondition(curr.weather_code, 'openmeteo', isDay);

    const hourlyList = [];
    const hTimes = data.hourly?.time || [];
    const hTemps = data.hourly?.temperature_2m || [];
    const hCodes = data.hourly?.weather_code || [];
    const hPrecip = data.hourly?.precipitation_probability || [];
    const hIsDay = data.hourly?.is_day || [];
    const currPrefix = typeof curr.time === 'string' ? curr.time.slice(0, 13) : '';
    let startIdx = currPrefix ? hTimes.findIndex(t => String(t).slice(0, 13) >= currPrefix) : 0;
    if (startIdx < 0) startIdx = 0;

    for (let i = startIdx; i < Math.min(startIdx + 24, hTimes.length); i++) {
        const isFirst = i === startIdx;
        const tStr = String(hTimes[i] || '');
        const hourLabel = isFirst ? 'Now' : (tStr.includes('T') ? tStr.split('T')[1].slice(0, 5) : tStr);
        const hDay = hIsDay[i] !== undefined ? Boolean(hIsDay[i]) : true;
        const hCond = parseWeatherCondition(hCodes[i] ?? 0, 'openmeteo', hDay);
        const pProb = hPrecip[i] != null ? Math.round(Number(hPrecip[i])) : null;
        hourlyList.push({
            time: hourLabel,
            isNow: isFirst,
            icon: isFirst ? cond.icon : hCond.icon,
            iconKey: isFirst ? cond.iconKey : hCond.iconKey,
            temp: formatTemperature(isFirst ? curr.temperature_2m : hTemps[i], isFahrenheit),
            precip: pProb != null && pProb >= 15 ? `${pProb}%` : ''
        });
    }

    const dailyList = [];
    const dailyTimes = data.daily?.time || [];
    const dailyMax = data.daily?.temperature_2m_max || [];
    const dailyMin = data.daily?.temperature_2m_min || [];
    const dailyCodes = data.daily?.weathercode || [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < Math.min(7, dailyTimes.length); i++) {
        const dDate = new Date(`${dailyTimes[i]}T12:00:00`);
        const dayLabel = i === 0 ? 'Today' : dayNames[dDate.getDay()];
        const dCond = parseWeatherCondition(dailyCodes[i], 'openmeteo', true);
        dailyList.push({
            day: dayLabel,
            date: formatShortDate(dDate),
            icon: dCond.icon,
            iconKey: dCond.iconKey,
            desc: dCond.desc,
            minTemp: formatTemperature(dailyMin[i], isFahrenheit),
            maxTemp: formatTemperature(dailyMax[i], isFahrenheit),
            minVal: Number(dailyMin[i]),
            maxVal: Number(dailyMax[i])
        });
    }

    const currentHumidityVal = curr.relative_humidity_2m != null ? `${Math.round(curr.relative_humidity_2m)}%` : '--';
    const windSpeedSuffix = isFahrenheit ? ' mph' : ' m/s';
    const windSpeedVal = curr.wind_speed_10m != null ? `${Math.round(curr.wind_speed_10m)}${windSpeedSuffix}` : '--';
    const minDayTemp = dailyMin[0] != null ? formatTemperature(dailyMin[0], isFahrenheit) : '--';
    const maxDayTemp = dailyMax[0] != null ? formatTemperature(dailyMax[0], isFahrenheit) : '--';
    const feelsLike = curr.apparent_temperature != null ? formatTemperature(curr.apparent_temperature, isFahrenheit) : null;

    return {
        provider: 'Open-Meteo',
        isFahrenheit,
        city: coords.city || 'Local',
        lat: coords.lat,
        lon: coords.lon,
        current: {
            temp: formatTemperature(curr.temperature_2m, isFahrenheit),
            tempVal: Number(curr.temperature_2m),
            feelsLike,
            desc: cond.desc,
            icon: cond.icon,
            iconKey: cond.iconKey,
            wind: windSpeedVal,
            humidity: currentHumidityVal,
            minTemp: minDayTemp,
            maxTemp: maxDayTemp
        },
        hourly: hourlyList,
        daily: dailyList
    };
}

export async function fetchMetNorwayDetailed(city, lat, lon, isFahrenheit, timeoutMs = 4000) {
    const coords = await resolveCoordinates(city, lat, lon, timeoutMs);
    if (coords.lat == null || coords.lon == null) {
        throw new Error("Missing coordinates for MET Norway");
    }

    const latParam = Number(coords.lat).toFixed(4);
    const lonParam = Number(coords.lon).toFixed(4);
    const res = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${latParam}&lon=${lonParam}`, {
        signal: AbortSignal.timeout(timeoutMs)
    });
    if (!res.ok) throw new Error(`MET Norway HTTP ${res.status}`);
    const data = await res.json();
    const series = data.properties?.timeseries;
    if (!series || series.length === 0) throw new Error("MET Norway empty timeseries");

    const currItem = series[0];
    const currDetails = currItem.data?.instant?.details;
    const currSymbol = currItem.data?.next_1_hours?.summary?.symbol_code || currItem.data?.next_6_hours?.summary?.symbol_code;
    const currCond = parseMetNorwaySymbol(currSymbol);

    const rawCurrTempC = currDetails?.air_temperature ?? 0;
    const rawCurrTemp = isFahrenheit ? (rawCurrTempC * 9 / 5) + 32 : rawCurrTempC;

    const hourlyList = [];
    for (let i = 0; i < Math.min(24, series.length); i++) {
        const item = series[i];
        let t = item.data?.instant?.details?.air_temperature;
        if (t == null) continue;
        if (isFahrenheit) t = (t * 9 / 5) + 32;
        const sym = item.data?.next_1_hours?.summary?.symbol_code || item.data?.next_6_hours?.summary?.symbol_code;
        const hCond = parseMetNorwaySymbol(sym);
        const precipAmt = item.data?.next_1_hours?.details?.precipitation_amount;
        const isFirst = hourlyList.length === 0;
        hourlyList.push({
            time: isFirst ? 'Now' : formatHourLabel(new Date(item.time)),
            isNow: isFirst,
            icon: isFirst ? currCond.icon : hCond.icon,
            iconKey: isFirst ? currCond.iconKey : hCond.iconKey,
            temp: formatTemperature(isFirst ? rawCurrTemp : t, isFahrenheit),
            precip: precipAmt != null && precipAmt >= 0.2 ? `${precipAmt.toFixed(1)}mm` : ''
        });
    }

    const daysMap = new Map();
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (const item of series) {
        const itemDate = new Date(item.time);
        const dayKey = `${itemDate.getFullYear()}-${String(itemDate.getMonth() + 1).padStart(2, '0')}-${String(itemDate.getDate()).padStart(2, '0')}`;
        let t = item.data?.instant?.details?.air_temperature;
        if (t == null) continue;
        if (isFahrenheit) t = (t * 9 / 5) + 32;

        const sym = item.data?.next_6_hours?.summary?.symbol_code || item.data?.next_1_hours?.summary?.symbol_code || item.data?.next_12_hours?.summary?.symbol_code;

        if (!daysMap.has(dayKey)) {
            daysMap.set(dayKey, { min: t, max: t, sym: sym || '' });
        } else {
            const entry = daysMap.get(dayKey);
            if (t < entry.min) entry.min = t;
            if (t > entry.max) entry.max = t;
            if (itemDate.getHours() >= 11 && itemDate.getHours() <= 15 && sym) {
                entry.sym = sym;
            } else if (!entry.sym && sym) {
                entry.sym = sym;
            }
        }
    }

    const dailyList = [];
    let dayIndex = 0;
    for (const [dayKey, entry] of daysMap.entries()) {
        if (dayIndex >= 7) break;
        const dDate = new Date(`${dayKey}T12:00:00`);
        const dayLabel = dayIndex === 0 ? 'Today' : dayNames[dDate.getDay()];
        const dCond = parseMetNorwaySymbol(entry.sym);
        dailyList.push({
            day: dayLabel,
            date: formatShortDate(dDate),
            icon: dCond.icon,
            iconKey: dCond.iconKey,
            desc: dCond.desc,
            minTemp: formatTemperature(entry.min, isFahrenheit),
            maxTemp: formatTemperature(entry.max, isFahrenheit),
            minVal: Number(entry.min),
            maxVal: Number(entry.max)
        });
        dayIndex++;
    }

    const rawWind = currDetails?.wind_speed ?? 0;
    const windSpeedVal = isFahrenheit
        ? `${Math.round(rawWind * 2.237)} mph`
        : `${Math.round(rawWind)} m/s`;
    const humidityNum = currDetails?.relative_humidity;
    const humidityVal = humidityNum != null
        ? `${Math.round(humidityNum)}%`
        : '--';

    const feelsLikeC = computeFeelsLikeC(rawCurrTempC, rawWind, humidityNum);
    const feelsLikeVal = feelsLikeC != null
        ? formatTemperature(isFahrenheit ? (feelsLikeC * 9 / 5) + 32 : feelsLikeC, isFahrenheit)
        : null;

    const todayEntry = dailyList[0];

    return {
        provider: 'MET Norway',
        isFahrenheit,
        city: coords.city || 'Local',
        lat: coords.lat,
        lon: coords.lon,
        current: {
            temp: formatTemperature(rawCurrTemp, isFahrenheit),
            tempVal: Number(rawCurrTemp),
            feelsLike: feelsLikeVal,
            desc: currCond.desc,
            icon: currCond.icon,
            iconKey: currCond.iconKey,
            wind: windSpeedVal,
            humidity: humidityVal,
            minTemp: todayEntry ? todayEntry.minTemp : '--',
            maxTemp: todayEntry ? todayEntry.maxTemp : '--'
        },
        hourly: hourlyList,
        daily: dailyList
    };
}

export async function fetchWttrDetailed(city, lat, lon, isFahrenheit, timeoutMs = 4500) {
    let target = '';
    if (city) {
        target = encodeURIComponent(city);
    } else if (lat != null && lon != null) {
        target = `${lat},${lon}`;
    }
    const res = await fetch(`https://wttr.in/${target}?format=j1`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`wttr HTTP ${res.status}`);
    const data = await res.json();

    const curr = data.current_condition?.[0];
    if (!curr) throw new Error("wttr empty condition");

    const area = data.nearest_area?.[0];
    const resolvedCity = city || area?.areaName?.[0]?.value || area?.region?.[0]?.value || 'Local';
    const resolvedLat = area?.latitude ? Number(area.latitude) : lat;
    const resolvedLon = area?.longitude ? Number(area.longitude) : lon;

    const isDay = parseWttrIsDay(curr.localObsDateTime);
    const cond = parseWeatherCondition(curr.weatherCode, 'wttr', isDay);
    const descText = curr.weatherDesc?.[0]?.value ? curr.weatherDesc[0].value.trim() : cond.desc;
    const currIconKey = resolveIconKey(cond.icon, descText);
    const rawTemp = isFahrenheit ? curr.temp_F : curr.temp_C;
    const rawFeels = isFahrenheit ? curr.FeelsLikeF : curr.FeelsLikeC;

    const weatherDays = data.weather || [];
    const hourlyList = [];
    const nowMs = Date.now();
    for (let dIdx = 0; dIdx < Math.min(2, weatherDays.length); dIdx++) {
        const day = weatherDays[dIdx];
        for (const slot of (day.hourly || [])) {
            const hh = Math.floor(Number(slot.time || 0) / 100);
            const slotDate = new Date(`${day.date}T${String(hh).padStart(2, '0')}:00:00`);
            if (slotDate.getTime() < nowMs - 90 * 60 * 1000) continue;
            const slotIsDay = hh >= 6 && hh < 21;
            const sCond = parseWeatherCondition(slot.weatherCode || 0, 'wttr', slotIsDay);
            const sTemp = isFahrenheit ? slot.tempF : slot.tempC;
            const chance = Math.max(Number(slot.chanceofrain || 0), Number(slot.chanceofsnow || 0));
            const isFirst = hourlyList.length === 0;
            hourlyList.push({
                time: isFirst ? 'Now' : formatHourLabel(slotDate),
                isNow: isFirst,
                icon: isFirst ? cond.icon : sCond.icon,
                iconKey: isFirst ? currIconKey : sCond.iconKey,
                temp: formatTemperature(isFirst ? rawTemp : sTemp, isFahrenheit),
                precip: chance >= 15 ? `${chance}%` : ''
            });
            if (hourlyList.length >= 10) break;
        }
        if (hourlyList.length >= 10) break;
    }

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dailyList = [];
    for (let i = 0; i < weatherDays.length; i++) {
        const day = weatherDays[i];
        const dDate = new Date(`${day.date}T12:00:00`);
        const dayLabel = i === 0 ? 'Today' : dayNames[dDate.getDay()];
        const midHour = day.hourly?.[4] || day.hourly?.[0];
        const dCond = parseWeatherCondition(midHour?.weatherCode || 0, 'wttr', true);
        const minVal = isFahrenheit ? day.mintempF : day.mintempC;
        const maxVal = isFahrenheit ? day.maxtempF : day.maxtempC;
        dailyList.push({
            day: dayLabel,
            date: formatShortDate(dDate),
            icon: dCond.icon,
            iconKey: dCond.iconKey,
            desc: dCond.desc,
            minTemp: formatTemperature(minVal, isFahrenheit),
            maxTemp: formatTemperature(maxVal, isFahrenheit),
            minVal: Number(minVal),
            maxVal: Number(maxVal)
        });
    }

    const windVal = isFahrenheit
        ? `${curr.windspeedMiles || 0} mph`
        : `${Math.round((curr.windspeedKmph || 0) / 3.6)} m/s`;

    return {
        provider: 'wttr.in',
        isFahrenheit,
        city: resolvedCity,
        lat: resolvedLat,
        lon: resolvedLon,
        current: {
            temp: formatTemperature(rawTemp, isFahrenheit),
            tempVal: Number(rawTemp),
            feelsLike: rawFeels != null ? formatTemperature(rawFeels, isFahrenheit) : null,
            desc: descText,
            icon: cond.icon,
            iconKey: currIconKey,
            wind: windVal,
            humidity: `${curr.humidity || '--'}%`,
            minTemp: dailyList[0] ? dailyList[0].minTemp : '--',
            maxTemp: dailyList[0] ? dailyList[0].maxTemp : '--'
        },
        hourly: hourlyList,
        daily: dailyList
    };
}

export async function fetch7TimerDetailed(city, lat, lon, isFahrenheit, timeoutMs = 5000) {
    const coords = await resolveCoordinates(city, lat, lon, timeoutMs);
    if (coords.lat == null || coords.lon == null) {
        throw new Error("Missing coordinates for 7Timer");
    }

    const latParam = Number(coords.lat).toFixed(4);
    const lonParam = Number(coords.lon).toFixed(4);
    const civilUrl = `https://www.7timer.info/bin/civil.php?lon=${lonParam}&lat=${latParam}&ac=0&unit=metric&output=json&tzshift=0`;
    const lightUrl = `https://www.7timer.info/bin/civillight.php?lon=${lonParam}&lat=${latParam}&ac=0&unit=metric&output=json&tzshift=0`;

    const [civilRes, lightRes] = await Promise.all([
        fetch(civilUrl, { signal: AbortSignal.timeout(timeoutMs) }),
        fetch(lightUrl, { signal: AbortSignal.timeout(timeoutMs) })
    ]);
    if (!civilRes.ok) throw new Error(`7Timer civil HTTP ${civilRes.status}`);

    const civilData = await civilRes.json();
    const series = civilData.dataseries;
    if (!Array.isArray(series) || series.length === 0) throw new Error("7Timer empty dataseries");

    const initStr = String(civilData.init || '');
    let initMs = Date.now();
    if (/^\d{10}$/.test(initStr)) {
        const y = Number(initStr.slice(0, 4));
        const m = Number(initStr.slice(4, 6)) - 1;
        const d = Number(initStr.slice(6, 8));
        const h = Number(initStr.slice(8, 10));
        initMs = Date.UTC(y, m, d, h, 0, 0);
    }

    const nowMs = Date.now();
    let currIdx = series.findIndex(item => (initMs + Number(item.timepoint || 0) * 3600000) >= nowMs - 90 * 60000);
    if (currIdx < 0) currIdx = 0;

    const curr = series[currIdx];
    const rawCurrTempC = Number(curr.temp2m ?? 0);
    const rawCurrTemp = isFahrenheit ? (rawCurrTempC * 9 / 5) + 32 : rawCurrTempC;
    const currCond = parse7TimerWeather(curr.weather);

    const beaufortMs = { 1: 1, 2: 3, 3: 5, 4: 7, 5: 10, 6: 12, 7: 16, 8: 19 };
    const windLevel = Number(curr.wind10m?.speed ?? 1);
    const windMs = beaufortMs[windLevel] ?? Math.max(1, windLevel * 2);
    const windVal = isFahrenheit
        ? `${Math.round(windMs * 2.237)} mph`
        : `${windMs} m/s`;

    const rhRaw = curr.rh2m != null ? String(curr.rh2m).trim() : '--';
    const rhNum = parseFloat(rhRaw);
    const humidityVal = rhRaw === '--' ? '--' : (rhRaw.endsWith('%') ? rhRaw : `${rhRaw}%`);

    const feelsLikeC = computeFeelsLikeC(rawCurrTempC, windMs, isNaN(rhNum) ? 50 : rhNum);
    const feelsLikeVal = feelsLikeC != null
        ? formatTemperature(isFahrenheit ? (feelsLikeC * 9 / 5) + 32 : feelsLikeC, isFahrenheit)
        : null;

    const hourlyList = [];
    for (let i = currIdx; i < Math.min(currIdx + 10, series.length); i++) {
        const pt = series[i];
        const ptDate = new Date(initMs + Number(pt.timepoint || 0) * 3600000);
        const hCond = parse7TimerWeather(pt.weather);
        let hTemp = Number(pt.temp2m ?? 0);
        if (isFahrenheit) hTemp = (hTemp * 9 / 5) + 32;
        hourlyList.push({
            time: i === currIdx ? 'Now' : formatHourLabel(ptDate),
            isNow: i === currIdx,
            icon: hCond.icon,
            iconKey: hCond.iconKey,
            temp: formatTemperature(hTemp, isFahrenheit),
            precip: pt.prec_type && pt.prec_type !== 'none' ? pt.prec_type : ''
        });
    }

    const dailyList = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    if (lightRes.ok) {
        try {
            const lightData = await lightRes.json();
            const lightSeries = lightData.dataseries || [];
            for (let i = 0; i < Math.min(7, lightSeries.length); i++) {
                const day = lightSeries[i];
                const dStr = String(day.date || '');
                const formattedDate = dStr.length === 8 ? `${dStr.slice(0, 4)}-${dStr.slice(4, 6)}-${dStr.slice(6, 8)}` : '';
                const dDate = formattedDate ? new Date(`${formattedDate}T12:00:00`) : new Date(Date.now() + i * 86400000);
                const dayLabel = i === 0 ? 'Today' : dayNames[dDate.getDay()];
                const dCond = parse7TimerWeather(day.weather);
                let minVal = Number(day.temp2m?.min ?? 0);
                let maxVal = Number(day.temp2m?.max ?? 0);
                if (isFahrenheit) {
                    minVal = (minVal * 9 / 5) + 32;
                    maxVal = (maxVal * 9 / 5) + 32;
                }
                dailyList.push({
                    day: dayLabel,
                    date: formatShortDate(dDate),
                    icon: dCond.icon,
                    iconKey: dCond.iconKey,
                    desc: dCond.desc,
                    minTemp: formatTemperature(minVal, isFahrenheit),
                    maxTemp: formatTemperature(maxVal, isFahrenheit),
                    minVal,
                    maxVal
                });
            }
        } catch {}
    }

    const todayEntry = dailyList[0];

    return {
        provider: '7Timer!',
        isFahrenheit,
        city: coords.city || 'Local',
        lat: coords.lat,
        lon: coords.lon,
        current: {
            temp: formatTemperature(rawCurrTemp, isFahrenheit),
            tempVal: Number(rawCurrTemp),
            feelsLike: feelsLikeVal,
            desc: currCond.desc,
            icon: currCond.icon,
            iconKey: currCond.iconKey,
            wind: windVal,
            humidity: humidityVal,
            minTemp: todayEntry ? todayEntry.minTemp : '--',
            maxTemp: todayEntry ? todayEntry.maxTemp : '--'
        },
        hourly: hourlyList,
        daily: dailyList
    };
}

export async function fetchDetailedForecast(city, lat, lon, isFahrenheit, preferredProvider = 'auto') {
    let resolvedLat = lat;
    let resolvedLon = lon;
    let resolvedCity = city;

    if (!resolvedCity && (resolvedLat == null || resolvedLon == null)) {
        const loc = await fetchIpLocation();
        if (loc) {
            resolvedLat = loc.lat;
            resolvedLon = loc.lon;
            resolvedCity = loc.city;
        }
    } else if (resolvedCity && (resolvedLat == null || resolvedLon == null)) {
        const coords = await resolveCoordinates(resolvedCity, resolvedLat, resolvedLon);
        resolvedLat = coords.lat;
        resolvedLon = coords.lon;
        resolvedCity = coords.city;
    }

    const providerFetchers = {
        openmeteo: () => fetchOpenMeteoDetailed(resolvedCity, resolvedLat, resolvedLon, isFahrenheit),
        metno: () => fetchMetNorwayDetailed(resolvedCity, resolvedLat, resolvedLon, isFahrenheit),
        '7timer': () => fetch7TimerDetailed(resolvedCity, resolvedLat, resolvedLon, isFahrenheit),
        wttr: () => fetchWttrDetailed(resolvedCity, resolvedLat, resolvedLon, isFahrenheit)
    };

    const order = ['openmeteo', 'metno', '7timer', 'wttr'];
    if (preferredProvider && preferredProvider !== 'auto' && providerFetchers[preferredProvider]) {
        order.splice(order.indexOf(preferredProvider), 1);
        order.unshift(preferredProvider);
    }

    let lastErr;
    for (const key of order) {
        try {
            return await providerFetchers[key]();
        } catch (err) {
            lastErr = err;
        }
    }
    throw lastErr || new Error('All weather providers failed');
}

export function renderWeatherCard(data, serviceUrl) {
    const card = document.getElementById('weather-card');
    if (!card || !data) return;

    const cityEl = document.getElementById('wc-city');
    const badgeEl = document.getElementById('wc-provider-badge');
    const extLink = document.getElementById('wc-external-link');
    const iconEl = document.getElementById('wc-current-icon');
    const tempEl = document.getElementById('wc-current-temp');
    const descEl = document.getElementById('wc-current-desc');
    const feelsEl = document.getElementById('wc-feels-like');
    const windEl = document.getElementById('wc-wind');
    const humEl = document.getElementById('wc-humidity');
    const rangeEl = document.getElementById('wc-range');
    const hourlySectionEl = document.getElementById('wc-hourly-section');
    const hourlyListEl = document.getElementById('wc-hourly-list');
    const dailyLabelEl = document.getElementById('wc-daily-label');
    const dailyListEl = document.getElementById('wc-daily-list');

    if (cityEl) cityEl.textContent = data.city || 'Local';
    if (badgeEl) {
        badgeEl.textContent = data.provider || 'Forecast';
        const nameToKey = {
            'Open-Meteo': 'openmeteo',
            'MET Norway': 'metno',
            '7Timer!': '7timer',
            'wttr.in': 'wttr'
        };
        badgeEl.dataset.providerKey = nameToKey[data.provider] || '';
    }
    if (extLink && serviceUrl) extLink.href = serviceUrl;

    const isFahrenheit = Boolean(data.isFahrenheit || state.settings.weatherUnit === 'fahrenheit');

    if (data.current) {
        if (iconEl) renderWeatherSvg(iconEl, data.current.iconKey, data.current.icon, data.current.desc);
        if (tempEl) tempEl.textContent = data.current.temp || '--°';
        if (descEl) descEl.textContent = data.current.desc || '--';
        if (feelsEl) {
            feelsEl.textContent = (data.current.feelsLike && data.current.feelsLike !== data.current.temp)
                ? `Feels like ${data.current.feelsLike}`
                : '';
        }
        if (windEl) windEl.textContent = data.current.wind || '--';
        if (humEl) humEl.textContent = data.current.humidity || '--';
        if (rangeEl) rangeEl.textContent = `${data.current.minTemp} / ${data.current.maxTemp}`;
    }

    if (hourlySectionEl && hourlyListEl) {
        if (Array.isArray(data.hourly) && data.hourly.length > 0) {
            hourlySectionEl.classList.remove('hidden');
            const hourlyNodes = data.hourly.map((h) => {
                const item = document.createElement('div');
                item.className = h.isNow ? 'wc-hourly-item wc-hourly-item--now' : 'wc-hourly-item';

                const timeSpan = document.createElement('span');
                timeSpan.className = 'wc-hourly-time';
                timeSpan.textContent = h.time || '';

                const hIconSpan = document.createElement('span');
                hIconSpan.className = 'wc-hourly-icon';
                renderWeatherSvg(hIconSpan, h.iconKey, h.icon, '');

                const hTempSpan = document.createElement('span');
                hTempSpan.className = 'wc-hourly-temp';
                hTempSpan.textContent = h.temp || '--°';

                item.append(timeSpan, hIconSpan, hTempSpan);

                if (h.precip) {
                    const pSpan = document.createElement('span');
                    pSpan.className = 'wc-hourly-precip';
                    pSpan.textContent = h.precip;
                    item.appendChild(pSpan);
                }

                return item;
            });
            hourlyListEl.replaceChildren(...hourlyNodes);
            hourlyListEl.scrollLeft = 0;
        } else {
            hourlySectionEl.classList.add('hidden');
        }
    }

    if (dailyListEl && Array.isArray(data.daily)) {
        if (dailyLabelEl && data.daily.length > 0) {
            dailyLabelEl.textContent = `${data.daily.length}-Day Forecast`;
        }
        const numericMins = data.daily.map(d => d.minVal).filter(v => typeof v === 'number' && !isNaN(v));
        const numericMaxs = data.daily.map(d => d.maxVal).filter(v => typeof v === 'number' && !isNaN(v));
        const hasRange = numericMins.length > 0 && numericMaxs.length > 0;
        const globalMin = hasRange ? Math.min(...numericMins) : 0;
        const globalMax = hasRange ? Math.max(...numericMaxs) : 100;
        const span = Math.max(1, globalMax - globalMin);

        const dailyNodes = data.daily.map((item, idx) => {
            let leftPct = 0;
            let widthPct = 100;
            if (hasRange && typeof item.minVal === 'number' && typeof item.maxVal === 'number') {
                const rawLeft = ((item.minVal - globalMin) / span) * 100;
                const rawWidth = ((item.maxVal - item.minVal) / span) * 100;
                widthPct = Math.max(16, Math.min(100, rawWidth));
                leftPct = Math.max(0, Math.min(100 - widthPct, rawLeft - Math.max(0, widthPct - rawWidth) / 2));
            }

            const row = document.createElement('div');
            row.className = idx === 0 ? 'wc-daily-item wc-daily-item--today' : 'wc-daily-item';

            const dayCol = document.createElement('div');
            dayCol.className = 'wc-daily-day';

            const dayName = document.createElement('span');
            dayName.className = 'wc-daily-name';
            dayName.textContent = item.day || '';
            dayCol.appendChild(dayName);

            if (item.date) {
                const dayDate = document.createElement('span');
                dayDate.className = 'wc-daily-date';
                dayDate.textContent = item.date;
                dayCol.appendChild(dayDate);
            }

            const iconSpan = document.createElement('span');
            iconSpan.className = 'wc-daily-icon';
            renderWeatherSvg(iconSpan, item.iconKey, item.icon, item.desc);

            const descSpan = document.createElement('span');
            descSpan.className = 'wc-daily-desc';
            descSpan.textContent = item.desc || '';

            const rangeWrap = document.createElement('div');
            rangeWrap.className = 'wc-daily-range';

            const minSpan = document.createElement('span');
            minSpan.className = 'wc-daily-min';
            minSpan.textContent = item.minTemp || '';

            const barTrack = document.createElement('div');
            barTrack.className = 'wc-daily-bar-track';

            const barFill = document.createElement('div');
            barFill.className = 'wc-daily-bar-fill';
            barFill.style.left = `${leftPct.toFixed(1)}%`;
            barFill.style.width = `${widthPct.toFixed(1)}%`;

            const colorStart = getTempColorHex(item.minVal, isFahrenheit);
            const colorEnd = getTempColorHex(item.maxVal, isFahrenheit);
            barFill.style.background = `linear-gradient(90deg, ${colorStart}, ${colorEnd})`;
            barTrack.appendChild(barFill);

            if (idx === 0 && data.current && typeof data.current.tempVal === 'number' && !isNaN(data.current.tempVal) && hasRange) {
                const clamped = Math.max(globalMin, Math.min(globalMax, data.current.tempVal));
                const dotPct = Math.max(4, Math.min(96, ((clamped - globalMin) / span) * 100));
                const dot = document.createElement('div');
                dot.className = 'wc-daily-bar-dot';
                dot.style.left = `${dotPct.toFixed(1)}%`;
                dot.title = `Current: ${data.current.temp}`;
                barTrack.appendChild(dot);
            }

            const maxSpan = document.createElement('span');
            maxSpan.className = 'wc-daily-max';
            maxSpan.textContent = item.maxTemp || '';

            rangeWrap.append(minSpan, barTrack, maxSpan);
            row.append(dayCol, iconSpan, descSpan, rangeWrap);
            return row;
        });

        dailyListEl.replaceChildren(...dailyNodes);
    }
}

function syncMainWidgetFromCardData(data, serviceUrl, cityQuery, unit, provider) {
    if (!data || !data.current) return;
    const domWeather = document.getElementById('weather');
    const domWeatherTemp = document.getElementById('weather-temp');
    const domWeatherDesc = document.getElementById('weather-desc');
    const domWeatherIcon = document.getElementById('weather-icon');
    const displayCity = data.city || 'Local';

    const iconSvg = getWeatherSvg(data.current.iconKey, data.current.icon, data.current.desc);
    if (domWeatherTemp) domWeatherTemp.textContent = data.current.temp;
    if (domWeatherDesc) domWeatherDesc.textContent = `${data.current.desc}, ${displayCity}`;
    if (domWeatherIcon) domWeatherIcon.innerHTML = iconSvg;
    if (domWeather && serviceUrl) domWeather.href = serviceUrl;

    try {
        localStorage.setItem('nova_weather_cache', JSON.stringify({
            temp: data.current.temp,
            desc: `${data.current.desc}, ${displayCity}`,
            icon: data.current.icon,
            iconKey: data.current.iconKey,
            iconSvg,
            serviceUrl,
            city: displayCity,
            lat: data.lat,
            lon: data.lon,
            timestamp: Date.now(),
            cityQuery,
            unit,
            provider
        }));
    } catch {}
}

let isCardLoading = false;
let weatherEventsInitialized = false;
const DETAILED_CACHE_KEY = 'nova_detailed_weather_cache_v6';

export function closeWeatherCard() {
    const card = document.getElementById('weather-card');
    const backdrop = document.getElementById('weather-backdrop');
    if (card) {
        card.classList.remove('show');
        card.classList.add('hide');
    }
    if (backdrop) {
        backdrop.classList.add('hide');
    }
}

export async function openWeatherCard(force = false) {
    const card = document.getElementById('weather-card');
    const backdrop = document.getElementById('weather-backdrop');
    const refreshBtn = document.getElementById('wc-refresh-btn');
    if (!card) return;

    if (backdrop) backdrop.classList.remove('hide');
    card.classList.remove('hide');
    card.classList.add('show');

    const settings = state.settings;
    const isFahrenheit = settings.weatherUnit === 'fahrenheit';
    const cityQuery = settings.weatherCity.trim();
    const provider = settings.weatherProvider || 'auto';

    let staleCacheData = null;
    const cacheRaw = localStorage.getItem(DETAILED_CACHE_KEY);
    if (cacheRaw) {
        try {
            const cached = JSON.parse(cacheRaw);
            const sameCity = (cached.cityQuery || '') === cityQuery;
            const sameUnit = cached.unit === settings.weatherUnit;
            const sameProvider = (cached.provider || 'auto') === provider;
            if (sameCity && sameUnit && sameProvider && cached.data) {
                staleCacheData = cached.data;
                const isFresh = cached.timestamp && (Date.now() - cached.timestamp < 15 * 60 * 1000);
                if (!force && isFresh) {
                    const serviceUrl = getForecastUrl(cached.data.provider || provider, cached.data.city, cached.data.lat, cached.data.lon);
                    renderWeatherCard(cached.data, serviceUrl);
                    return;
                }
            }
        } catch {}
    }

    if (isCardLoading) return;
    isCardLoading = true;
    card.classList.add('is-loading');
    if (refreshBtn) refreshBtn.classList.add('is-spinning');

    let knownLat = null;
    let knownLon = null;
    let knownCity = cityQuery;
    try {
        const wCache = JSON.parse(localStorage.getItem('nova_weather_cache') || 'null');
        if (wCache && (wCache.cityQuery || '') === cityQuery) {
            knownLat = wCache.lat ?? null;
            knownLon = wCache.lon ?? null;
            knownCity = knownCity || wCache.city || '';
        }
    } catch {}

    try {
        const data = await fetchDetailedForecast(knownCity, knownLat, knownLon, isFahrenheit, provider);
        const serviceUrl = getForecastUrl(data.provider || provider, data.city, data.lat, data.lon);
        renderWeatherCard(data, serviceUrl);
        syncMainWidgetFromCardData(data, serviceUrl, cityQuery, settings.weatherUnit, provider);

        try {
            localStorage.setItem(DETAILED_CACHE_KEY, JSON.stringify({
                data,
                timestamp: Date.now(),
                cityQuery,
                unit: settings.weatherUnit,
                provider
            }));
        } catch {}
    } catch {
        if (staleCacheData) {
            const serviceUrl = getForecastUrl(staleCacheData.provider || provider, staleCacheData.city, staleCacheData.lat, staleCacheData.lon);
            renderWeatherCard(staleCacheData, serviceUrl);
        } else {
            const descEl = document.getElementById('wc-current-desc');
            if (descEl) descEl.textContent = 'Forecast unavailable';
        }
    } finally {
        isCardLoading = false;
        card.classList.remove('is-loading');
        if (refreshBtn) refreshBtn.classList.remove('is-spinning');
    }
}

export function toggleWeatherCard() {
    const card = document.getElementById('weather-card');
    if (!card) return;
    if (card.classList.contains('show')) {
        closeWeatherCard();
    } else {
        openWeatherCard();
    }
}

export function initWeatherEvents() {
    if (weatherEventsInitialized) return;
    weatherEventsInitialized = true;

    const domWeather = document.getElementById('weather');
    const card = document.getElementById('weather-card');
    const backdrop = document.getElementById('weather-backdrop');
    const closeBtn = document.getElementById('wc-close-btn');
    const refreshBtn = document.getElementById('wc-refresh-btn');
    const providerBadge = document.getElementById('wc-provider-badge');
    const hourlyListEl = document.getElementById('wc-hourly-list');

    if (domWeather) {
        domWeather.addEventListener('click', (e) => {
            e.preventDefault();
            toggleWeatherCard();
        });
    }

    if (hourlyListEl) {
        hourlyListEl.addEventListener('wheel', (e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                hourlyListEl.scrollLeft += e.deltaY;
            }
        }, { passive: false });
    }

    if (providerBadge) {
        const providerCycle = ['openmeteo', 'metno', '7timer', 'wttr'];
        providerBadge.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isCardLoading) return;
            const settingProvider = state.settings.weatherProvider || 'auto';
            const current = settingProvider === 'auto'
                ? (providerBadge.dataset.providerKey || 'openmeteo')
                : settingProvider;
            const idx = providerCycle.indexOf(current);
            const nextProvider = providerCycle[(idx + 1) % providerCycle.length];
            emit('weather:setProvider', nextProvider);
            localStorage.removeItem(DETAILED_CACHE_KEY);
            providerBadge.textContent = '...';
            openWeatherCard(true);
        });
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            localStorage.removeItem(DETAILED_CACHE_KEY);
            openWeatherCard(true);
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeWeatherCard();
        });
    }

    if (backdrop) {
        backdrop.addEventListener('click', () => {
            closeWeatherCard();
        });
    }

    document.addEventListener('click', (e) => {
        if (!card || !card.classList.contains('show')) return;
        if (!card.contains(e.target) && !domWeather?.contains(e.target)) {
            closeWeatherCard();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && card && card.classList.contains('show')) {
            e.stopPropagation();
            closeWeatherCard();
        }
    });
}

export async function updateWeather(force = false) {
    const settings = state.settings;
    const domWeather = document.getElementById('weather');
    const domWeatherTemp = document.getElementById('weather-temp');
    const domWeatherDesc = document.getElementById('weather-desc');
    const domWeatherIcon = document.getElementById('weather-icon');
    if (!domWeather || !domWeatherTemp || !domWeatherDesc || !domWeatherIcon) return;

    initWeatherEvents();

    if (!settings.weatherEnabled) {
        domWeather.classList.add('hidden');
        closeWeatherCard();
        return;
    }

    const provider = settings.weatherProvider || 'auto';
    const cacheRaw = localStorage.getItem('nova_weather_cache');
    if (!force && cacheRaw) {
        try {
            const cached = JSON.parse(cacheRaw);
            const isFresh = cached.timestamp && (Date.now() - cached.timestamp < 20 * 60 * 1000);
            const sameCity = (cached.cityQuery || '') === settings.weatherCity.trim();
            const sameUnit = cached.unit === settings.weatherUnit;
            const sameProvider = (cached.provider || 'auto') === provider;
            if (isFresh && sameCity && sameUnit && sameProvider) {
                if (cached.icon === '🌫️') cached.icon = '🌁';
                const iconSvg = getWeatherSvg(cached.iconKey, cached.icon, cached.desc);
                domWeatherTemp.textContent = cached.temp;
                domWeatherDesc.textContent = cached.desc;
                domWeatherIcon.innerHTML = iconSvg;
                if (cached.serviceUrl) domWeather.href = cached.serviceUrl;
                domWeather.classList.remove('hidden');
                if (cached.iconSvg !== iconSvg) {
                    try {
                        localStorage.setItem('nova_weather_cache', JSON.stringify({ ...cached, iconSvg }));
                    } catch {}
                }
                return;
            }
        } catch {}
    }

    try {
        const isFahrenheit = settings.weatherUnit === 'fahrenheit';
        const cityQuery = settings.weatherCity.trim();

        let initialLat = null;
        let initialLon = null;
        let initialCity = cityQuery;

        if (cityQuery) {
            if (cacheRaw) {
                try {
                    const cached = JSON.parse(cacheRaw);
                    if ((cached.cityQuery || '') === cityQuery && cached.lat != null && cached.lon != null) {
                        initialLat = cached.lat;
                        initialLon = cached.lon;
                        initialCity = cached.city || cityQuery;
                    }
                } catch {}
            }
            if (initialLat == null || initialLon == null) {
                const coords = await resolveCoordinates(cityQuery, null, null);
                initialLat = coords.lat;
                initialLon = coords.lon;
                initialCity = coords.city || cityQuery;
            }
        } else {
            const ipLocation = await fetchIpLocation();
            if (ipLocation) {
                initialLat = ipLocation.lat;
                initialLon = ipLocation.lon;
                initialCity = ipLocation.city;
            }
        }

        const providerFetchers = {
            openmeteo: () => fetchOpenMeteoWeather(initialCity, initialLat, initialLon, isFahrenheit),
            metno: () => fetchMetNorwayWeather(initialCity, initialLat, initialLon, isFahrenheit),
            '7timer': () => fetch7TimerWeather(initialCity, initialLat, initialLon, isFahrenheit),
            wttr: () => fetchWttrWeather(initialCity, initialLat, initialLon, isFahrenheit)
        };

        const order = (initialCity || (initialLat != null && initialLon != null))
            ? ['openmeteo', 'metno', '7timer', 'wttr']
            : ['wttr'];
        if (provider !== 'auto' && providerFetchers[provider]) {
            const existingIdx = order.indexOf(provider);
            if (existingIdx !== -1) order.splice(existingIdx, 1);
            order.unshift(provider);
        }

        let weatherData = null;
        let lastErr = null;
        for (const key of order) {
            try {
                weatherData = await providerFetchers[key]();
                break;
            } catch (err) {
                lastErr = err;
            }
        }
        if (!weatherData) {
            throw lastErr || new Error('All weather providers failed');
        }

        const displayCity = weatherData.city || initialCity || "Local";
        const serviceUrl = getForecastUrl(provider, displayCity, weatherData.lat, weatherData.lon);
        const iconSvg = getWeatherSvg(weatherData.iconKey, weatherData.icon, weatherData.desc);

        domWeatherTemp.textContent = weatherData.temp;
        domWeatherDesc.textContent = `${weatherData.desc}, ${displayCity}`;
        domWeatherIcon.innerHTML = iconSvg;
        domWeather.href = serviceUrl;
        domWeather.classList.remove('hidden');

        try {
            localStorage.setItem('nova_weather_cache', JSON.stringify({
                temp: weatherData.temp,
                desc: `${weatherData.desc}, ${displayCity}`,
                icon: weatherData.icon,
                iconKey: weatherData.iconKey,
                iconSvg,
                serviceUrl,
                city: displayCity,
                lat: weatherData.lat,
                lon: weatherData.lon,
                timestamp: Date.now(),
                cityQuery,
                unit: settings.weatherUnit,
                provider
            }));
        } catch {}
    } catch {
        if (!localStorage.getItem('nova_weather_cache')) {
            domWeatherDesc.textContent = "Weather offline";
            renderWeatherSvg(domWeatherIcon, 'offline', '❌', '');
            domWeather.classList.remove('hidden');
        }
    }
}