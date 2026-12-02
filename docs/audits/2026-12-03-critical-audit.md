# Критический аудит Nova-Perdanga

- **Дата:** 2026-12-03
- **Область:** текущий клон репозитория `PerdangaSoftware/Nova-Perdanga` в `E:\Documents\projects\Roman\Nova`
- **Ветка/состояние:** `main`, соответствует `origin/main`
- **Метод:** ручной разбор структуры, `manifest.json`, HTML/CSS/JS, потоков данных, импорта/экспорта, сетевых запросов и UI-рендеринга

## Краткий вердикт

Проект выглядит как feature-rich pet project, выросший быстрее инженерной базы. Идея сильная, но фундамент хрупкий: есть реальные риски XSS/импорта недоверенных данных, приватность описана неточно, логика дублируется между startup/hydrate/runtime, тестов и проверок качества нет.

## 1. Безопасность

### 1.1 XSS/инъекции через `innerHTML`
В проекте много прямых `innerHTML`-вставок. Часть безопасна (статические шаблоны/SVG), но есть опасные места:

- `js/modules/weather.js:942,959` — почасовой/дневной прогноз рендерится через `innerHTML` с интерполяцией `item.time`, `item.icon`, `item.temp`, `item.desc`, `item.day`, `item.minTemp`, `item.maxTemp`. Данные приходят из внешних API/маппинга. При неожиданном содержимом это DOM-инъекция в контексте расширения.
- `js/modules/settings.js:65` — `badge.innerHTML` вставляет `state.settings.wallhavenColor` прямо в HTML. Цвет не валидируется как hex. Через импорт конфига можно внедрить вредоносную строку.
- `js/modules/search.js:133,310` — есть `escapeHtml()`, но сам паттерн хрупкий: одно неэкранированное поле приводит к XSS.
- `js/hydrate.js`, `js/modules/shortcuts.js`, `js/modules/drawer-*.js`, `js/modules/gallery.js` — большая поверхность `innerHTML`.

**Риск:** для MV3-страницы расширения XSS даёт доступ к `chrome.storage`, локальной галерее, настройкам и поведению new tab.

### 1.2 Импорт конфига без валидации
`js/modules/gallery.js` импортирует `importedData.settings`, `timerSettings`, `timerState`, `gallery` и пишет их в storage почти без схемной валидации.

**Последствия:**
- можно импортировать битый/вредоносный конфиг;
- можно протащить опасные строки в поля, которые потом попадают в DOM/атрибуты;
- нет whitelist полей, type/range/enum валидации, лимитов размера и нормализации URL.

### 1.3 URL/навигация
`js/modules/shortcuts.js` добавляет `https://`, если схема отсутствует, что частично защищает UI-ввод. Но импорт настроек обходит UI-валидацию. Любой URL из storage перед использованием в `href` должен проходить строгую проверку `http:`/`https:`.

### 1.4 Manifest/permissions
`manifest.json` запрашивает:
- `storage`, `unlimitedStorage` — оправдано для галереи;
- широкие `host_permissions`: Wallhaven, weather API, Nominatim, IP-geolocation, Google Suggest, DuckDuckGo, Qwant.

CSP явно не задан. MV3 даёт дефолт, но стиль рендеринга сам создаёт XSS-поверхность.

## 2. Приватность и README

README утверждает: “No tracking: All data, settings, and images stay strictly inside your browser”. Это не соответствует реальности.

Фактические внешние запросы:
- поисковые подсказки: Google Suggest / DuckDuckGo / Qwant (`js/modules/search.js`);
- иконки шорткатов: `https://icons.duckduckgo.com/ip3/...` (`js/modules/shortcuts.js`, `js/hydrate.js`);
- погода/геолокация: Open-Meteo, MET Norway, 7Timer, wttr.in, Nominatim, freeipapi, geojs (`manifest.json`, `js/modules/weather.js`);
- обои: Wallhaven API/изображения.

Даже без собственной аналитики это передача метаданных третьим сторонам (IP, запросы, локация/город, домены шорткатов). Формулировка README должна быть честной.

## 3. Архитектура и поддерживаемость

### 3.1 Дублирование логики
Одна и та же логика размазана по слоям:
- `js/startup.js` — ранняя инициализация темы/фона/настроек;
- `js/hydrate.js` — ручная гидрация DOM, дублирует рендер шорткатов, погоды, drawer, слайдеров;
- `js/modules/settings.js`, `clock.js`, `shortcuts.js` — повторно применяют состояние.

