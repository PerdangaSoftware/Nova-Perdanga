import state, { emit } from './state.js';
import { getWeatherSvg, renderWeatherSvg } from './weather-icons.js';
import {
    getForecastUrl,
    parseWeatherCondition,
    formatTemperature,
    fetchIpLocation,
    parseMetNorwaySymbol,
    parseWttrIsDay,
    fetchMetNorwayWeather,
    fetchWttrWeather,
    resolveCoordinates,
    parse7TimerWeather,
    fetch7TimerWeather,
    fetchOpenMeteoWeather,
    fetchOpenMeteoDetailed,
    fetchMetNorwayDetailed,
    fetchWttrDetailed,
    fetch7TimerDetailed,
    fetchDetailedForecast
} from './weather-providers.js';

export {
    getForecastUrl,
    parseWeatherCondition,
    formatTemperature,
    fetchIpLocation,
    parseMetNorwaySymbol,
    parseWttrIsDay,
    fetchMetNorwayWeather,
    fetchWttrWeather,
    resolveCoordinates,
    parse7TimerWeather,
    fetch7TimerWeather,
    fetchOpenMeteoWeather,
    fetchOpenMeteoDetailed,
    fetchMetNorwayDetailed,
    fetchWttrDetailed,
    fetch7TimerDetailed,
    fetchDetailedForecast
};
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


export function buildSmoothSplinePath(points) {
    if (!Array.isArray(points) || points.length === 0) return '';
    if (points.length === 1) {
        return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    }
    const fmt = (n) => Number(n).toFixed(2);
    let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i];
        const p1 = points[i + 1];
        const midX = (p0.x + p1.x) / 2;
        d += ` C ${fmt(midX)} ${fmt(p0.y)}, ${fmt(midX)} ${fmt(p1.y)}, ${fmt(p1.x)} ${fmt(p1.y)}`;
    }
    return d;
}

function formatDegreeShort(val, fallbackStr = '--') {
    if (typeof val === 'number' && Number.isFinite(val)) {
        let rounded = Math.round(val);
        if (Object.is(rounded, -0) || rounded === -0) rounded = 0;
        return rounded < 0 ? `−${Math.abs(rounded)}°` : `${rounded}°`;
    }
    return String(fallbackStr || '--').replace(/[CF]$/i, '').replace('-', '−');
}

