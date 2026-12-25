export type RegionId = 'arizonaPc' | 'rodinaPc' | 'arizonaMobile';

export interface RegionConfig {
  id: RegionId;
  label: string;
  shortLabel: string;
  versionUrl: string;
  officialVersionUrl: string;
  offlineKey: 'arizona_pc' | 'rodina_pc' | 'arizona_mobile';
}

export const VERSION_URL = 'https://pc.az-ins.com/resource/scripts/tools/arizona/version.json';

export const REGIONS: Record<RegionId, RegionConfig> = {
  arizonaPc: {
    id: 'arizonaPc',
    label: 'Arizona PC',
    shortLabel: 'Arizona PC',
    versionUrl: VERSION_URL,
    officialVersionUrl: VERSION_URL,
    offlineKey: 'arizona_pc',
  },
  rodinaPc: {
    id: 'rodinaPc',
    label: 'Rodina RP',
    shortLabel: 'Rodina RP',
    versionUrl: 'https://pc.az-ins.com/resource/scripts/tools/rodina/version.json',
    officialVersionUrl: 'https://pc.az-ins.com/resource/scripts/tools/rodina/version.json',
    offlineKey: 'rodina_pc',
  },
  arizonaMobile: {
    id: 'arizonaMobile',
    label: 'Arizona Mobile',
    shortLabel: 'Mobile',
    versionUrl: 'https://arz-pc1.react-group.tech/resource/scripts/tools/arizona_mobile/version.json',
    officialVersionUrl: 'https://pc.az-ins.com/resource/scripts/tools/arizona_mobile/version.json',
    offlineKey: 'arizona_mobile',
  },
};

export const REGION_ORDER: RegionId[] = ['arizonaPc', 'rodinaPc', 'arizonaMobile'];

export const OFFLINE_URLS = [
  'https://raw.githubusercontent.com/arztools/temp-settings/refs/heads/main/offline.json',
  'https://sourcecraft.dev/api/file/arizona-tools/temp-settings/offline.json',
];

export interface VersionInfo {
  latest: number;
  version: string;
  scriptUrl: string;
  path: string;
  changes: string[];
  lastModified: string | null;
  sourceUrl: string;
  finalUrl: string;
  fetchedAt: string;
}

export interface OfflineRegion {
  status: boolean;
  info: string;
}

export interface OfflineAttempt {
  url: string;
  ok: boolean;
  finalUrl?: string;
  error?: string;
}

export interface OfflineStatus {
  arizonaPc: OfflineRegion;
  rodinaPc: OfflineRegion | null;
  arizonaMobile: OfflineRegion | null;
  sourceUrl: string;
  finalUrl: string;
  attempts: OfflineAttempt[];
}

export interface BinaryDownload {
  bytes: Uint8Array;
  lastModified: string | null;
  finalUrl: string;
}

function parseRegion(value: unknown): OfflineRegion | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (typeof record.status !== 'boolean') return null;
  return { status: record.status, info: typeof record.info === 'string' ? record.info : '' };
}

function resolveScriptUrl(scriptUrl: string, path: string, versionFinalUrl: string): string {
  const base = versionFinalUrl || VERSION_URL;
  if (scriptUrl) {
    try {
      const script = new URL(scriptUrl);
      const version = new URL(base);
      if (script.host === 'pc.az-ins.com' && version.host !== 'pc.az-ins.com') {
        return `${version.origin}${script.pathname}${script.search}`;
      }
      return scriptUrl;
    } catch {
      return scriptUrl;
    }
  }
  if (path) return new URL(`/${path.replace(/^\/+/, '')}`, base).href;
  return '';
}

export async function fetchVersionInfo(regionId: RegionId = 'arizonaPc'): Promise<VersionInfo> {
  const region = REGIONS[regionId];
  const response = await fetch(region.versionUrl, { cache: 'no-store' });
  if (!response.ok) throw new Error(`version.json: HTTP ${response.status}`);
  const data = (await response.json()) as Record<string, unknown>;
  const latest = Number(data.latest);
  const version = typeof data.version === 'string' ? data.version : '';
  const path = typeof data.path === 'string' ? data.path : '';
  const finalUrl = response.url || region.versionUrl;
  const scriptUrl = resolveScriptUrl(typeof data.script_url === 'string' ? data.script_url : '', path, finalUrl);
  if (!Number.isFinite(latest) || !version || !scriptUrl) {
    throw new Error('version.json: unexpected response shape');
  }
  const changes = Array.isArray(data.changes) ? data.changes.filter((item): item is string => typeof item === 'string') : [];
  return {
    latest,
    version,
    scriptUrl,
    path,
    changes,
    lastModified: response.headers.get('last-modified'),
    sourceUrl: region.versionUrl,
    finalUrl,
    fetchedAt: new Date().toISOString(),
  };
}

export function offlineRegion(offline: OfflineStatus, regionId: RegionId): OfflineRegion | null {
  switch (regionId) {
    case 'arizonaPc':
      return offline.arizonaPc;
    case 'rodinaPc':
      return offline.rodinaPc;
    case 'arizonaMobile':
      return offline.arizonaMobile;
  }
}

interface OfflineProbe {
  attempt: OfflineAttempt;
  status?: Omit<OfflineStatus, 'attempts'>;
}

async function probeOffline(url: string): Promise<OfflineProbe> {
  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      return { attempt: { url, ok: false, finalUrl: response.url, error: `HTTP ${response.status}` } };
    }
    const data = (await response.json()) as Record<string, unknown>;
    const arizonaPc = parseRegion(data.arizona_pc);
    const rodinaPc = parseRegion(data.rodina_pc);
    const arizonaMobile = parseRegion(data.arizona_mobile);
    if (!arizonaPc && !rodinaPc && !arizonaMobile) {
      return { attempt: { url, ok: false, finalUrl: response.url, error: 'missing region statuses' } };
    }
    return {
      attempt: { url, ok: true, finalUrl: response.url },
      status: {
        arizonaPc: arizonaPc ?? { status: false, info: '' },
        rodinaPc,
        arizonaMobile,
        sourceUrl: url,
        finalUrl: response.url || url,
      },
    };
  } catch (error) {
    return { attempt: { url, ok: false, error: error instanceof Error ? error.message : String(error) } };
  }
}

export async function fetchOfflineStatus(): Promise<OfflineStatus> {
  const attempts: OfflineAttempt[] = [];
  for (const url of OFFLINE_URLS) {
    const probe = await probeOffline(url);
    attempts.push(probe.attempt);
    if (probe.status) return { ...probe.status, attempts };
  }
  throw new Error(`offline.json: ${attempts.map((item) => `${item.url} — ${item.error ?? 'failed'}`).join('; ')}`);
}

export async function downloadBinary(scriptUrl: string): Promise<BinaryDownload> {
  const response = await fetch(scriptUrl, { cache: 'no-store' });
  if (!response.ok) throw new Error(`download: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  return {
    bytes,
    lastModified: response.headers.get('last-modified'),
    finalUrl: response.url || scriptUrl,
  };
}
