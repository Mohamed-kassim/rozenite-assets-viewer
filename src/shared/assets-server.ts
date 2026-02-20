import fs from 'node:fs';
import path from 'node:path';
import { SUPPORTED_ASSET_EXTENSIONS } from './index';

export const SUPPORTED_EXTENSIONS = new Set(
  SUPPORTED_ASSET_EXTENSIONS.map((extension) => `.${extension}`),
);

export const CONTENT_TYPES: Record<string, string> = {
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

export const normalizePath = (filePath: string) => filePath.split(path.sep).join('/');

const pathExists = (candidatePath: string) => {
  try {
    fs.accessSync(candidatePath);
    return true;
  } catch {
    return false;
  }
};

const findWorkspaceRoot = (startDir: string) => {
  let current = path.resolve(startDir);
  while (true) {
    if (pathExists(path.join(current, '.git'))) {
      return current;
    }

    const parent = path.dirname(current);
    if (parent === current) {
      return path.resolve(startDir);
    }
    current = parent;
  }
};

export const WORKSPACE_ROOT = normalizePath(findWorkspaceRoot(process.cwd()));

export const resolveFolderPath = (folderPath: string, basePath: string) => {
  if (path.isAbsolute(folderPath)) {
    return normalizePath(path.resolve(folderPath));
  }
  const baseDir = path.isAbsolute(basePath)
    ? basePath
    : path.resolve(process.cwd(), basePath || '.');
  return normalizePath(path.resolve(baseDir, folderPath));
};

export const isPathInsideRoot = (candidatePath: string, rootPath: string) => {
  const normalizedCandidate = path.resolve(candidatePath);
  const normalizedRoot = path.resolve(rootPath);
  const relative = path.relative(normalizedRoot, normalizedCandidate);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
};

export const resolveExistingRealPath = (candidatePath: string) => {
  const realPath = fs.realpathSync.native
    ? fs.realpathSync.native(candidatePath)
    : fs.realpathSync(candidatePath);
  return normalizePath(realPath);
};

export const collectAssetFiles = (folderPath: string, rootPath: string): string[] => {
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
      if (entry.isSymbolicLink()) {
        continue;
      }

      const absoluteEntryPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (isPathInsideRoot(absoluteEntryPath, rootPath)) {
          queue.push(absoluteEntryPath);
        }
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      const extension = path.extname(entry.name).toLowerCase();
      if (!SUPPORTED_EXTENSIONS.has(extension)) {
        continue;
      }

      if (!isPathInsideRoot(absoluteEntryPath, rootPath)) {
        continue;
      }

      output.push(normalizePath(absoluteEntryPath));
    }
  }

  output.sort((left, right) => left.localeCompare(right));
  return output;
};
