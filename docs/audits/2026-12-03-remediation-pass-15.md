# Remediation Pass 15 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### P1 (инкремент, рефакторинг)
- `js/modules/wallhaven.js`: добавлены `readWhColorMap()` / `writeWhColorMap()` для централизованного versioned доступа к `nova_wh_colors`.
- `js/modules/wallhaven.js`, `js/modules/drawer-wallhaven.js`: дублированная логика чтения/записи цветовой карты заменена на helper-ы.

## Проверки

- `node scripts/check-js-syntax.mjs` — 33 ok, 0 failed
- `node --test tests/*.test.mjs` — 16 pass, 0 fail

## Осталось

### P1
- Дедупликация `startup.js` / `hydrate.js` / runtime (крупный рефактор + browser smoke-test).
- Единое версионирование/миграции для всех оставшихся `nova_*` ключей (частично покрыто).
- Разбиение крупных модулей: `background.js`, `settings.js`, `drawer*.js`.
- Единая стратегия обработки ошибок/пользовательских статусов.

### P2
- lint/format/checkJs quality gate (частично custom checks).
- Smoke/e2e тесты поведения расширения (Playwright/web-ext) — scaffold есть, запуск не настроен.
- Полная a11y: aria-live для динамических статусов, полный keyboard/screen reader pass.
- Оптимизация тяжёлых `assets/screenshots/*` без поломки README.
- Финальная ревизия permissions/CSP/privacy (CSP добавлен, нужен browser smoke-test).
