import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRozeniteDevToolsClient } from '@rozenite/plugin-bridge';
import { ASSETS_VIEWER_PLUGIN_ID, AssetsViewerEventMap } from './shared';

type ScanResponse = {
  folderPath: string;
  assets: string[];
};

const filePathToProxyUrl = (filePath: string) => {
  return `/__rozenite_assets_viewer/file?path=${encodeURIComponent(filePath)}`;
};

export default function AssetsViewerPanel() {
  const client = useRozeniteDevToolsClient<AssetsViewerEventMap>({
    pluginId: ASSETS_VIEWER_PLUGIN_ID,
  });
  const [folderPath, setFolderPath] = useState('');
  const [assets, setAssets] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedAssets, setFailedAssets] = useState<Record<string, boolean>>({});

  const loadAssets = useCallback(async (pathFromEvent: string) => {
    if (!pathFromEvent) {
      setAssets([]);
      return;
    }

    setIsLoading(true);
    setError(null);
    setFailedAssets({});

    try {
      const response = await fetch(
        `/__rozenite_assets_viewer/scan?folderPath=${encodeURIComponent(pathFromEvent)}`,
      );

      if (!response.ok) {
        let errorMessage = `Unable to scan folder (${response.status})`;
        try {
          const errorPayload = (await response.json()) as { error?: string };
          if (errorPayload.error) {
            errorMessage = errorPayload.error;
          }
        } catch {
          const fallbackMessage = await response.text();
          if (fallbackMessage) {
            errorMessage = fallbackMessage;
          }
        }
        throw new Error(errorMessage);
      }

      const payload = (await response.json()) as ScanResponse;
      setAssets(payload.assets ?? []);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : 'Unexpected scan error';
      setError(message);
      setAssets([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!client) {
      return;
    }

    client.send('panel-ready', {});

    const folderPathSubscription = client.onMessage(
      'set-folder-path',
      ({ folderPath: nextFolderPath }) => {
        setFolderPath(nextFolderPath);
        void loadAssets(nextFolderPath);
      },
    );

    const refreshSubscription = client.onMessage('refresh-assets', () => {
      if (folderPath) {
        void loadAssets(folderPath);
      }
    });

    return () => {
      folderPathSubscription.remove();
      refreshSubscription.remove();
    };
  }, [client, folderPath, loadAssets]);

  const content = useMemo(() => {
    if (!client) {
      return <p>Connecting to React Native...</p>;
    }

    if (!folderPath) {
      return <p>Waiting for folder path from useAssetsViewer.</p>;
    }

    if (isLoading) {
      return <p>Scanning folder...</p>;
    }

    if (error) {
      return <p style={{ color: '#f87171' }}>{error}</p>;
    }

    if (assets.length === 0) {
      return <p>No supported asset files found.</p>;
    }

    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: 12,
        }}
      >
        {assets.map((assetPath) => {
          const failedToLoad = Boolean(failedAssets[assetPath]);
          const previewUrl = filePathToProxyUrl(assetPath);

          return (
            <div
              key={assetPath}
              style={{
                border: '1px solid #2f3541',
                borderRadius: 8,
                padding: 8,
                background: '#171b22',
              }}
            >
              <div
                style={{
                  height: 120,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#0f1319',
                  borderRadius: 6,
                  overflow: 'hidden',
                }}
              >
                {failedToLoad ? (
                  <span style={{ fontSize: 12, color: '#fca5a5', textAlign: 'center' }}>
                    Unable to load preview
                  </span>
                ) : (
                  <img
                    src={previewUrl}
                    alt={assetPath}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    onError={() => {
                      setFailedAssets((previous) => ({
                        ...previous,
                        [assetPath]: true,
                      }));
                    }}
                  />
                )}
              </div>
              <div style={{ marginTop: 8, fontSize: 11, color: '#9aa4b2', wordBreak: 'break-all' }}>
                {assetPath}
              </div>
            </div>
          );
        })}
      </div>
    );
  }, [assets, client, error, failedAssets, folderPath, isLoading]);

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: 16,
        background: '#11151c',
        color: '#f3f4f6',
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      <h1 style={{ marginTop: 0, marginBottom: 4 }}>Assets Viewer</h1>
      <p style={{ marginTop: 0, marginBottom: 8, color: '#9aa4b2' }}>
        Phase 1: filesystem scan with Metro-served asset previews.
      </p>
      <div style={{ fontSize: 12, color: '#9aa4b2', marginBottom: 12 }}>
        <div>Folder: {folderPath || '-'}</div>
        <div>Assets: {assets.length}</div>
      </div>
      {content}
    </div>
  );
}
