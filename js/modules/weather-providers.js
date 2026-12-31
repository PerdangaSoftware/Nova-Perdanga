import { resolveIconKey } from './weather-icons.js';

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
        provider: 'MET Norway',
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
        provider: 'wttr.in',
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
        provider: '7Timer!',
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
        provider: 'Open-Meteo',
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
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=10${tempUnit}${windUnit}`;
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

    for (let i = 0; i < Math.min(10, dailyTimes.length); i++) {
        const dDate = new Date(`${dailyTimes[i]}T12:00:00`);
        const dow = dDate.getDay();
        const dayLabel = i === 0 ? 'Today' : dayNames[dow];
        const dCond = parseWeatherCondition(dailyCodes[i], 'openmeteo', true);
        dailyList.push({
            day: dayLabel,
            weekday: dayNames[dow],
            dayNum: String(dDate.getDate()).padStart(2, '0'),
            monthNum: String(dDate.getMonth() + 1).padStart(2, '0'),
            isWeekend: dow === 0 || dow === 6,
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
        if (dayIndex >= 10) break;
        const dDate = new Date(`${dayKey}T12:00:00`);
        const dow = dDate.getDay();
        const dayLabel = dayIndex === 0 ? 'Today' : dayNames[dow];
        const dCond = parseMetNorwaySymbol(entry.sym);
        dailyList.push({
            day: dayLabel,
            weekday: dayNames[dow],
            dayNum: String(dDate.getDate()).padStart(2, '0'),
            monthNum: String(dDate.getMonth() + 1).padStart(2, '0'),
            isWeekend: dow === 0 || dow === 6,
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
