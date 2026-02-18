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
]);

const normalizePath = (filePath: string) => {
  return filePath.split(path.sep).join('/');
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
        server.middlewares.use('/__rozenite_assets_viewer/scan', (req, res) => {
          const url = req.url ? new URL(req.url, 'http://localhost') : null;
          const folderPath = url?.searchParams.get('folderPath') ?? '';

          res.setHeader('Content-Type', 'application/json');

          if (!folderPath) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Missing folderPath query param.' }));
            return;
          }

          if (!path.isAbsolute(folderPath)) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'folderPath must be an absolute path.' }));
            return;
          }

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
