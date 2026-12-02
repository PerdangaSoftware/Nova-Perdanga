# Remediation Pass 7 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### Миграции/кэши (P1, инкремент)
- `js/modules/migrations.js`: добавлен `migrateLocalCaches(ls)` для версионирования legacy localStorage кэшей (`nova_palette_cache`, `nova_wh_colors`, `nova_wh_tags_cache`, `nova_weather_cache`) с idempotent-поведением.
- `js/modules/storage.js`: `initSettings()` вызывает `migrateLocalCaches()` на старте.
- `js/modules/drawer-wallhaven.js`: `nova_wh_tags_cache` чтение/запись переведены на `{ v: 1, entries }` с legacy fallback.
- `tests/migrations.test.mjs`: добавлен тест для `migrateLocalCaches()` (16 тестов всего).

## Проверки

- `node scripts/check-js-syntax.mjs` — 30 ok, 0 failed
- `node scripts/check-innerhtml.mjs` — 53 occurrence(s), 0 failure(s)
- `node scripts/check-empty-catches.mjs` — 15 occurrence(s), 0 failure(s)
- `node --test tests/*.test.mjs` — 16 pass, 0 fail

## Осталось

### P1
- Дедупликация `startup.js` / `hydrate.js` / runtime (крупный рефактор + browser smoke-test).
- Единое версионирование/миграции для всех оставшихся `nova_*` ключей (частично покрыто).
- Разбиение крупных модулей: `background.js`, `settings.js`, `drawer*.js`.
- Единая стратегия обработки ошибок/пользовательских статусов.

### P2
- lint/format/checkJs quality gate (частично custom checks).
- Smoke/e2e тесты поведения расширения (Playwright/web-ext).
- Полная a11y: aria-live для динамических статусов, полный keyboard/screen reader pass.
- Оптимизация тяжёлых `assets/screenshots/*` без поломки README.
- Финальная ревизия permissions/CSP/privacy (CSP добавлен, нужен browser smoke-test).
