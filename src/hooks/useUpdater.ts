import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchOfflineStatus,
  fetchVersionInfo,
  type OfflineStatus,
  type RegionId,
  type VersionInfo,
} from '../core/updates';

export function useUpdater(regionId: RegionId) {
  const [versionInfo, setVersionInfo] = useState<VersionInfo | null>(null);
  const [versionError, setVersionError] = useState<string | null>(null);
  const [versionLoading, setVersionLoading] = useState(true);
  const [offline, setOffline] = useState<OfflineStatus | null>(null);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [offlineLoading, setOfflineLoading] = useState(true);
  const versionRequestRef = useRef(0);
  const offlineRequestRef = useRef(0);

  const refreshVersion = useCallback(async () => {
    const requestId = ++versionRequestRef.current;
    setVersionLoading(true);
    setVersionError(null);
    try {
      const info = await fetchVersionInfo(regionId);
      if (requestId === versionRequestRef.current) setVersionInfo(info);
    } catch (error) {
      if (requestId === versionRequestRef.current) {
        setVersionError(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (requestId === versionRequestRef.current) setVersionLoading(false);
    }
  }, [regionId]);

  const refreshOffline = useCallback(async () => {
    const requestId = ++offlineRequestRef.current;
    setOfflineLoading(true);
    setOfflineError(null);
    try {
      const status = await fetchOfflineStatus();
      if (requestId === offlineRequestRef.current) setOffline(status);
    } catch (error) {
      if (requestId === offlineRequestRef.current) {
        setOfflineError(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (requestId === offlineRequestRef.current) setOfflineLoading(false);
    }
  }, []);

  const refreshAll = useCallback(() => {
    void refreshVersion();
    void refreshOffline();
  }, [refreshVersion, refreshOffline]);

  useEffect(() => {
    setVersionInfo(null);
    setVersionError(null);
    setVersionLoading(true);
    void refreshVersion();
  }, [refreshVersion]);

  useEffect(() => {
    void refreshOffline();
  }, [refreshOffline]);

  return {
    versionInfo,
    versionError,
    versionLoading,
    offline,
    offlineError,
    offlineLoading,
    refreshVersion,
    refreshOffline,
    refreshAll,
  };
}