`hydrate.js` (471 строка) фактически стал вторым рендерером. Это источник рассинхрона.

### 3.2 Глобальное mutable-состояние
`js/modules/state.js` экспортирует общий `state` + `defaultSettings`. Модули мутируют состояние напрямую. Есть `EventTarget` bus, но он используется точечно. Побочные эффекты неконтролируемы.

### 3.3 Смешение слоёв
Модули одновременно работают с DOM, сетью, `localStorage/chrome.storage/indexedDB`, бизнес-правилами и UI-уведомлениями. Пример: `js/modules/background.js` (620 строк) совмещает переключение, preload, frequency, Wallhaven/local, кэш и DOM.

### 3.4 Нет границ данных
`localStorage` используется как кеш, snapshot, runtime-state и транспорт между startup/hydrate/runtime. Ключей `nova_*` много, форматы не версионированы нормально, миграции ad-hoc.

## 4. Надёжность и баги/риски

- **Нет схемы/миграций настроек.** В `storage.js/state.js` есть точечные `undefined`-проверки, но это не миграционная система.
- **Слабая обработка ошибок.** Много `catch {}` / `return []`; ошибки глушатся, UX деградирует молча.
- **Тяжёлый startup.** `startup.js` делает синхронный разбор snapshot/cache, генерирует CSS, трогает fonts, открывает IndexedDB.
- **Избыточный clock interval.** `clock.js:145` обновляет часы каждые 200ms даже когда секунды выключены.
- **Дрейф кода.** `hydrate.js` содержит селекторы/ветки, которых нет в текущем `index.html` (`#wallhaven-options`, `#i_weather_service` и др.) — признак рассинхрона.
- **Вес репозитория.** Скриншоты в `assets/screenshots/` занимают мегабайты; для исходников расширения это лишний груз.

## 5. Качество кода

- **Нет тестов.** Нет покрытия для storage, import/export, preloading, weather providers, search bangs, hotkeys.
- **Нет линтера/форматтера/typecheck.** Регрессии ловятся только вручную.
- **Нет CI.** Нечего автоматически проверять при изменениях.
- **Смешанный стиль и legacy.** Старые ключи (`nova_time_enabled` и др.) сосуществуют со snapshot/cache/settings.
- **`utils.js` — свалка.** Toast, palette extraction, CRC32, ZIP, thumbnail, base64 в одном файле; самописный ZIP без тестов — риск.
- **Границы модулей неочевидны.** `drawer*`, `background`, `settings` перегружены ответственностью.

## 6. UX/A11y

- **A11y неполная.** Есть базовые `aria-*`, но системно не проверены focus trap, возврат фокуса, `aria-expanded`, клавиатурный обход модалок/дроверов.
- **Глобальные хоткеи агрессивные.** Много глобальных клавиш; защита от input есть, но сценарии сложные.
- **Статусы непоследовательны.** Toast, текст кнопок, silent catch — разные паттерны.
- **Тяжёлый визуал.** Blur/transition/overlay могут давать вязкость на слабых устройствах.

## 7. Положительные стороны

- Понятная идея: new tab + Wallhaven + локальная галерея.
- Используется IndexedDB для локальных обоев.
- Есть preloading и кэширование.
- Базовая модульность лучше, чем один монолит.

## 8. Приоритеты исправления

### P0 — безопасность/данные
1. Убрать небезопасный `innerHTML` для недоверенных данных (weather, tags, settings/import).
2. Добавить строгую валидацию импортируемого конфига: whitelist ключей, типы, диапазоны, enum, нормализация URL/hex.
3. Валидировать все URL перед `href/src/fetch` (`http/https` only где применимо).
4. Проверить и сузить `host_permissions` по реальной необходимости.

### P1 — архитектура/надёжность
1. Устранить дублирование startup/hydrate/runtime.
2. Ввести единый слой состояния/миграций `nova_*` ключей.
3. Разбить крупные модули (`background`, `settings`, `drawer`, `utils`).
4. Нормализовать обработку ошибок и пользовательские статусы.

### P2 — качество/процесс
1. Добавить lint/format/typecheck (JSDoc/TS check) и CI.
2. Добавить тесты для import/export, storage migrations, URL/color sanitization, weather rendering, hotkeys.
3. Оптимизировать assets в репозитории (скриншоты/вес).
4. Обновить README: честно описать внешние запросы и приватность.
