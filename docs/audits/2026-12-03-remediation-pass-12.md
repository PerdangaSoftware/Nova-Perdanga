# Remediation Pass 12 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### Миграции/кэши (P1, инкремент)
- `nova_active_wh_meta` теперь пишется с `v: 1` во всех write-путях (`background.js`, `drawer-wallhaven.js`, `drawer-card.js`).
- `migrateLocalCaches()` в `js/modules/migrations.js` мигрирует legacy `nova_active_wh_meta` до `{ ...parsed, v: 1 }`.
- `tests/migrations.test.mjs` обновлён для покрытия `nova_active_wh_meta`.

## Проверки

- `node scripts/check-js-syntax.mjs` — 32 ok, 0 failed
- `node scripts/check-innerhtml.mjs` — 53 occurrence(s), 0 failure(s)
- `node scripts/check-empty-catches.mjs` — 15 occurrence(s), 0 failure(s)
- `node scripts/check-manifest.mjs` — ok
- `node scripts/check-no-debug.mjs` — 0 occurrence(s), 0 failure(s)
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
