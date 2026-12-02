# Remediation Pass 1 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`
- **Статус:** частичное устранение P0/P1, проект не полностью закрыт по аудиту

## Выполнено

### P0 — безопасность/данные
- Добавлен `js/modules/sanitize.js`:
  - `sanitizeSettings()` (whitelist, типы, диапазоны, enum, defaults)
  - `sanitizeHttpUrl()` / `sanitizeShortcutUrl()` (`http/https` only)
  - `sanitizeHexColor()` / `sanitizeWallhavenColor()`
  - `sanitizeDataImageUrl()` (только растровые data-image, лимит размера)
- Импорт ZIP/JSON в `js/modules/gallery.js` валидирует структуру, санитизирует settings/gallery/timer objects, проверяет URL/data-image/base64 перед записью.
- `js/modules/storage.js`, `js/modules/state.js`: настройки санитизируются при load/get/set/init и при чтении snapshot/cache.
- `js/modules/weather.js`: hourly/daily прогноз рендерится через DOM + `textContent` (убран рискованный `innerHTML` с внешними данными).
- `js/modules/settings.js`: badge цвета Wallhaven рендерится безопасно через DOM.
- `js/modules/shortcuts.js`, `js/hydrate.js`: href шорткатов нормализуется/проверяется.
- `js/modules/weather.js`, `js/modules/clock.js`, `js/hydrate.js`: `serviceUrl` применяется только для `http/https`.
- `js/startup.js`, `js/modules/background.js`: ужесточена установка background URL/CSS (экранирование, безопасные схемы).

### P1 — надёжность/процесс (частично)
- `js/modules/migrations.js`: выделены чистые миграции `migrateSettings()` и `migrateSnapshot()`, добавлены версии схем.
- `js/modules/storage.js` использует миграции при init; snapshot пишет `snapshotVersion`.
- `js/modules/clock.js`: интервал часов 1000ms по умолчанию, 250ms при включённых секундах.
- Добавлен `scripts/check-js-syntax.mjs`.
- Добавлен CI `.github/workflows/ci.yml` (syntax check + node tests).
- Добавлены тесты `tests/sanitize.test.mjs`, `tests/migrations.test.mjs`.
- `manifest.json`: убран неиспользуемый `host_permissions` `https://www.google.com/*`.
- `README.md`: privacy-секция приведена к фактическому поведению.

## Проверки

- `node --test tests/*.test.mjs` — 11 pass, 0 fail
- `node scripts/check-js-syntax.mjs` — 26 ok, 0 failed

## Остаточные риски / не закрыто

### P0 остаток
- Финальный checklist по оставшимся `innerHTML` с markup: большинство статические SVG/шаблоны или экранированные значения (search bang HUD использует `escapeHtml`), но нужен формальный policy-pass и по возможности замена на безопасные DOM-шаблоны там, где это оправдано.
- Глубокая валидация `timerSettings/timerState` при импорте минимальная (проверка object shape, без полной схемы).

### P1
- Дублирование `startup.js` / `hydrate.js` / runtime-рендера остаётся (риск рассинхрона).
- Миграции покрывают settings/snapshot; остальные `nova_*` cache ключи не версионированы единообразно.
- Крупные модули (`background.js`, `settings.js`, `drawer*.js`, `utils.js`) не разбиты.
- Обработка ошибок местами всё ещё тихая (`catch {}`), пользовательские статусы непоследовательны.

### P2
- Нет полноценного lint/format/checkJs/CI quality gate.
- Нет smoke-тестов поведения расширения (Playwright/web-ext).
- A11y не доведена: focus trap, возврат фокуса, `aria-expanded/controls`, keyboard audit.
- Тяжёлые screenshots в git, нет asset policy.
- Нужна финальная ревизия permissions/CSP/privacy wording.

## Рекомендованный следующий шаг

1. Формальный innerHTML policy-pass + точечные замены рискованных шаблонов.
2. Smoke-тесты на import/export, shortcuts, weather render, settings persistence.
3. Инкрементальная декомпозиция `startup/hydrate/runtime` без изменения поведения.