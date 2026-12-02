# Remediation Pass 13 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### P2 groundwork
- Добавлен scaffold для e2e smoke-тестов: `tests/e2e/README.md` (Playwright/web-ext, не подключено в CI).
- `index.html`: `#i_weather_city` получил `autocomplete="off" spellcheck="false"`.

## Проверки

- `node scripts/check-js-syntax.mjs` — 32 ok, 0 failed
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
