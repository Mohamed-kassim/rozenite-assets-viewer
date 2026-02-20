import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useRozeniteDevToolsClient } from '@rozenite/plugin-bridge';
import { ASSETS_VIEWER_PLUGIN_ID, AssetsViewerEventMap } from '../shared';

export type UseAssetsViewerOptions = {
  folderPaths: string[];
  basePath?: string;
};

const normalizeFolderPaths = (folderPaths: string[]) =>
  Array.from(
    new Set(
      folderPaths
        .map((folderPath) => folderPath.trim())
        .filter((folderPath) => folderPath.length > 0),
    ),
  );

const toPayloadSignature = (folderPaths: string[], basePath: string) =>
  `${basePath}\u0001${folderPaths.join('\u0000')}`;

export const useAssetsViewer = ({ folderPaths, basePath = '.' }: UseAssetsViewerOptions) => {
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
  const normalizedBasePath = useMemo(() => basePath.trim() || '.', [basePath]);
  const payloadSignature = useMemo(
    () => toPayloadSignature(normalizedFolderPaths, normalizedBasePath),
    [normalizedBasePath, normalizedFolderPaths],
  );
  const latestFolderPathsRef = useRef<string[]>([]);
  const latestBasePathRef = useRef<string>('.');
  const lastSentSignatureRef = useRef('');

  useEffect(() => {
    latestFolderPathsRef.current = normalizedFolderPaths;
    latestBasePathRef.current = normalizedBasePath;
  }, [payloadSignature, normalizedBasePath, normalizedFolderPaths]);

  const sendFolderPathsIfChanged = useCallback(
    (paths: string[], nextBasePath: string) => {
      if (!client || paths.length === 0) {
        return;
      }

      const nextSignature = toPayloadSignature(paths, nextBasePath);
      if (nextSignature === lastSentSignatureRef.current) {
        return;
      }

      lastSentSignatureRef.current = nextSignature;
      client.send('set-folder-paths', { folderPaths: paths, basePath: nextBasePath });
    },
    [client],
  );

  useEffect(() => {
    sendFolderPathsIfChanged(normalizedFolderPaths, normalizedBasePath);
  }, [payloadSignature, normalizedFolderPaths, normalizedBasePath, sendFolderPathsIfChanged]);

  useEffect(() => {
    if (!client) {
      return;
    }

    const panelReadySubscription = client.onMessage('panel-ready', () => {
      const latestFolderPaths = latestFolderPathsRef.current;
      const latestBasePath = latestBasePathRef.current;
      if (latestFolderPaths.length === 0) {
        return;
      }

      // Always send on panel-ready so a late-opened panel receives initial state.
      const nextSignature = toPayloadSignature(latestFolderPaths, latestBasePath);
      lastSentSignatureRef.current = nextSignature;
      client.send('set-folder-paths', {
        folderPaths: latestFolderPaths,
        basePath: latestBasePath,
      });
    });

    return () => {
      panelReadySubscription.remove();
    };
  }, [client, sendFolderPathsIfChanged]);

  return {
    refresh,
  };
};