function formatColumnSubdate(item, idx, prevItem) {
    if (idx === 0) return 'Today';
    if (item.dayNum && item.monthNum) {
        const monthChanged = !prevItem || prevItem.monthNum !== item.monthNum || item.dayNum === '01';
        return monthChanged ? `${item.dayNum}.${item.monthNum}` : item.dayNum;
    }
    return item.date || '';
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
        const days = data.daily;
        const count = days.length;
        if (count === 0) {
            dailyListEl.replaceChildren();
        } else {
            const numericMins = days.map(d => d.minVal).filter(v => typeof v === 'number' && !isNaN(v));
            const numericMaxs = days.map(d => d.maxVal).filter(v => typeof v === 'number' && !isNaN(v));
            const hasRange = numericMins.length > 0 && numericMaxs.length > 0;
            const globalMin = hasRange ? Math.min(...numericMins) : 0;
            const globalMax = hasRange ? Math.max(...numericMaxs) : 10;
            const span = Math.max(1, globalMax - globalMin);

            const graphH = 88;
            const padTop = 14;
            const padBottom = 14;
            const usableH = graphH - padTop - padBottom;
            const colUnit = 100;
            const svgW = count * colUnit;

            const toY = (val, fallbackPct) => {
                if (!hasRange || typeof val !== 'number' || isNaN(val)) {
                    return (fallbackPct / 100) * graphH;
                }
                const norm = (val - globalMin) / span;
                return padTop + (1 - norm) * usableH;
            };

            const maxPts = [];
            const minPts = [];
            for (let i = 0; i < count; i++) {
                const cx = (i + 0.5) * colUnit;
                maxPts.push({ x: cx, y: toY(days[i].maxVal, 28) });
                minPts.push({ x: cx, y: toY(days[i].minVal, 74) });
            }

            const chartWrap = document.createElement('div');
            chartWrap.className = 'wc-daily-chart';
            chartWrap.style.setProperty('--wc-days', String(count));

            const svgNS = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(svgNS, 'svg');
            svg.setAttribute('class', 'wc-daily-svg');
            svg.setAttribute('viewBox', `0 0 ${svgW} ${graphH}`);
            svg.setAttribute('preserveAspectRatio', 'none');
            svg.setAttribute('aria-hidden', 'true');

            const maxSplineD = buildSmoothSplinePath(maxPts);

            const defs = document.createElementNS(svgNS, 'defs');
            const grad = document.createElementNS(svgNS, 'linearGradient');
            grad.setAttribute('id', 'wc-max-area-grad');
            grad.setAttribute('x1', '0');
            grad.setAttribute('y1', '0');
            grad.setAttribute('x2', '0');
            grad.setAttribute('y2', '1');
            const stopTop = document.createElementNS(svgNS, 'stop');
            stopTop.setAttribute('offset', '0%');
            stopTop.setAttribute('stop-color', '#60a5fa');
            stopTop.setAttribute('stop-opacity', '0.18');
            const stopBot = document.createElementNS(svgNS, 'stop');
            stopBot.setAttribute('offset', '100%');
            stopBot.setAttribute('stop-color', '#60a5fa');
            stopBot.setAttribute('stop-opacity', '0');
            grad.append(stopTop, stopBot);
            defs.appendChild(grad);

            const areaPath = document.createElementNS(svgNS, 'path');
            areaPath.setAttribute('class', 'wc-spline-area');
            if (maxPts.length >= 2) {
                const first = maxPts[0];
                const last = maxPts[maxPts.length - 1];
                areaPath.setAttribute('d', `${maxSplineD} L ${last.x.toFixed(2)} ${graphH} L ${first.x.toFixed(2)} ${graphH} Z`);
            }

            const minPath = document.createElementNS(svgNS, 'path');
            minPath.setAttribute('class', 'wc-spline-min');
            minPath.setAttribute('d', buildSmoothSplinePath(minPts));
            minPath.setAttribute('vector-effect', 'non-scaling-stroke');

            const maxPath = document.createElementNS(svgNS, 'path');
            maxPath.setAttribute('class', 'wc-spline-max');
            maxPath.setAttribute('d', maxSplineD);
            maxPath.setAttribute('vector-effect', 'non-scaling-stroke');

            svg.append(defs, areaPath, minPath, maxPath);

            const cols = days.map((item, idx) => {
                const col = document.createElement('div');
                const isToday = idx === 0;
                const isWeekend = item.isWeekend !== undefined
                    ? Boolean(item.isWeekend)
                    : (item.day === 'Sat' || item.day === 'Sun');
                col.className = 'wc-day-col'
                    + (isToday ? ' wc-day-col--today' : '')
                    + (idx % 2 === 1 ? ' wc-day-col--alt' : '')
                    + (isWeekend ? ' wc-day-col--weekend' : '');
                col.title = `${item.weekday || item.day} (${item.date || ''}): ${item.desc || ''}, ${item.minTemp} / ${item.maxTemp}`;

                const head = document.createElement('div');
                head.className = 'wc-day-head';

                const dayName = document.createElement('span');
                dayName.className = 'wc-day-name';
                dayName.textContent = item.weekday || (isToday ? 'Today' : (item.day || ''));

                const subDate = document.createElement('span');
                subDate.className = 'wc-day-subdate';
                subDate.textContent = formatColumnSubdate(item, idx, days[idx - 1]);

                const iconSpan = document.createElement('span');
                iconSpan.className = 'wc-day-icon';
                renderWeatherSvg(iconSpan, item.iconKey, item.icon, item.desc);

                head.append(dayName, subDate, iconSpan);

                const maxEl = document.createElement('span');
                maxEl.className = 'wc-day-max';
                maxEl.textContent = formatDegreeShort(item.maxVal, item.maxTemp);

                const graphSlot = document.createElement('div');
                graphSlot.className = 'wc-day-graph-slot';

                const maxYPct = (maxPts[idx].y / graphH) * 100;
                const minYPct = (minPts[idx].y / graphH) * 100;

                const minDot = document.createElement('span');
                minDot.className = 'wc-graph-dot wc-graph-dot--min';
                minDot.style.top = `${minYPct.toFixed(2)}%`;
                graphSlot.appendChild(minDot);

                if (isToday) {
                    const dayPill = document.createElement('span');
                    dayPill.className = 'wc-graph-day-pill';
                    dayPill.textContent = 'Day';
                    dayPill.style.top = `${maxYPct.toFixed(2)}%`;
                    graphSlot.appendChild(dayPill);
                } else {
                    const maxDot = document.createElement('span');
                    maxDot.className = 'wc-graph-dot wc-graph-dot--max';
                    maxDot.style.top = `${maxYPct.toFixed(2)}%`;
                    graphSlot.appendChild(maxDot);
                }

                const minEl = document.createElement('span');
                minEl.className = 'wc-day-min';
                minEl.textContent = formatDegreeShort(item.minVal, item.minTemp);

                col.append(head, maxEl, graphSlot, minEl);
                return col;
            });

            chartWrap.append(...cols, svg);
            dailyListEl.replaceChildren(chartWrap);
            dailyListEl.scrollLeft = 0;
        }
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
const DETAILED_CACHE_KEY = 'nova_detailed_weather_cache_v7';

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
    const dailyListEl = document.getElementById('wc-daily-list');

    if (domWeather) {
        domWeather.addEventListener('click', (e) => {
            e.preventDefault();
            toggleWeatherCard();
        });
    }

    const bindHorizontalWheel = (el) => {
        if (!el) return;
        el.addEventListener('wheel', (e) => {
            if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                el.scrollLeft += e.deltaY;
            }
        }, { passive: false });
    };
    bindHorizontalWheel(hourlyListEl);
    bindHorizontalWheel(dailyListEl);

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
            emit('weather:setProvider', { provider: nextProvider, skipFetch: true });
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

let weatherUpdateSeq = 0;

export async function updateWeather(force = false) {
    const mySeq = ++weatherUpdateSeq;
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
        if (mySeq !== weatherUpdateSeq) return;

        const displayCity = weatherData.city || initialCity || "Local";
        const serviceUrl = getForecastUrl(weatherData.provider || provider, displayCity, weatherData.lat, weatherData.lon);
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
        if (mySeq !== weatherUpdateSeq) return;
        if (!localStorage.getItem('nova_weather_cache')) {
            domWeatherDesc.textContent = "Weather offline";
            renderWeatherSvg(domWeatherIcon, 'offline', '❌', '');
            domWeather.classList.remove('hidden');
        }
    }
}
