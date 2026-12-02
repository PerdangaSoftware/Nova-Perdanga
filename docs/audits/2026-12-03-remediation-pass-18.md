# Remediation Pass 18 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### P1 (инкремент, разбиение/тестируемость)
- `js/modules/wh-colors.js`: выделены pure/helper функции `readWhColorMap()` / `writeWhColorMap()` с опциональным `ls` для тестируемости.
- `js/modules/wallhaven.js`: реэкспортирует helpers из `wh-colors.js`, сохраняя существующий API.
- `tests/wh-colors.test.mjs`: добавлены unit-тесты для legacy/v1 форматов.

## Проверки

- `node scripts/check-js-syntax.mjs` — 38 ok, 0 failed
- `node --test tests/*.test.mjs` — 20 pass, 0 fail

## Осталось

### P1
- Дедупликация `startup.js` / `hydrate.js` / runtime (крупный рефактор + browser smoke-test).
- Единое версионирование/миграции для всех оставшихся `nova_*` ключей (частично покрыто).
- Разбиение крупных модулей: `background.js`, `settings.js`, `drawer*.js` (частично начато).
- Единая стратегия обработки ошибок/пользовательских статусов.

### P2
- lint/format/checkJs quality gate (частично custom checks).
- Smoke/e2e тесты поведения расширения (Playwright/web-ext) — scaffold есть, запуск не настроен.
- Полная a11y: aria-live для динамических статусов, полный keyboard/screen reader pass.
- Оптимизация тяжёлых `assets/screenshots/*` без поломки README.
- Финальная ревизия permissions/CSP/privacy (CSP добавлен, нужен browser smoke-test).
