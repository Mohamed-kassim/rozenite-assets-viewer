import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const SUPPORTED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.bmp',
  '.heic',
  '.heif',
  '.avif',
  '.mp4',
  '.webm',
  '.mov',
  '.m4v',
  '.avi',
  '.mkv',
  '.json',
  '.lottie',
  '.riv',
]);

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.avi': 'video/x-msvideo',
  '.mkv': 'video/x-matroska',
  '.json': 'application/json',
  '.lottie': 'application/zip',
  '.riv': 'application/octet-stream',
};

const normalizePath = (filePath: string) => filePath.split(path.sep).join('/');

const resolveFolderPath = (folderPath: string, basePath: string) => {
  if (path.isAbsolute(folderPath)) {
    return normalizePath(folderPath);
  }
  const baseDir = path.isAbsolute(basePath)
    ? basePath
    : path.resolve(process.cwd(), basePath || '.');
  return normalizePath(path.resolve(baseDir, folderPath));
};

const collectAssetFiles = (folderPath: string): string[] => {
  const output: string[] = [];
  const queue = [folderPath];

  while (queue.length > 0) {
    const currentDir = queue.shift();
    if (!currentDir) {
      continue;
    }

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      const absoluteEntryPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        queue.push(absoluteEntryPath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      const extension = path.extname(entry.name).toLowerCase();
      if (SUPPORTED_EXTENSIONS.has(extension)) {
        output.push(normalizePath(absoluteEntryPath));
      }
    }
  }

  output.sort((left, right) => left.localeCompare(right));
  return output;
};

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
  filePath: string,
) => {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = CONTENT_TYPES[extension] ?? 'application/octet-stream';
  const fileBuffer = fs.readFileSync(filePath);
  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'no-store');
  res.end(fileBuffer);
};

export const withRozeniteAssetsViewer = <T extends Record<string, any>>(
  inputConfig: T | Promise<T>,
): T | Promise<T> => {
  if (inputConfig instanceof Promise) {
    return inputConfig.then((resolvedConfig) =>
      withRozeniteAssetsViewer(resolvedConfig),
    ) as Promise<T>;
  }

  const config = inputConfig;

  return {
    ...config,
    server: {
      ...(config.server ?? {}),
      enhanceMiddleware: (middleware: any, server: any) => {
        const previousMiddleware =
          config.server?.enhanceMiddleware?.(middleware, server) ?? middleware;

        return (
          req: IncomingMessage & { url?: string },
          res: ServerResponse<IncomingMessage>,
          next: () => void,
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

            if (!fs.existsSync(assetPath)) {
              sendJson(res, 404, { error: 'Asset does not exist.' });
              return;
            }

            const stats = fs.statSync(assetPath);
            if (!stats.isFile()) {
              sendJson(res, 400, { error: 'path must point to a file.' });
              return;
            }

            const extension = path.extname(assetPath).toLowerCase();
            if (!SUPPORTED_EXTENSIONS.has(extension)) {
              sendJson(res, 400, { error: 'Unsupported file extension.' });
              return;
            }

            sendFile(res, assetPath);
            return;
          }

          if (!requestUrl.startsWith('/__rozenite_assets_viewer/scan')) {
            return previousMiddleware(req, res, next);
          }

          const url = new URL(requestUrl, 'http://localhost');
          const folderPathInput = url.searchParams.get('folderPath') ?? '';
          const basePath = url.searchParams.get('basePath') ?? '.';

          if (!folderPathInput) {
            sendJson(res, 400, { error: 'Missing folderPath query param.' });
            return;
          }

          const folderPath = resolveFolderPath(folderPathInput, basePath);

          if (!fs.existsSync(folderPath)) {
            sendJson(res, 404, { error: 'folderPath does not exist.' });
            return;
          }

          const folderStats = fs.statSync(folderPath);
          if (!folderStats.isDirectory()) {
            sendJson(res, 400, {
              error: 'folderPath must point to a directory.',
            });
            return;
          }

          const assets = collectAssetFiles(folderPath);
          sendJson(res, 200, {
            folderPath: normalizePath(folderPath),
            assets,
          });
        };
      },
    },
  };
};
