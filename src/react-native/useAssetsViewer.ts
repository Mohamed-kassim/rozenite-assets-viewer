import { useCallback, useEffect } from 'react';
import { useRozeniteDevToolsClient } from '@rozenite/plugin-bridge';
import { ASSETS_VIEWER_PLUGIN_ID, AssetsViewerEventMap } from '../shared';

export type UseAssetsViewerOptions = {
  folderPath: string;
};

export const useAssetsViewer = ({ folderPath }: UseAssetsViewerOptions) => {
  const client = useRozeniteDevToolsClient<AssetsViewerEventMap>({
    pluginId: ASSETS_VIEWER_PLUGIN_ID,
  });

  const refresh = useCallback(() => {
    if (!client) {
      return;
    }

    client.send('refresh-assets', { requestedAt: Date.now() });
  }, [client]);

  useEffect(() => {
    if (!client || !folderPath) {
      return;
    }

    client.send('set-folder-path', { folderPath });
  }, [client, folderPath]);

  useEffect(() => {
    if (!client) {
      return;
    }

    const panelReadySubscription = client.onMessage('panel-ready', () => {
      if (folderPath) {
        client.send('set-folder-path', { folderPath });
      }
    });

    return () => {
      panelReadySubscription.remove();
    };
  }, [client, folderPath]);

  return {
    refresh,
  };
};
