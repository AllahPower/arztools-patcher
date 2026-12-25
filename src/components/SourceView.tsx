import { useEffect, useRef, useState, type RefObject } from 'react';
import { basicSetup } from 'codemirror';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, placeholder } from '@codemirror/view';
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { lua } from '@codemirror/legacy-modes/mode/lua';
import { tags } from '@lezer/highlight';
import { plural } from '../core/format';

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
}

const editorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: 'var(--editor-bg)',
      color: 'var(--editor-fg)',
      fontSize: 'var(--editor-font-size)',
    },
    '.cm-scroller': {
      fontFamily: 'var(--mono)',
      lineHeight: '1.55',
    },
    '.cm-content': {
      caretColor: 'var(--editor-caret)',
      padding: '12px 0',
    },
    '.cm-gutters': {
      backgroundColor: 'var(--editor-gutter-bg)',
      color: 'var(--editor-gutter-fg)',
      border: 'none',
      borderRight: '1px solid var(--editor-border)',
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
    },
    '.cm-panels': {
      backgroundColor: 'var(--surface)',
      color: 'var(--ink)',
      borderColor: 'var(--line)',
    },
    '.cm-panels input, .cm-panels button': {
      fontFamily: 'var(--sans)',
    },
    '.cm-foldGutter .cm-gutterElement': {
      color: 'var(--editor-gutter-fg)',
    },
    '.cm-placeholder': {
      color: 'var(--editor-placeholder)',
    },
  },
  { dark: true },
);

const luaHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--syntax-keyword)', fontWeight: '700' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--syntax-string)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--syntax-number)' },
  { tag: tags.comment, color: 'var(--syntax-comment)', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--syntax-function)', fontWeight: '600' },
  { tag: [tags.definition(tags.variableName), tags.variableName], color: 'var(--syntax-variable)' },
  { tag: [tags.operator, tags.punctuation], color: 'var(--syntax-operator)' },
  { tag: tags.propertyName, color: 'var(--syntax-property)' },
  { tag: tags.typeName, color: 'var(--syntax-type)' },
  { tag: tags.standard(tags.variableName), color: 'var(--syntax-builtin)' },
  { tag: tags.invalid, color: 'var(--syntax-invalid)' },
]);

export function SourceView({ source, version, editorRef, onCopy, onEdit, disabled }: SourceViewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const applyingRef = useRef(false);
  const lastVersionRef = useRef(version);
  const onEditRef = useRef(onEdit);
  const [editableCompartment] = useState(() => new Compartment());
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
          editorTheme,
          EditorState.tabSize.of(2),
          placeholder('Здесь появится исходник'),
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
  }, [editableCompartment, editorRef]);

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
    <section className="panel source-panel">
      <div className="panel__head">
        <h2>ИСХОДНИК</h2>
        <span className="panel__hint">
          {stats.chars > 0
            ? `${stats.lines} ${plural(stats.lines, 'строка', 'строки', 'строк')} · ${stats.chars} ${plural(stats.chars, 'символ', 'символа', 'символов')}`
            : 'файл не загружен'}
        </span>
        <button
          type="button"
          className="btn btn--ghost btn--small source-copy"
          onClick={handleCopy}
          disabled={stats.chars === 0 || disabled}
          aria-live="polite"
        >
          {copyState === 'ok' ? 'Скопировано' : copyState === 'fail' ? 'Не удалось' : 'Копировать'}
        </button>
      </div>
      <div ref={hostRef} className="source-editor" aria-label="Декомпилированный исходник" />
    </section>
  );
}
