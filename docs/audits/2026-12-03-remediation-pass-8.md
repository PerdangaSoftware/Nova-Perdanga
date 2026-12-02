# Remediation Pass 8 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### Качество/CI (P2, инкремент)
- Добавлен `scripts/check-manifest.mjs` (валидность JSON, обязательные поля, MV3).
- Подключён в `package.json`, CI и `check-js-syntax` extra files.

### A11y (P2, инкремент)
- `index.html`: `#weather` получил `aria-live="polite" aria-atomic="true"` для редких обновлений.

## Проверки

- `node scripts/check-js-syntax.mjs` — 31 ok, 0 failed
- `node scripts/check-innerhtml.mjs` — 53 occurrence(s), 0 failure(s)
- `node scripts/check-empty-catches.mjs` — 15 occurrence(s), 0 failure(s)
- `node scripts/check-manifest.mjs` — ok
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
