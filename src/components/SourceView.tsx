import { useEffect, useRef, useState, type RefObject } from 'react';
import { basicSetup } from 'codemirror';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, placeholder } from '@codemirror/view';
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { lua } from '@codemirror/legacy-modes/mode/lua';
import { tags } from '@lezer/highlight';
import { formatCount, plural } from '../core/format';
import type { ResolvedTheme } from '../hooks/useTheme';
import { IconCheck, IconCopy } from './Icons';

export interface SourceEditorHandle {
  getValue(): string;
  focus(): void;
}

interface SourceViewProps {
  source: string;
  version: number;
  editorRef: RefObject<SourceEditorHandle | null>;
  onCopy: () => Promise<boolean>;
  onEdit: () => void;
  disabled: boolean;
  theme: ResolvedTheme;
}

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
        borderRight: '1px solid var(--line)',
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
        border: '1px solid var(--line-strong)',
        borderRadius: '8px',
      },
      '.cm-panels': {
        backgroundColor: 'var(--surface)',
        color: 'var(--ink)',
        borderColor: 'var(--line)',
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

export function SourceView({ source, version, editorRef, onCopy, onEdit, disabled, theme }: SourceViewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const applyingRef = useRef(false);
  const lastVersionRef = useRef(version);
  const onEditRef = useRef(onEdit);
  const [editableCompartment] = useState(() => new Compartment());
  const [themeCompartment] = useState(() => new Compartment());
  const [stats, setStats] = useState({ lines: 0, chars: 0 });
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const timerRef = useRef<number | null>(null);

  onEditRef.current = onEdit;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const view = new EditorView({
      parent: host,
      state: EditorState.create({
        doc: source,
        extensions: [
          basicSetup,
          StreamLanguage.define(lua),
          syntaxHighlighting(luaHighlight),
          themeCompartment.of(buildEditorTheme(theme === 'dark')),
          EditorState.tabSize.of(2),
          placeholder('Вставьте Lua-код или загрузите файл'),
          editableCompartment.of([EditorView.editable.of(!disabled), EditorState.readOnly.of(disabled)]),
          EditorView.updateListener.of((update) => {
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
    if (view.state.doc.toString() === source) return;
    applyingRef.current = true;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: source } });
    applyingRef.current = false;
    setStats({ lines: view.state.doc.lines, chars: view.state.doc.length });
  }, [source, version]);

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

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const handleCopy = async () => {
    const ok = await onCopy();
    setCopyState(ok ? 'ok' : 'fail');
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopyState('idle'), 2000);
  };

  return (
    <section className="panel source-panel" aria-labelledby="panel-source-title">
      <div className="panel__head">
        <h2 id="panel-source-title">Исходник Lua</h2>
        <span className="panel__hint mono tabular">
          {stats.chars > 0
            ? `${formatCount(stats.lines)} ${plural(stats.lines, 'строка', 'строки', 'строк')} · ${formatCount(stats.chars)} ${plural(stats.chars, 'символ', 'символа', 'символов')}`
            : 'Ожидает файл'}
        </span>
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
      <div className="source-stage">
        <div ref={hostRef} className="source-editor" aria-label="Редактор исходного кода Lua" />
        {stats.chars === 0 && (
          <div className="source-empty" aria-hidden="true">
            <div className="source-empty__card">
              <div className="source-empty__title">Работает локально через WebAssembly</div>
              <p className="source-empty__desc">
                Скрипт декомпилируется, патчится и собирается прямо на вашем устройстве — ни один файл не отправляется на сервер.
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
