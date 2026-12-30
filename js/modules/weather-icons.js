export const WEATHER_SVG_ICONS = {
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

export function resolveIconKey(iconOrEmoji, desc = '') {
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

export function getWeatherSvg(iconKey, fallbackEmoji = '', desc = '') {
    const key = resolveIconKey(iconKey || fallbackEmoji, desc);
    return WEATHER_SVG_ICONS[key] || WEATHER_SVG_ICONS['clear-day'];
}

export function renderWeatherSvg(el, iconKey, fallbackEmoji = '', desc = '') {
    if (!el) return;
    el.innerHTML = getWeatherSvg(iconKey, fallbackEmoji, desc);
}
