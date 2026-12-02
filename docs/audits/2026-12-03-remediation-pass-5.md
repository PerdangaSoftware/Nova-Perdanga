# Remediation Pass 5 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### Качество/регрессии (P2, инкремент)
- Добавлен `scripts/check-empty-catches.mjs`; подключён в `package.json`, CI и `check-js-syntax` extra files.
- Пустые `catch {}` устранены в `js/startup.js` и `js/hydrate.js` (заменены на `console.warn`); allowlist для ожидаемых fallback-catch оставлен для `weather.js`, `clock.js`.

### Надёжность/кэш (P1, инкремент)
- `nova_local_slice_cache` и `nova_wh_slice_cache` пишутся с `v: 1` (`background.js`, `drawer-local.js`, `drawer-wallhaven.js`); чтение существующих данных остаётся совместимым.

## Проверки

- `node scripts/check-js-syntax.mjs` — 30 ok, 0 failed
- `node scripts/check-innerhtml.mjs` — 53 occurrence(s), 0 failure(s)
- `node scripts/check-empty-catches.mjs` — 15 occurrence(s), 0 failure(s)
- `node --test tests/*.test.mjs` — 15 pass, 0 fail

## Осталось (крупные задачи)

### P1
- Дедупликация `startup.js` / `hydrate.js` / runtime (архитектурный рефактор + browser smoke-test).
- Единое версионирование/миграции для всех оставшихся `nova_*` cache/localStorage ключей.
- Разбиение крупных модулей: `background.js`, `settings.js`, `drawer*.js`.
- Единая стратегия обработки ошибок/пользовательских статусов.

### P2
- lint/format/checkJs quality gate (частично закрыто custom checks).
- Smoke/e2e тесты поведения расширения (Playwright/web-ext).
- Полная a11y: aria-live для динамических статусов, полный keyboard/screen reader pass.
- Оптимизация тяжёлых `assets/screenshots/*` без поломки README.
- Финальная ревизия permissions/CSP/privacy wording.
