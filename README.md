# arztools-patcher

Веб-инструмент для патчинга LuaJIT-скрипта arztools (Arizona RP, Rodina RP, Arizona Mobile) прямо в браузере.

## Возможности

- Авто-обновление: `version.json` для Arizona PC, Rodina RP и Arizona Mobile, дата обновления и список изменений.
- Оффлайн-статус из `offline.json` (GitHub raw; зеркало sourcecraft используется как резерв).
- Декомпиляция LuaJIT-байткода через `luajit-decompiler` (WASM).
- Патчи для Arizona PC, Rodina RP и Arizona Mobile: Offline Mode, Admin Redirector, Update Redirect, Debug mode, Developer mode.
- Авто-скачивание пропатченного файла по ссылке `?download=arizonaPc|rodinaPc|arizonaMobile` (используется патчем Update Redirect).
- Для Arizona Mobile скачивается `.lua`: `luajit-wasm` собирает FR2=0, а arm64 MonetLoader ждёт FR2=1, поэтому `.luac` для Mobile отключён.
- Если выбранный патч не применился, сайт не компилирует и не скачивает результат.
- Компиляция обратно в LuaJIT-байткод через `luajit-wasm`.
- Редактор исходника на CodeMirror 6 с подсветкой Lua и виртуализацией строк.
- Автоматическая светлая/тёмная тема по `prefers-color-scheme`.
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
