import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchOfflineStatus,
  fetchVersionInfo,
  offlineRegion,
  OFFLINE_URLS,
  REGIONS,
  VERSION_URL,
} from '../src/core/updates';

function jsonResponse(
  data: unknown,
  init: { status?: number; url?: string; headers?: Record<string, string> } = {},
): Response {
  const status = init.status ?? 200;
  return {
    ok: status >= 200 && status < 300,
    status,
    url: init.url ?? '',
    headers: new Headers(init.headers),
    json: async () => data,
  } as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchVersionInfo', () => {
  it('parses version.json and keeps the redirect url', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          latest: 204,
          version: '1.36.2',
          script_url: 'https://pc.az-ins.com/resource/scripts/tools/arizona/arztools.luac',
          path: 'tools/arizona',
          changes: ['Незначительные изменения', 1],
        },
        {
          url: 'https://mirror.example/version.json',
          headers: { 'last-modified': 'Wed, 23 Dec 2026 14:33:23 GMT' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const info = await fetchVersionInfo();

    expect(fetchMock).toHaveBeenCalledWith(VERSION_URL, { cache: 'no-store' });
    expect(info).toMatchObject({
      latest: 204,
      version: '1.36.2',
      scriptUrl: 'https://mirror.example/resource/scripts/tools/arizona/arztools.luac',
      changes: ['Незначительные изменения'],
      lastModified: 'Wed, 23 Dec 2026 14:33:23 GMT',
      sourceUrl: VERSION_URL,
      finalUrl: 'https://mirror.example/version.json',
    });
    expect(info.fetchedAt).toBeTruthy();
  });

  it('fetches the Rodina version.json', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          latest: 78,
          version: '1.9.1',
          script_url: 'https://pc.az-ins.com/resource/scripts/tools/rodina/arztools.luac',
          path: 'resource/scripts/tools/rodina/arztools.luac',
          changes: ['Незначительные изменения'],
        },
        { url: REGIONS.rodinaPc.versionUrl },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const info = await fetchVersionInfo('rodinaPc');

    expect(fetchMock).toHaveBeenCalledWith(REGIONS.rodinaPc.versionUrl, { cache: 'no-store' });
    expect(info.scriptUrl).toBe('https://pc.az-ins.com/resource/scripts/tools/rodina/arztools.luac');
    expect(info.sourceUrl).toBe(REGIONS.rodinaPc.versionUrl);
  });

  it('rewrites the Mobile script url to the redirect target host', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          latest: 52,
          version: '1.7.11 Release',
          script_url: 'https://pc.az-ins.com/resource/scripts/tools/arizona_mobile/arztools.luac',
          changes: [],
        },
        { url: REGIONS.arizonaMobile.versionUrl },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const info = await fetchVersionInfo('arizonaMobile');

    expect(fetchMock).toHaveBeenCalledWith(REGIONS.arizonaMobile.versionUrl, { cache: 'no-store' });
    expect(info.scriptUrl).toBe('https://arz-pc1.react-group.tech/resource/scripts/tools/arizona_mobile/arztools.luac');
    expect(info.sourceUrl).toBe(REGIONS.arizonaMobile.versionUrl);
    expect(info.finalUrl).toBe(REGIONS.arizonaMobile.versionUrl);
  });

  it('builds the script url from path when script_url is missing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        { latest: 78, version: '1.9.1', path: 'resource/scripts/tools/rodina/arztools.luac' },
        { url: REGIONS.rodinaPc.versionUrl },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const info = await fetchVersionInfo('rodinaPc');

    expect(info.scriptUrl).toBe('https://pc.az-ins.com/resource/scripts/tools/rodina/arztools.luac');
  });

  it('rejects an unexpected response shape', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ latest: 1 })));
    await expect(fetchVersionInfo()).rejects.toThrow('unexpected response shape');
  });
});

describe('fetchOfflineStatus', () => {
  it('falls back to the next source and records the redirect', async () => {
    const redirectUrl = 'https://raw.sourcecraft.tech/raw/arizona-tools/temp-settings/commit/offline.json';
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, { status: 503, url: OFFLINE_URLS[0] }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            arizona_pc: { status: true, info: 'works' },
            rodina_pc: { status: false, info: '-' },
            arizona_mobile: { status: false, info: '-' },
          },
          { url: redirectUrl },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const status = await fetchOfflineStatus();

    expect(status.arizonaPc).toEqual({ status: true, info: 'works' });
    expect(status.rodinaPc).toEqual({ status: false, info: '-' });
    expect(status.arizonaMobile).toEqual({ status: false, info: '-' });
    expect(status.sourceUrl).toBe(OFFLINE_URLS[1]);
    expect(status.finalUrl).toBe(redirectUrl);
    expect(status.attempts).toEqual([
      { url: OFFLINE_URLS[0], ok: false, finalUrl: OFFLINE_URLS[0], error: 'HTTP 503' },
      { url: OFFLINE_URLS[1], ok: true, finalUrl: redirectUrl },
    ]);
  });

  it('accepts a response with only one region', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ rodina_pc: { status: true, info: 'maintenance' } }, { url: OFFLINE_URLS[0] })),
    );

    const status = await fetchOfflineStatus();

    expect(status.rodinaPc).toEqual({ status: true, info: 'maintenance' });
    expect(status.arizonaPc).toEqual({ status: false, info: '' });
    expect(status.arizonaMobile).toBeNull();
  });

  it('throws when every source fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    await expect(fetchOfflineStatus()).rejects.toThrow('offline.json:');
  });
});

describe('offlineRegion', () => {
  it('returns the status for the selected region', () => {
    const offline = {
      arizonaPc: { status: false, info: '-' },
      rodinaPc: { status: true, info: 'maintenance' },
      arizonaMobile: null,
      sourceUrl: OFFLINE_URLS[0],
      finalUrl: OFFLINE_URLS[0],
      attempts: [],
    };

    expect(offlineRegion(offline, 'arizonaPc')).toEqual({ status: false, info: '-' });
    expect(offlineRegion(offline, 'rodinaPc')).toEqual({ status: true, info: 'maintenance' });
    expect(offlineRegion(offline, 'arizonaMobile')).toBeNull();
  });
});
