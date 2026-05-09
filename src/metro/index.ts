import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import {
  collectAssetFiles,
  CONTENT_TYPES,
  isPathInsideRoot,
  normalizePath,
  resolveExistingRealPath,
  resolveFolderPath,
  SUPPORTED_EXTENSIONS,
  WORKSPACE_ROOT,
} from '../shared/assets-server';

const sendJson = (
  res: ServerResponse<IncomingMessage>,
  statusCode: number,
  payload: Record<string, unknown>,
) => {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
};

const sendFile = (
  res: ServerResponse<IncomingMessage>,
  filePath: string
) => {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = CONTENT_TYPES[extension] ?? 'application/octet-stream';
  try {
    const fileBuffer = fs.readFileSync(filePath);
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-store');
    res.end(fileBuffer);
  } catch {
    sendJson(res, 500, { error: 'Unable to read asset file.' });
  }
};

type MiddlewareRequest = IncomingMessage & { url?: string };
type MiddlewareResponse = ServerResponse<IncomingMessage>;
type MiddlewareNext = () => void;
type MetroMiddleware = (
  req: MiddlewareRequest,
  res: MiddlewareResponse,
  next: MiddlewareNext
) => void;
type EnhanceMiddleware = (middleware: MetroMiddleware, server: unknown) => MetroMiddleware;
type MetroServerConfig = {
  enhanceMiddleware?: EnhanceMiddleware;
} & Record<string, unknown>;
type MetroConfig = {
  server?: MetroServerConfig;
} & Record<string, unknown>;

export const withRozeniteAssetsViewer = <T extends MetroConfig>(
  inputConfig: T | Promise<T>,
): T | Promise<T> => {
  if (inputConfig instanceof Promise) {
    return inputConfig.then((resolvedConfig) =>
      withRozeniteAssetsViewer(resolvedConfig),
    ) as Promise<T>;
  }

  const config = inputConfig;
  const servedAssets = new Set<string>();

  return {
    ...config,
    server: {
      ...(config.server ?? {}),
      enhanceMiddleware: (middleware: MetroMiddleware, server: unknown) => {
        const previousMiddleware =
          config.server?.enhanceMiddleware?.(middleware, server) ?? middleware;

        return (
          req: MiddlewareRequest,
          res: MiddlewareResponse,
          next: MiddlewareNext
        ) => {
          const requestUrl = req.url ?? '';
          if (requestUrl.startsWith('/__rozenite_assets_viewer/file')) {
            const url = new URL(requestUrl, 'http://localhost');
            const assetPath = url.searchParams.get('path') ?? '';

            if (!assetPath) {
              sendJson(res, 400, { error: 'Missing path query param.' });
              return;
            }

            if (!path.isAbsolute(assetPath)) {
              sendJson(res, 400, { error: 'path must be an absolute path.' });
              return;
            }

            let resolvedAssetPath: string;
            try {
              resolvedAssetPath = resolveExistingRealPath(assetPath);
            } catch {
              sendJson(res, 404, { error: 'Asset does not exist.' });
              return;
            }

            if (!isPathInsideRoot(resolvedAssetPath, WORKSPACE_ROOT)) {
              sendJson(res, 403, { error: 'Requested file path is outside workspace root.' });
              return;
            }

            if (!servedAssets.has(resolvedAssetPath)) {
              sendJson(res, 403, { error: 'Asset path has not been scanned yet.' });
              return;
            }

            let stats: fs.Stats;
            try {
              stats = fs.statSync(resolvedAssetPath);
            } catch {
              sendJson(res, 404, { error: 'Asset does not exist.' });
              return;
            }
            if (!stats.isFile()) {
              sendJson(res, 400, { error: 'path must point to a file.' });
              return;
            }

            const extension = path.extname(resolvedAssetPath).toLowerCase();
            if (!SUPPORTED_EXTENSIONS.has(extension)) {
              sendJson(res, 400, { error: 'Unsupported file extension.' });
              return;
            }

            sendFile(res, resolvedAssetPath);
            return;
          }

          if (!requestUrl.startsWith('/__rozenite_assets_viewer/scan')) {
            return previousMiddleware(req, res, next);
          }

          const url = new URL(requestUrl, 'http://localhost');
          const folderPathInput = url.searchParams.get('folderPath') ?? '';

          if (!folderPathInput) {
            sendJson(res, 400, { error: 'Missing folderPath query param.' });
            return;
          }

          const folderPath = resolveFolderPath(folderPathInput);
          let resolvedFolderPath: string;
          try {
            resolvedFolderPath = resolveExistingRealPath(folderPath);
          } catch {
            sendJson(res, 404, { error: 'folderPath does not exist.' });
            return;
          }

          if (!isPathInsideRoot(resolvedFolderPath, WORKSPACE_ROOT)) {
            sendJson(res, 403, { error: 'folderPath must be within workspace root.' });
            return;
          }

          let folderStats: fs.Stats;
          try {
            folderStats = fs.statSync(resolvedFolderPath);
          } catch {
            sendJson(res, 404, { error: 'folderPath does not exist.' });
            return;
          }
          if (!folderStats.isDirectory()) {
            sendJson(res, 400, {
              error: 'folderPath must point to a directory.',
            });
            return;
          }

          const assets = collectAssetFiles(resolvedFolderPath, WORKSPACE_ROOT);
          // Accumulate across scans so multi-folder usage works. Wiping the
          // set here makes any in-flight /file request from a previously-
          // scanned folder 403 with "Asset path has not been scanned yet."
          // The set is bounded by the workspace's filterable assets and is
          // already gated by isPathInsideRoot, so unbounded growth is not a
          // practical concern.
          for (const asset of assets) {
            servedAssets.add(asset);
          }
          sendJson(res, 200, {
            folderPath: normalizePath(resolvedFolderPath),
            assets,
          });
        };
      },
    },
  };
};
