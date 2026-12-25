# arztools-patcher

Веб-инструмент для патчинга LuaJIT-скрипта arztools (Arizona RP, Rodina RP, Arizona Mobile) прямо в браузере.

## Возможности

- Авто-обновление: `version.json` для Arizona PC, Rodina RP и Arizona Mobile, дата обновления и список изменений.
- Оффлайн-статус из `offline.json` (GitHub raw; зеркало sourcecraft используется как резерв).
- Декомпиляция LuaJIT-байткода через `luajit-decompiler` (WASM) и поддержка обычных `.lua`-исходников (UTF-8 / CP1251).
- Патчи для Arizona PC, Rodina RP и Arizona Mobile (в порядке популярности):
  - **Основные:** Offline Mode, Update Redirect, Developer mode, Debug mode, Disable Update Check.
  - **Дополнительные:** Commands Before Auth, Ignore Server Offline, API Mirror (.tech/.ru), Ignore Disabled Commands (Arizona PC), Remove /ao Delay, Ignore Level Checks, Admin Redirector, Beta Channel.
- Дополнительные патчи по умолчанию выключены. Часть из них снимает только клиентские проверки: серверные ограничения остаются.
- `Ignore Disabled Commands` актуален только для Arizona PC: в Rodina RP и Arizona Mobile список `disabled_commands` клиентом не проверяется.
- `API Mirror` меняет `net.domain` и `net.ping`; обычная проверка обновлений `pc.az-ins.com` не затрагивается. На Arizona Mobile бета-канал обновлений всё равно использует `api.arztools.tech`.
- `Disable Update Check` отключает `update.check` и (на Arizona PC) ручной `arzt.reupdate`; пока он включён, `Update Redirect` не может открыть окно обновления.
- `Beta Channel` включает бета-режим и снимает локальную проверку бейджа beta/owner на Arizona PC и Rodina. Бета-сборка может отличаться по коду, поэтому якоря патчера могут не совпасть.
- Авто-скачивание пропатченного файла по ссылке `?download=arizonaPc|rodinaPc|arizonaMobile` (используется патчем Update Redirect).
- Для Arizona Mobile скачивается `.lua`: `luajit-wasm` собирает FR2=0, а arm64 MonetLoader ждёт FR2=1, поэтому `.luac` для Mobile отключён.
- Если выбранный патч не применился (якорь не найден) или пропатченный результат не компилируется через LuaJIT, сайт не применяет патчи, не компилирует и не скачивает результат.
- Компиляция обратно в LuaJIT-байткод через `luajit-wasm`.
- Редактор исходника на CodeMirror 6 с подсветкой Lua, автодополнением, структурой функций (`Ctrl+Shift+O`), русским интерфейсом поиска (`Ctrl+F` / `Ctrl+G`) и сохранением прокрутки при патчинге.
- Переключатель темы (`system` / `light` / `dark`) с сохранением выбора в `localStorage`.
- Всё выполняется локально в браузере, файлы никуда не отправляются.

## Разработка

```bash
npm install
npm run dev
npm run build
npm test
```

## Стек

Vite, React, TypeScript, CodeMirror 6, `luajit-wasm`, `luajit-decompiler` (WASM-сборка из C++ исходников, MIT), Inter и JetBrains Mono (OFL-1.1).

## Ссылки

- Репозиторий: https://github.com/AllahPower/arztools-patcher
- Сайт: https://allahpower.github.io/arztools-patcher/
