# Remediation Pass 9 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### A11y (P2, инкремент)
- Декоративные SVG в `index.html` и JS шаблонах получили `aria-hidden="true" focusable="false"` (файлы: `index.html`, `js/hydrate.js`, `js/timer.js`, `js/modules/drawer-card.js`, `js/modules/drawer-wallhaven.js`, `js/modules/search.js`, `js/modules/shortcuts.js`).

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
