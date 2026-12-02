# innerHTML Policy Pass — Nova-Perdanga

- **Дата:** 2026-12-03
- **Цель:** формальный проход по оставшимся `innerHTML` после P0 remediation
- **Метод:** `grep` по `innerHTML/insertAdjacentHTML/outerHTML` + ручная проверка контекста

## Результат

Опасные инъекции недоверенных данных, найденные в исходном аудите, устранены:
- `js/modules/weather.js` — hourly/daily рендерится через DOM + `textContent`.
- `js/modules/settings.js` — цветовой badge Wallhaven рендерится через DOM.
- `js/modules/gallery.js`, `js/modules/wallhaven.js` — текстовые статусы переведены на `textContent` (где не нужен HTML).
- Shortcut URL и service URL валидируются перед использованием в `href`.

## Классификация оставшихся `innerHTML`

### Статические/доверенные шаблоны (допустимо, низкий риск)
- `js/timer.js` — статические SVG/шаблон виджета и кнопок.
- `js/modules/shortcuts.js` — статические preset SVG, кнопки add/edit/delete.
- `js/modules/drawer-card.js` — статические SVG/статусы кнопки сохранения.
- `js/modules/drawer-wallhaven.js`, `js/modules/drawer.js`, `js/modules/drawer-local.js` — статические empty/loading/error состояния.
- `js/hydrate.js` — статические preset SVG и кнопка add shortcut.

### Восстановление исходной разметки (умеренный риск, контролируемо)
- `js/modules/drawer-card.js`, `js/modules/gallery.js`, `js/modules/wallhaven.js` — `innerHTML = orig/origText/origHtml`.
- Риск: если в кнопку попадёт небезопасная разметка, она будет восстановлена. Сейчас источник — собственный DOM элемента.
- Рекомендация: хранить/восстанавливать через сохранённые DOM-узлы или отдельный render-state.

### Динамический HTML с экранированием (умеренный риск, требует дисциплины)
- `js/modules/search.js` — bang HUD/suggestions используют `innerHTML`, но пользовательские/динамические текстовые поля проходят `escapeHtml()`.
- `bang.icon` берётся из локального константного объекта `BANGS` (доверенный статический SVG).
- Рекомендация: в будущем мигрировать на DOM API builder для полного исключения HTML-шаблонизации.

## Вывод

Формальный pass выполнен: **активных подтверждённых XSS-векторов через `innerHTML` с недоверенными данными не найдено**. Остаточный риск — архитектурный (использование `innerHTML` как паттерна). Для P1 желательно ввести правило: `innerHTML` только для статических trusted templates; динамика — через DOM + `textContent`/санитизацию.