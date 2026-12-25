import { useId, useState } from 'react';
import type { BytecodeHeader } from '../core/decompiler';
import { formatBytes } from '../core/format';
import type { SourceRegion } from '../core/patcher';
import { IconFile, IconUpload } from './Icons';

const SOURCE_REGION_LABELS: Record<SourceRegion, string> = {
  arizonaPc: 'Arizona PC',
  rodinaPc: 'Rodina RP',
  arizonaMobile: 'Arizona Mobile',
  unknown: '',
};

interface FileDropProps {
  fileName: string;
  fileSize: number;
  header: BytecodeHeader | null;
  sourceEncoding: 'utf-8' | 'cp1251' | null;
  detectedRegion: SourceRegion;
  onFile: (file: File) => void;
  disabled: boolean;
}

export function FileDrop({
  fileName,
  fileSize,
  header,
  sourceEncoding,
  detectedRegion,
  onFile,
  disabled,
}: FileDropProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  const formatMeta = () => {
    if (header?.valid) {
      return `LuaJIT v${header.version} · 0x${header.flags.toString(16).padStart(2, '0')} · ${header.stripped ? 'без debug' : 'debug'}`;
    }
    if (sourceEncoding) {
      return `Исходник Lua · ${sourceEncoding === 'utf-8' ? 'UTF-8' : 'CP1251'}`;
    }
    if (header && !header.valid) return 'Не распознан формат файла';
    return '';
  };

  const regionLabel = SOURCE_REGION_LABELS[detectedRegion];

  return (
    <section className="panel" aria-labelledby="panel-file-title">
      <div className="panel__head">
        <span className="step-num" aria-hidden="true">02</span>
        <h2 id="panel-file-title">Свой файл</h2>
        <span className="panel__hint">.lua / .luac</span>
      </div>
      <div
        className={`dropzone${dragging ? ' dropzone--active' : ''}${disabled ? ' dropzone--disabled' : ''}${fileName ? ' dropzone--loaded' : ''}`}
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
          id={inputId}
          className="sr-only"
          type="file"
          accept=".lua,.luac"
          disabled={disabled}
          onChange={(event) => {
            pick(event.target.files);
            event.target.value = '';
          }}
        />
        <label htmlFor={inputId} className="dropzone__label">
          {fileName ? (
            <div className="dropzone__file">
              <div className="dropzone__file-row">
                <IconFile className="dropzone__icon" />
                <span className="dropzone__name">{fileName}</span>
                <span className="dropzone__replace">Заменить</span>
              </div>
              <div className="dropzone__meta">
                <span>{formatBytes(fileSize)}</span>
                {formatMeta() && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{formatMeta()}</span>
                  </>
                )}
                {regionLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{regionLabel}</span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="dropzone__empty">
              <IconUpload className="dropzone__upload-icon" />
              <span className="dropzone__title">Перетащите файл сюда</span>
              <span className="dropzone__sub">или нажмите, чтобы выбрать .lua / .luac</span>
            </div>
          )}
        </label>
      </div>
    </section>
  );
}
