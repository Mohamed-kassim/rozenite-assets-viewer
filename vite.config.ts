/// <reference types='vitest' />
import { defineConfig } from 'vite';
import { rozenitePlugin } from '@rozenite/vite-plugin';
import fs from 'node:fs';
import path from 'node:path';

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

const normalizePath = (filePath: string) => {
  return filePath.split(path.sep).join('/');
};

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

export default defineConfig({
  root: __dirname,
  plugins: [
    rozenitePlugin(),
    {
      name: 'rozenite-assets-viewer-dev-scan',
      configureServer(server) {
        server.middlewares.use('/__rozenite_assets_viewer/file', (req, res) => {
          const url = req.url ? new URL(req.url, 'http://localhost') : null;
          const assetPath = url?.searchParams.get('path') ?? '';

          if (!assetPath) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Missing path query param.' }));
            return;
          }

          if (!path.isAbsolute(assetPath)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'path must be an absolute path.' }));
            return;
          }

          if (!fs.existsSync(assetPath)) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Asset does not exist.' }));
            return;
          }

          const stats = fs.statSync(assetPath);
          if (!stats.isFile()) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'path must point to a file.' }));
            return;
          }

          const extension = path.extname(assetPath).toLowerCase();
          if (!SUPPORTED_EXTENSIONS.has(extension)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Unsupported file extension.' }));
            return;
          }

          const contentType = CONTENT_TYPES[extension] ?? 'application/octet-stream';
          res.statusCode = 200;
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'no-store');
          res.end(fs.readFileSync(assetPath));
        });

        server.middlewares.use('/__rozenite_assets_viewer/scan', (req, res) => {
          const url = req.url ? new URL(req.url, 'http://localhost') : null;
          const folderPathInput = url?.searchParams.get('folderPath') ?? '';
          const basePath = url?.searchParams.get('basePath') ?? '.';

          res.setHeader('Content-Type', 'application/json');

          if (!folderPathInput) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Missing folderPath query param.' }));
            return;
          }

          const folderPath = resolveFolderPath(folderPathInput, basePath);

          if (!fs.existsSync(folderPath)) {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: 'folderPath does not exist.' }));
            return;
          }

          const folderStats = fs.statSync(folderPath);
          if (!folderStats.isDirectory()) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'folderPath must point to a directory.' }));
            return;
          }

          const assets = collectAssetFiles(folderPath);
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              folderPath: normalizePath(folderPath),
              assets,
            }),
          );
        });
      },
    },
  ],
  base: './',
  build: {
    outDir: './dist',
    emptyOutDir: false,
    reportCompressedSize: false,
    minify: true,
    sourcemap: false,
  },
  server: {
    port: 3000,
    open: true,
  },
});
