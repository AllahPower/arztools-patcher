import { formatDateTime } from '../core/format';
import {
  offlineRegion,
  REGION_ORDER,
  REGIONS,
  type OfflineStatus,
  type RegionId,
  type VersionInfo,
} from '../core/updates';

interface UpdatePanelProps {
  regionId: RegionId;
  onRegionChange: (regionId: RegionId) => void;
  versionInfo: VersionInfo | null;
  versionError: string | null;
  versionLoading: boolean;
  offline: OfflineStatus | null;
  offlineError: string | null;
  offlineLoading: boolean;
  onRefresh: () => void;
  onDownloadAndPatch: () => void;
  busy: boolean;
}

function describeOffline(
  offline: OfflineStatus | null,
  regionId: RegionId,
  loading: boolean,
  error: string | null,
): string {
  const region = REGIONS[regionId];
  if (offline) {
    const status = offlineRegion(offline, regionId);
    if (!status) return `Нет данных для ${region.label}`;
    if (!status.status) return `${region.label} доступен`;
    const info = status.info;
    return info && info !== '-' ? info : `${region.label} недоступен`;
  }
  if (loading) return 'Проверка offline.json…';
  if (error) return 'Не удалось проверить offline.json';
  return 'offline.json не проверен';
}

export function UpdatePanel({
  regionId,
  onRegionChange,
  versionInfo,
  versionError,
  versionLoading,
  offline,
  offlineError,
  offlineLoading,
  onRefresh,
  onDownloadAndPatch,
  busy,
}: UpdatePanelProps) {
  const region = REGIONS[regionId];
  const regionOffline = offline ? offlineRegion(offline, regionId) : null;
  const offlineState = regionOffline ? (regionOffline.status ? 'offline' : 'online') : 'unknown';
  const loading = versionLoading || offlineLoading;
  const offlineErrorLines = offlineError ? offlineError.replace(/^offline\.json:\s*/, '').split('; ') : [];
  return (
    <section className="panel">
      <div className="panel__head">
        <h2>ОБНОВЛЕНИЕ</h2>
        <button
          type="button"
          className="btn btn--ghost btn--small panel__action"
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? 'Проверка…' : 'Проверить'}
        </button>
      </div>

      <div className="region-tabs" role="group" aria-label="Версия arztools">
        {REGION_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            className={`region-tab${regionId === id ? ' region-tab--active' : ''}`}
            aria-pressed={regionId === id}
            onClick={() => onRegionChange(id)}
            disabled={busy}
          >
            {REGIONS[id].shortLabel}
          </button>
        ))}
      </div>

      <div className="kv">
        <div className="kv__row">
          <span>Версия</span>
          <strong>{versionInfo ? `${versionInfo.version} · latest ${versionInfo.latest}` : versionLoading ? '…' : '—'}</strong>
        </div>
        <div className="kv__row">
          <span>Обновлено</span>
          <strong>{formatDateTime(versionInfo?.lastModified)}</strong>
        </div>
        <div className="kv__row">
          <span>Проверено</span>
          <strong>{formatDateTime(versionInfo?.fetchedAt)}</strong>
        </div>
      </div>

      {versionInfo?.changes.length ? (
        <ul className="changes">
          {versionInfo.changes.map((change, index) => (
            <li key={index}>{change}</li>
          ))}
        </ul>
      ) : !versionLoading && !versionError ? (
        <div className="muted-line">Изменения не указаны</div>
      ) : null}

      {versionInfo && (
        <div className="source-line">
          <span>Файл:</span>{' '}
          <a href={versionInfo.scriptUrl} target="_blank" rel="noreferrer">
            {versionInfo.scriptUrl}
          </a>
        </div>
      )}
      {region.officialVersionUrl !== region.versionUrl && (
        <div className="source-line">
          <span>Редирект:</span> {region.officialVersionUrl} → {region.versionUrl}
        </div>
      )}
      {versionInfo && versionInfo.finalUrl !== versionInfo.sourceUrl && (
        <div className="source-line">
          <span>Редирект:</span> {versionInfo.finalUrl}
        </div>
      )}
      {versionError && <div className="alert alert--error">{versionError}</div>}

      <div className="offline-row">
        <span className={`badge badge--${offlineState}`}>
          {offlineLoading ? 'ПРОВЕРКА' : offlineState === 'offline' ? 'OFFLINE' : offlineState === 'online' ? 'ONLINE' : 'НЕТ ДАННЫХ'}
        </span>
        <span className="offline-row__info">{describeOffline(offline, regionId, offlineLoading, offlineError)}</span>
      </div>

      {offline && (
        <div className="source-line">
          <span>Источник:</span>{' '}
          <a href={offline.sourceUrl} target="_blank" rel="noreferrer">
            {offline.sourceUrl}
          </a>
          {offline.finalUrl !== offline.sourceUrl ? ` → ${offline.finalUrl}` : ''}
        </div>
      )}
      {offline && offline.attempts.length > 0 && (
        <details className="attempts">
          <summary>Проверка источников</summary>
          <ul>
            {offline.attempts.map((attempt) => (
              <li key={attempt.url}>
                <span className={attempt.ok ? 'ok' : 'fail'}>{attempt.ok ? 'OK' : 'FAIL'}</span> {attempt.url}
                {attempt.finalUrl && attempt.finalUrl !== attempt.url ? ` → ${attempt.finalUrl}` : ''}
                {attempt.error ? ` (${attempt.error})` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
      {offlineErrorLines.length > 0 && (
        <details className="attempts">
          <summary>Проверка источников</summary>
          <ul>
            {offlineErrorLines.map((line, index) => (
              <li key={index}>
                <span className="fail">FAIL</span> {line}
              </li>
            ))}
          </ul>
        </details>
      )}

      <button type="button" className="btn btn--primary" onClick={onDownloadAndPatch} disabled={busy || !versionInfo}>
        Скачать и пропатчить
      </button>
    </section>
  );
}
