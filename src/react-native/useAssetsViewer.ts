import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useRozeniteDevToolsClient } from '@rozenite/plugin-bridge';
import { ASSETS_VIEWER_PLUGIN_ID, AssetsViewerEventMap } from '../shared';

export type UseAssetsViewerOptions = {
  folderPaths: string[];
};

const normalizeFolderPaths = (folderPaths: string[]) =>
  Array.from(
    new Set(
      folderPaths
        .map((folderPath) => folderPath.trim())
        .filter((folderPath) => folderPath.length > 0),
    ),
  );

const toFolderPathsSignature = (folderPaths: string[]) => folderPaths.join('\u0000');

export const useAssetsViewer = ({ folderPaths }: UseAssetsViewerOptions) => {
  const client = useRozeniteDevToolsClient<AssetsViewerEventMap>({
    pluginId: ASSETS_VIEWER_PLUGIN_ID,
  });

  const refresh = useCallback(() => {
    if (!client) {
      return;
    }

    client.send('refresh-assets', { requestedAt: Date.now() });
  }, [client]);

  const normalizedFolderPaths = useMemo(
    () => normalizeFolderPaths(folderPaths),
    [folderPaths],
  );
  const normalizedFolderPathsSignature = useMemo(
    () => toFolderPathsSignature(normalizedFolderPaths),
    [normalizedFolderPaths],
  );
  const latestFolderPathsRef = useRef<string[]>([]);
  const lastSentSignatureRef = useRef('');

  useEffect(() => {
    latestFolderPathsRef.current = normalizedFolderPaths;
  }, [normalizedFolderPathsSignature]);

  const sendFolderPathsIfChanged = useCallback(
    (paths: string[]) => {
      if (!client || paths.length === 0) {
        return;
      }

      const nextSignature = toFolderPathsSignature(paths);
      if (nextSignature === lastSentSignatureRef.current) {
        return;
      }

      lastSentSignatureRef.current = nextSignature;
      client.send('set-folder-paths', { folderPaths: paths });
    },
    [client],
  );

  useEffect(() => {
    sendFolderPathsIfChanged(normalizedFolderPaths);
  }, [normalizedFolderPathsSignature, normalizedFolderPaths, sendFolderPathsIfChanged]);

  useEffect(() => {
    if (!client) {
      return;
    }

    const panelReadySubscription = client.onMessage('panel-ready', () => {
      const latestFolderPaths = latestFolderPathsRef.current;
      if (latestFolderPaths.length === 0) {
        return;
      }

      // Always send on panel-ready so a late-opened panel receives initial state.
      const nextSignature = toFolderPathsSignature(latestFolderPaths);
      lastSentSignatureRef.current = nextSignature;
      client.send('set-folder-paths', { folderPaths: latestFolderPaths });
    });

    return () => {
      panelReadySubscription.remove();
    };
  }, [client, sendFolderPathsIfChanged]);

  return {
    refresh,
  };
};
