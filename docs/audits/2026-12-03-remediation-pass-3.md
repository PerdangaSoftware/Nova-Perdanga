# Remediation Pass 3 — Nova-Perdanga

- **Дата:** 2026-12-03
- **База:** `docs/audits/2026-12-03-critical-audit.md`

## Выполнено в этом проходе

### A11y (P2, инкремент)
- `js/modules/hotkeys.js`: shortcuts modal получил `aria-hidden` sync, focus restore, document-level focus trap, guard при открытом native `shortcut-dialog`.
- `index.html`: `#shortcuts-modal` получил начальный `aria-hidden="true"`.
- `js/modules/shortcuts.js`: `shortcut-dialog` сохраняет opener и восстанавливает фокус на `close`.

### Надёжность/кэш (P1, инкремент)
- `js/modules/wallhaven.js`, `js/modules/drawer-wallhaven.js`: `nova_wh_colors` переведён на versioned формат `{ v: 1, entries }` с поддержкой legacy object при чтении.

## Проверки

- `node scripts/check-js-syntax.mjs` — 29 ok, 0 failed
- `node scripts/check-innerhtml.mjs` — 53 occurrence(s), 0 failure(s)
- `node --test tests/*.test.mjs` — 15 pass, 0 fail

## Осталось (не закрыто)

### P1
- Дедупликация `startup.js` / `hydrate.js` / runtime (крупный архитектурный рефактор, высокий риск регрессий).
- Единое версионирование/миграции для всех оставшихся `nova_*` cache/localStorage ключей.
- Разбиение крупных модулей: `background.js`, `settings.js`, `drawer*.js`.
- Единая стратегия обработки ошибок/пользовательских статусов.

### P2
- lint/format/checkJs quality gate.
- Smoke/e2e тесты поведения расширения (Playwright/web-ext).
- Полная a11y: audit всех overlay/keyboard flow, aria-live для динамических статусов, screen reader pass.
- Оптимизация тяжёлых assets в git (`assets/screenshots/*`) без поломки README.
- Финальная ревизия permissions/CSP/privacy wording (CSP менять осторожно из-за inline-style/runtime паттернов).
