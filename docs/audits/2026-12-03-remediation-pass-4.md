# Remediation Pass 4 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### Надёжность/диагностика (P1, инкремент)
- Заменены silent `catch {}` на предупреждения с контекстом в кэш/storage-путях: `background.js`, `drawer-card.js`, `drawer-local.js`, `drawer-wallhaven.js`, `palette.js`, `shortcuts.js`, `storage.js`.
- `weather.js` / `clock.js` оставлены с ожидаемыми fallback-catch там, где шум предупреждений был бы некорректным.

### A11y (P2, инкремент)
- Подтверждено наличие `aria-live="polite"` на `#toast-container`; динамические toast-статусы объявляются.
- Shortcuts modal/dialog focus management усилен в pass 3.

## Проверки

- `node scripts/check-js-syntax.mjs` — 29 ok, 0 failed
- `node scripts/check-innerhtml.mjs` — 53 occurrence(s), 0 failure(s)
- `node --test tests/*.test.mjs` — 15 pass, 0 fail

## Осталось (крупные задачи)

### P1
- **Дедупликация `startup.js` / `hydrate.js` / runtime** — главный источник рассинхрона; требует аккуратного архитектурного рефактора и browser smoke-тестов.
- **Единые миграции/версионирование** для всех оставшихся `nova_*` cache/localStorage ключей.
- **Разбиение крупных модулей**: `background.js`, `settings.js`, `drawer*.js`.
- **Единая стратегия обработки ошибок/пользовательских статусов** во всех модулях.

### P2
- lint/format/checkJs quality gate.
- Smoke/e2e тесты поведения расширения (Playwright/web-ext).
- Полная a11y: aria-live для всех динамических статусов, полный keyboard/screen reader pass.
- Оптимизация тяжёлых `assets/screenshots/*` без поломки README.
- Финальная ревизия permissions/CSP/privacy wording.
