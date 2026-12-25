import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { basicSetup } from 'codemirror';
import { autocompletion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { Compartment, EditorSelection, EditorState } from '@codemirror/state';
import { EditorView, placeholder } from '@codemirror/view';
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { lua } from '@codemirror/legacy-modes/mode/lua';
import { tags } from '@lezer/highlight';
import { formatCount, plural } from '../core/format';
import {
  collectLocalIdentifiers,
  computeMinimalChange,
  LUA_STATIC_COMPLETIONS,
  parseLuaOutline,
  type OutlineItem,
  type OutlineKind,
} from '../core/luaTools';
import type { ResolvedTheme } from '../hooks/useTheme';
import { IconCheck, IconCopy, IconList, IconX } from './Icons';

export interface SourceEditorHandle {
  getValue(): string;
  focus(): void;
}

interface SourceViewProps {
  source: string;
  version: number;
  loadId: number;
  editorRef: RefObject<SourceEditorHandle | null>;
  onCopy: () => Promise<boolean>;
  onEdit: () => void;
  disabled: boolean;
  theme: ResolvedTheme;
}

const OUTLINE_KIND_LABEL: Record<OutlineKind, string> = {
  function: 'f',
  local: 'l',
  method: 'm',
  marker: '#',
};

const OUTLINE_RENDER_LIMIT = 300;

const RU_PHRASES: Record<string, string> = {
  // @codemirror/search
  Find: 'Найти',
  Replace: 'Заменить',
  next: 'далее',
  previous: 'назад',
  all: 'все',
  'match case': 'регистр',
  regexp: 'рег. выр.',
  'by word': 'целое слово',
  replace: 'заменить',
  'replace all': 'заменить все',
  close: 'закрыть',
  'Go to line': 'Перейти к строке',
  go: 'перейти',
  'current match': 'текущее совпадение',
  'on line': 'на строке',
  'replaced match on line $': 'заменено совпадение на строке $',
  'replaced $ matches': 'заменено совпадений: $',
  // @codemirror/language
  'folded code': 'свёрнутый код',
  unfold: 'развернуть',
  to: 'до',
  // @codemirror/autocomplete
  Completions: 'Подсказки',
  // @codemirror/view
  'Control character': 'Управляющий символ',
};

function buildEditorTheme(isDark: boolean) {
  return EditorView.theme(
    {
      '&': {
        height: '100%',
        backgroundColor: 'var(--editor-bg)',
        color: 'var(--editor-fg)',
        fontSize: 'var(--editor-font-size)',
      },
      '.cm-scroller': {
        fontFamily: 'var(--mono)',
        lineHeight: '1.6',
      },
      '.cm-content': {
        caretColor: 'var(--editor-caret)',
        padding: '12px 0',
      },
      '.cm-gutters': {
        backgroundColor: 'var(--editor-gutter-bg)',
        color: 'var(--editor-gutter-fg)',
        border: 'none',
        borderRight: '1px solid var(--hairline)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'var(--editor-active-line)',
        color: 'var(--editor-fg)',
      },
      '.cm-activeLine': {
        backgroundColor: 'var(--editor-active-line)',
      },
      '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
        backgroundColor: 'var(--editor-selection)',
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: 'var(--editor-caret)',
      },
      '.cm-matchingBracket': {
        backgroundColor: 'var(--editor-match)',
        outline: '1px solid var(--editor-match-border)',
      },
      '.cm-searchMatch': {
        backgroundColor: 'var(--editor-search)',
        outline: '1px solid var(--editor-search-border)',
      },
      '.cm-tooltip': {
        backgroundColor: 'var(--surface)',
        color: 'var(--ink)',
        border: '1px solid var(--hairline-strong)',
        borderRadius: '8px',
        boxShadow: isDark ? '0 10px 24px rgba(0,0,0,0.35)' : '0 10px 24px rgba(0,0,0,0.1)',
      },
      '.cm-tooltip-autocomplete > ul': {
        fontFamily: 'var(--mono)',
        fontSize: '12px',
        maxHeight: '220px',
      },
      '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
        backgroundColor: 'var(--accent-soft)',
        color: 'var(--ink)',
      },
      '.cm-completionDetail': {
        color: 'var(--ink-muted)',
        fontStyle: 'normal',
        marginLeft: '10px',
      },
      '.cm-panels': {
        backgroundColor: 'var(--surface)',
        color: 'var(--ink)',
        borderColor: 'var(--hairline)',
      },
      '.cm-panel.cm-search, .cm-panel.cm-gotoLine': {
        padding: '8px 12px',
        fontFamily: 'var(--sans)',
        fontSize: '12px',
      },
      '.cm-panel.cm-search input[type=checkbox]': {
        accentColor: 'var(--accent)',
        marginRight: '4px',
        verticalAlign: 'middle',
      },
      '.cm-panel.cm-search label, .cm-panel.cm-gotoLine label': {
        fontSize: '12px',
        color: 'var(--ink-secondary)',
        marginRight: '8px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
      },
      '.cm-panel.cm-search .cm-textfield, .cm-panel.cm-gotoLine .cm-textfield': {
        backgroundColor: 'var(--surface-raised)',
        color: 'var(--ink)',
        border: '1px solid var(--hairline-strong)',
        borderRadius: '6px',
        padding: '4px 8px',
        fontSize: '12px',
      },
      '.cm-panel.cm-search .cm-textfield:focus, .cm-panel.cm-gotoLine .cm-textfield:focus': {
        outline: 'none',
        borderColor: 'var(--accent)',
      },
      '.cm-panel.cm-search .cm-button, .cm-panel.cm-gotoLine .cm-button': {
        backgroundImage: 'none',
        backgroundColor: 'var(--surface-raised)',
        color: 'var(--ink)',
        border: '1px solid var(--hairline-strong)',
        borderRadius: '6px',
        padding: '4px 8px',
        fontSize: '12px',
        cursor: 'pointer',
      },
      '.cm-panel.cm-search .cm-button:hover, .cm-panel.cm-gotoLine .cm-button:hover': {
        backgroundColor: 'var(--surface-hover)',
      },
      '.cm-panel.cm-search button[name=close]': {
        color: 'var(--ink-muted)',
        fontSize: '18px',
        lineHeight: '1',
      },
      '.cm-panel.cm-search button[name=close]:hover': {
        color: 'var(--ink)',
      },
      '.cm-panels input, .cm-panels button': {
        fontFamily: 'var(--sans)',
        borderRadius: '6px',
      },
      '.cm-foldGutter .cm-gutterElement': {
        color: 'var(--editor-gutter-fg)',
      },
      '.cm-placeholder': {
        color: 'var(--editor-placeholder)',
      },
    },
    { dark: isDark },
  );
}

const luaHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--syntax-keyword)', fontWeight: '500' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--syntax-string)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--syntax-number)' },
  { tag: tags.comment, color: 'var(--syntax-comment)' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--syntax-function)' },
  { tag: [tags.definition(tags.variableName), tags.variableName], color: 'var(--syntax-variable)' },
  { tag: [tags.operator, tags.punctuation], color: 'var(--syntax-operator)' },
  { tag: tags.propertyName, color: 'var(--syntax-property)' },
  { tag: tags.typeName, color: 'var(--syntax-type)' },
  { tag: tags.standard(tags.variableName), color: 'var(--syntax-builtin)' },
  { tag: tags.invalid, color: 'var(--syntax-invalid)' },
]);

export function SourceView({ source, version, loadId, editorRef, onCopy, onEdit, disabled, theme }: SourceViewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const applyingRef = useRef(false);
  const lastVersionRef = useRef(version);
  const lastLoadIdRef = useRef(loadId);
  const onEditRef = useRef(onEdit);
  const outlineRef = useRef<OutlineItem[]>([]);
  const filterInputRef = useRef<HTMLInputElement | null>(null);
  const [editableCompartment] = useState(() => new Compartment());
  const [themeCompartment] = useState(() => new Compartment());
  const [stats, setStats] = useState({ lines: 0, chars: 0 });
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [outlineQuery, setOutlineQuery] = useState('');
  const [outlineItems, setOutlineItems] = useState<OutlineItem[]>([]);
  const timerRef = useRef<number | null>(null);

  onEditRef.current = onEdit;
  outlineRef.current = outlineItems;

  const rebuildOutline = useCallback((text: string) => {
    setOutlineItems(parseLuaOutline(text));
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const luaCompletionSource = (context: CompletionContext): CompletionResult | null => {
      const word = context.matchBefore(/[A-Za-z_][A-Za-z0-9_.]*/);
      if (!word || (word.from === word.to && !context.explicit)) return null;

      const windowRadius = 24000;
      const sliceStart = Math.max(0, context.pos - windowRadius);
      const sliceEnd = Math.min(context.state.doc.length, context.pos + windowRadius);
      const nearbyText = context.state.doc.sliceString(sliceStart, sliceEnd);
      const options = [...LUA_STATIC_COMPLETIONS];
      const seen = new Set(options.map((item) => item.label));

      for (const item of outlineRef.current) {
        if (item.kind === 'marker' || seen.has(item.label)) continue;
        seen.add(item.label);
        options.push({
          label: item.label,
          type: 'function',
          detail: `L${item.line}`,
        });
        if (options.length >= 260) break;
      }

      if (options.length < 340) {
        const localIds = collectLocalIdentifiers(nearbyText, context.pos - sliceStart, 100);
        for (const id of localIds) {
          if (seen.has(id)) continue;
          seen.add(id);
          options.push({ label: id, type: 'variable' });
        }
      }

      return {
        from: word.from,
        options,
        validFor: /^[A-Za-z_][A-Za-z0-9_.]*$/,
      };
    };

    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: source,
        extensions: [
          basicSetup,
          EditorState.phrases.of(RU_PHRASES),
          StreamLanguage.define(lua),
          syntaxHighlighting(luaHighlight),
          autocompletion({ override: [luaCompletionSource], activateOnTyping: true, maxRenderedOptions: 14 }),
          themeCompartment.of(buildEditorTheme(theme === 'dark')),
          EditorState.tabSize.of(2),
          placeholder('Вставьте Lua-код или загрузите файл'),
          editableCompartment.of([EditorView.editable.of(!disabled), EditorState.readOnly.of(disabled)]),
          EditorView.updateListener.of((update) => {
            if (update.selectionSet || update.docChanged) {
              const head = update.state.selection.main.head;
              const line = update.state.doc.lineAt(head);
              setCursor({ line: line.number, col: head - line.from + 1 });
            }
            if (!update.docChanged) return;
            if (!applyingRef.current) onEditRef.current();
            setStats({ lines: update.state.doc.lines, chars: update.state.doc.length });
          }),
        ],
      }),
    });
    viewRef.current = view;
    editorRef.current = {
      getValue: () => view.state.doc.toString(),
      focus: () => view.focus(),
    };
    setStats({ lines: view.state.doc.lines, chars: view.state.doc.length });
    return () => {
      view.destroy();
      viewRef.current = null;
      editorRef.current = null;
    };
  }, [editableCompartment, editorRef, themeCompartment]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || lastVersionRef.current === version) return;
    lastVersionRef.current = version;

    const isNewFile = lastLoadIdRef.current !== loadId;
    lastLoadIdRef.current = loadId;

    const currentText = view.state.doc.toString();
    if (currentText === source) {
      if (isNewFile) rebuildOutline(source);
      return;
    }

    if (isNewFile) {
      applyingRef.current = true;
      view.dispatch({
        changes: { from: 0, to: currentText.length, insert: source },
        selection: EditorSelection.cursor(0),
      });
      applyingRef.current = false;
      view.scrollDOM.scrollTop = 0;
      view.scrollDOM.scrollLeft = 0;
      setStats({ lines: view.state.doc.lines, chars: view.state.doc.length });
      rebuildOutline(source);
      return;
    }

    // Preserve exact scroll position and mapped cursor when patching or resetting the same file
    const savedScrollTop = view.scrollDOM.scrollTop;
    const savedScrollLeft = view.scrollDOM.scrollLeft;
    const change = computeMinimalChange(currentText, source);
    if (!change) return;

    const sel = view.state.selection.main;
    const mapOffset = (pos: number) => {
      if (pos <= change.from) return pos;
      if (pos >= change.to) return pos + (change.insert.length - (change.to - change.from));
      return Math.min(change.from + change.insert.length, source.length);
    };

    applyingRef.current = true;
    view.dispatch({
      changes: change,
      selection: EditorSelection.range(mapOffset(sel.anchor), mapOffset(sel.head)),
      scrollIntoView: false,
    });
    applyingRef.current = false;

    view.scrollDOM.scrollTop = savedScrollTop;
    view.scrollDOM.scrollLeft = savedScrollLeft;
    window.requestAnimationFrame(() => {
      if (viewRef.current) {
        viewRef.current.scrollDOM.scrollTop = savedScrollTop;
        viewRef.current.scrollDOM.scrollLeft = savedScrollLeft;
      }
    });

    setStats({ lines: view.state.doc.lines, chars: view.state.doc.length });
    rebuildOutline(source);
  }, [loadId, rebuildOutline, source, version]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: editableCompartment.reconfigure([
        EditorView.editable.of(!disabled),
        EditorState.readOnly.of(disabled),
      ]),
    });
  }, [disabled, editableCompartment]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartment.reconfigure(buildEditorTheme(theme === 'dark')),
    });
  }, [theme, themeCompartment]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'o' && stats.chars > 0) {
        event.preventDefault();
        setOutlineOpen((prev) => {
          const next = !prev;
          if (next) {
            rebuildOutline(viewRef.current?.state.doc.toString() ?? source);
            window.requestAnimationFrame(() => filterInputRef.current?.focus());
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rebuildOutline, source, stats.chars]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const handleToggleOutline = () => {
    setOutlineOpen((prev) => {
      const next = !prev;
      if (next) {
        rebuildOutline(viewRef.current?.state.doc.toString() ?? source);
        window.requestAnimationFrame(() => filterInputRef.current?.focus());
      }
      return next;
    });
  };

  const handleJumpTo = (item: OutlineItem) => {
    const view = viewRef.current;
    if (!view) return;
    const clampedPos = Math.min(item.from, view.state.doc.length);
    view.dispatch({
      selection: EditorSelection.cursor(clampedPos),
      effects: EditorView.scrollIntoView(clampedPos, { y: 'center' }),
    });
    view.focus();
  };

  const handleCopy = async () => {
    const ok = await onCopy();
    setCopyState(ok ? 'ok' : 'fail');
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopyState('idle'), 2000);
  };

  const filteredOutline = useMemo(() => {
    const q = outlineQuery.trim().toLowerCase();
    if (!q) return outlineItems;
    return outlineItems.filter((item) => item.label.toLowerCase().includes(q) || String(item.line).includes(q));
  }, [outlineItems, outlineQuery]);

  const visibleOutline = filteredOutline.slice(0, OUTLINE_RENDER_LIMIT);

  return (
    <section className="panel source-panel" aria-labelledby="panel-source-title">
      <div className="panel__head source-panel__head">
        <h2 id="panel-source-title">Исходник Lua</h2>
        <span className="panel__hint mono tabular">
          {stats.chars > 0
            ? `${formatCount(stats.lines)} ${plural(stats.lines, 'строка', 'строки', 'строк')} · ${formatCount(stats.chars)} ${plural(stats.chars, 'символ', 'символа', 'символов')}`
            : 'Ожидает файл'}
        </span>
        <div className="source-actions">
          <button
            type="button"
            className={`btn btn--ghost btn--small${outlineOpen ? ' btn--toggled' : ''}`}
            onClick={handleToggleOutline}
            disabled={stats.chars === 0}
            aria-expanded={outlineOpen}
            title="Структура Lua (Ctrl+Shift+O)"
          >
            <IconList />
            <span>Структура</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--small source-copy"
            onClick={handleCopy}
            disabled={stats.chars === 0 || disabled}
            aria-live="polite"
          >
            {copyState === 'ok' ? <IconCheck /> : <IconCopy />}
            <span>{copyState === 'ok' ? 'Скопировано' : copyState === 'fail' ? 'Ошибка' : 'Копировать'}</span>
          </button>
        </div>
      </div>

      <div className={`source-stage${outlineOpen && stats.chars > 0 ? ' source-stage--with-outline' : ''}`}>
        {outlineOpen && stats.chars > 0 && (
          <aside className="outline" aria-label="Структура файла Lua">
            <div className="outline__head">
              <input
                ref={filterInputRef}
                type="search"
                className="outline__search"
                placeholder="Поиск функции или строки"
                value={outlineQuery}
                onChange={(event) => setOutlineQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    if (outlineQuery) setOutlineQuery('');
                    else setOutlineOpen(false);
                  }
                }}
              />
              <button
                type="button"
                className="info-popup__close"
                aria-label="Закрыть структуру"
                onClick={() => setOutlineOpen(false)}
              >
                <IconX />
              </button>
            </div>
            <div className="outline__list" role="list">
              {visibleOutline.length === 0 ? (
                <div className="outline__empty">Ничего не найдено</div>
              ) : (
                visibleOutline.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`outline__item outline__item--${item.kind}`}
                    onClick={() => handleJumpTo(item)}
                  >
                    <span className="outline__kind" aria-hidden="true">
                      {OUTLINE_KIND_LABEL[item.kind]}
                    </span>
                    <span className="outline__label">{item.label}</span>
                    <span className="outline__line tabular">{item.line}</span>
                  </button>
                ))
              )}
              {filteredOutline.length > OUTLINE_RENDER_LIMIT && (
                <div className="outline__more">
                  Показано {OUTLINE_RENDER_LIMIT} из {formatCount(filteredOutline.length)}
                </div>
              )}
            </div>
          </aside>
        )}

        <div className="source-editor-wrap">
          <div ref={hostRef} className="source-editor" aria-label="Редактор исходного кода Lua" />
          {stats.chars > 0 && (
            <div className="source-footer mono tabular">
              <span>
                Стр {formatCount(cursor.line)}, кол {cursor.col}
              </span>
              <span className="source-footer__hints">
                Ctrl+F поиск · Ctrl+G строка · Ctrl+Space подсказки · Ctrl+Shift+O структура
              </span>
            </div>
          )}
        </div>

        {stats.chars === 0 && (
          <div className="source-empty" aria-hidden="true">
            <div className="source-empty__card">
              <div className="source-empty__title">Работает локально через WebAssembly</div>
              <p className="source-empty__desc">
                Скрипт декомпилируется, патчится и собирается прямо на вашем устройстве. Ни один файл не отправляется на сервер.
              </p>
              <ol className="source-empty__steps">
                <li>
                  <span className="step-num">01</span>
                  <span>Выберите версию и нажмите «Скачать и пропатчить» или загрузите свой .lua / .luac</span>
                </li>
                <li>
                  <span className="step-num">02</span>
                  <span>При необходимости измените патчи и проверьте результат прямо в редакторе</span>
                </li>
                <li>
                  <span className="step-num">03</span>
                  <span>Скачайте готовый .luac для PC или .lua для Arizona Mobile</span>
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
