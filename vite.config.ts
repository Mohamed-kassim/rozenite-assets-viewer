/// <reference types='vitest' />
import { defineConfig } from 'vite';
import { rozenitePlugin } from '@rozenite/vite-plugin';
import fs from 'node:fs';
import path from 'node:path';
import {
  collectAssetFiles,
  CONTENT_TYPES,
  isPathInsideRoot,
  normalizePath,
  resolveExistingRealPath,
  resolveFolderPath,
  SUPPORTED_EXTENSIONS,
  WORKSPACE_ROOT,
} from './src/shared/assets-server';

export default defineConfig({
  root: __dirname,
  plugins: [
    rozenitePlugin(),
    {
      name: 'rozenite-assets-viewer-dev-scan',
      configureServer(server) {
        const servedAssets = new Set<string>();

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

          let resolvedAssetPath: string;
          try {
            resolvedAssetPath = resolveExistingRealPath(assetPath);
          } catch {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Asset does not exist.' }));
            return;
          }

          if (!isPathInsideRoot(resolvedAssetPath, WORKSPACE_ROOT)) {
            res.statusCode = 403;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Requested file path is outside workspace root.' }));
            return;
          }

          if (!servedAssets.has(resolvedAssetPath)) {
            res.statusCode = 403;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Asset path has not been scanned yet.' }));
            return;
          }

          let stats: fs.Stats;
          try {
            stats = fs.statSync(resolvedAssetPath);
          } catch {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Asset does not exist.' }));
            return;
          }
          if (!stats.isFile()) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'path must point to a file.' }));
            return;
          }

          const extension = path.extname(resolvedAssetPath).toLowerCase();
          if (!SUPPORTED_EXTENSIONS.has(extension)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Unsupported file extension.' }));
            return;
          }

          const contentType = CONTENT_TYPES[extension] ?? 'application/octet-stream';
          try {
            res.statusCode = 200;
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'no-store');
            res.end(fs.readFileSync(resolvedAssetPath));
          } catch {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Unable to read asset file.' }));
          }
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
          let resolvedFolderPath: string;
          try {
            resolvedFolderPath = resolveExistingRealPath(folderPath);
          } catch {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: 'folderPath does not exist.' }));
            return;
          }

          if (!isPathInsideRoot(resolvedFolderPath, WORKSPACE_ROOT)) {
            res.statusCode = 403;
            res.end(JSON.stringify({ error: 'folderPath must be within workspace root.' }));
            return;
          }

          let folderStats: fs.Stats;
          try {
            folderStats = fs.statSync(resolvedFolderPath);
          } catch {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: 'folderPath does not exist.' }));
            return;
          }
          if (!folderStats.isDirectory()) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'folderPath must point to a directory.' }));
            return;
          }

          const assets = collectAssetFiles(resolvedFolderPath, WORKSPACE_ROOT);
          servedAssets.clear();
          for (const asset of assets) {
            servedAssets.add(asset);
          }
          res.statusCode = 200;
          res.end(
            JSON.stringify({
              folderPath: normalizePath(resolvedFolderPath),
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
