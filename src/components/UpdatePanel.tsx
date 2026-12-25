import { formatDateTime } from '../core/format';
import {
  offlineRegion,
  REGION_ORDER,
  REGIONS,
  type OfflineStatus,
  type RegionId,
  type VersionInfo,
} from '../core/updates';
import { IconAlert, IconChevronDown, IconDownload, IconRefresh } from './Icons';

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
    if (!status.status) return 'Сервер работает штатно';
    const info = status.info;
    return info && info !== '-' ? info : `${region.label} недоступен — включите Offline Mode`;
  }
  if (loading) return 'Проверка статуса сервера…';
  if (error) return 'Не удалось проверить статус сервера';
  return 'Статус сервера не проверен';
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
  const hasDiagnostics = Boolean(
    versionInfo ||
      offline ||
      offlineErrorLines.length > 0 ||
      region.officialVersionUrl !== region.versionUrl,
  );

  return (
    <section className="panel" aria-labelledby="panel-update-title">
      <div className="panel__head">
        <span className="step-num" aria-hidden="true">01</span>
        <h2 id="panel-update-title">Версия arztools</h2>
        <button
          type="button"
          className="btn btn--ghost btn--small panel__action"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Обновить сведения о версии"
        >
          <IconRefresh className={loading ? 'icon-spin' : undefined} />
          <span>{loading ? 'Проверка…' : 'Обновить'}</span>
        </button>
      </div>

      <div className="region-tabs" role="group" aria-label="Выберите версию arztools">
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
          <strong className="mono tabular">
            {versionInfo ? `${versionInfo.version} (сборка ${versionInfo.latest})` : versionLoading ? 'Загрузка…' : '—'}
          </strong>
        </div>
        <div className="kv__row">
          <span>Обновлено</span>
          <strong className="mono tabular">{formatDateTime(versionInfo?.lastModified)}</strong>
        </div>
        <div className="kv__row">
          <span>Проверено</span>
          <strong className="mono tabular">{formatDateTime(versionInfo?.fetchedAt)}</strong>
        </div>
      </div>

      <div className={`offline-row offline-row--${offlineState}`}>
        <span className={`status-pill status-pill--${offlineState}`}>
          <span className="status-pill__dot" aria-hidden="true" />
          <span>
            {offlineLoading
              ? 'Проверка'
              : offlineState === 'offline'
                ? 'Недоступен'
                : offlineState === 'online'
                  ? 'Онлайн'
                  : 'Неизвестно'}
          </span>
        </span>
        <span className="offline-row__info">{describeOffline(offline, regionId, offlineLoading, offlineError)}</span>
      </div>

      {versionInfo?.changes.length ? (
        <div className="changes-block">
          <div className="changes-block__title">Что изменилось</div>
          <ul className="changes">
            {versionInfo.changes.map((change, index) => (
              <li key={index}>{change}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {versionError && (
        <div className="alert alert--error" role="alert">
          <IconAlert className="alert__icon" />
          <span>{versionError}</span>
        </div>
      )}

      <button
        type="button"
        className="btn btn--primary btn--lg"
        onClick={onDownloadAndPatch}
        disabled={busy || !versionInfo}
      >
        <IconDownload />
        <span>Скачать и пропатчить</span>
      </button>

      {hasDiagnostics && (
        <details className="disclosure">
          <summary className="disclosure__summary">
            <span>Источники и диагностика</span>
            <IconChevronDown className="disclosure__chevron" />
          </summary>
          <div className="disclosure__body">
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
                <span>Зеркало:</span> {region.officialVersionUrl} → {region.versionUrl}
              </div>
            )}
            {versionInfo && versionInfo.finalUrl !== versionInfo.sourceUrl && (
              <div className="source-line">
                <span>Редирект:</span> {versionInfo.finalUrl}
              </div>
            )}
            {offline && (
              <div className="source-line">
                <span>offline.json:</span>{' '}
                <a href={offline.sourceUrl} target="_blank" rel="noreferrer">
                  {offline.sourceUrl}
                </a>
                {offline.finalUrl !== offline.sourceUrl ? ` → ${offline.finalUrl}` : ''}
              </div>
            )}
            {offline && offline.attempts.length > 0 && (
              <ul className="attempts-list">
                {offline.attempts.map((attempt) => (
                  <li key={attempt.url}>
                    <span className={attempt.ok ? 'ok' : 'fail'}>{attempt.ok ? 'OK' : 'FAIL'}</span>{' '}
                    <span>{attempt.url}</span>
                    {attempt.finalUrl && attempt.finalUrl !== attempt.url ? ` → ${attempt.finalUrl}` : ''}
                    {attempt.error ? ` (${attempt.error})` : ''}
                  </li>
                ))}
              </ul>
            )}
            {offlineErrorLines.length > 0 && (
              <ul className="attempts-list">
                {offlineErrorLines.map((line, index) => (
                  <li key={index}>
                    <span className="fail">FAIL</span> <span>{line}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}
    </section>
  );
}
