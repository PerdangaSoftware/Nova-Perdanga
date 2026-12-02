# Remediation Pass 6 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### Security hardening (P2)
- `manifest.json`: добавлен явный `content_security_policy.extension_pages = "script-src 'self'; object-src 'none'; base-uri 'self';"`. Изменение консервативное (нет inline scripts/object/embed), но требует browser smoke-test.

### A11y (P2, инкремент)
- `index.html`: `#v_wallhaven_preview_count_badge` и `#v_wallhaven_preview_count` получили `aria-live="polite" aria-atomic="true"`.

## Проверки

- `node scripts/check-js-syntax.mjs` — 30 ok, 0 failed
- `node scripts/check-innerhtml.mjs` — 53 occurrence(s), 0 failure(s)
- `node scripts/check-empty-catches.mjs` — 15 occurrence(s), 0 failure(s)
- `node --test tests/*.test.mjs` — 15 pass, 0 fail

## Осталось

### P1
- Дедупликация `startup.js` / `hydrate.js` / runtime (крупный рефактор + browser smoke-test).
- Единое версионирование/миграции для всех оставшихся `nova_*` cache/localStorage ключей.
- Разбиение крупных модулей: `background.js`, `settings.js`, `drawer*.js`.
- Единая стратегия обработки ошибок/пользовательских статусов.

### P2
- lint/format/checkJs quality gate (частично покрыто custom checks).
- Smoke/e2e тесты поведения расширения (Playwright/web-ext).
- Полная a11y: aria-live для динамических статусов, полный keyboard/screen reader pass.
- Оптимизация тяжёлых `assets/screenshots/*` без поломки README.
- Финальная ревизия permissions/CSP/privacy wording (CSP добавлен, нужна проверка в браузере).
