import { useRef, useState } from 'react';
import type { BytecodeHeader } from '../core/decompiler';
import { formatBytes } from '../core/format';

interface FileDropProps {
  fileName: string;
  fileSize: number;
  header: BytecodeHeader | null;
  onFile: (file: File) => void;
  disabled: boolean;
}

export function FileDrop({ fileName, fileSize, header, onFile, disabled }: FileDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <section className="panel">
      <div className="panel__head">
        <h2>ФАЙЛ</h2>
        <span className="panel__hint">.lua / .luac</span>
      </div>
      <div
        className={`dropzone ${dragging ? 'dropzone--active' : ''} ${disabled ? 'dropzone--disabled' : ''}`}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={fileName ? `Файл ${fileName}. Выбрать другой файл` : 'Выбрать файл .lua или .luac'}
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) pick(event.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".lua,.luac"
          hidden
          onChange={(event) => {
            pick(event.target.files);
            event.target.value = '';
          }}
        />
        {fileName ? (
          <div className="dropzone__file">
            <span className="dropzone__name">{fileName}</span>
            <span className="dropzone__meta">{formatBytes(fileSize)}</span>
            {header && (
              <span className="dropzone__meta">
                {header.valid
                  ? `LuaJIT v${header.version} · flags 0x${header.flags.toString(16).padStart(2, '0')} · ${header.stripped ? 'stripped' : 'debug'}`
                  : 'не LuaJIT-байткод'}
              </span>
            )}
          </div>
        ) : (
          <div className="dropzone__empty">
            <span className="dropzone__plus" aria-hidden="true">+</span>
            <span>Перетащите arztools.lua / arztools.luac или нажмите для выбора</span>
          </div>
        )}
      </div>
    </section>
  );
}
