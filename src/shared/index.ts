export const ASSETS_VIEWER_PLUGIN_ID = 'rozenite-assets-viewer';

export const SUPPORTED_ASSET_EXTENSIONS = [
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'svg',
  'bmp',
  'heic',
  'heif',
  'avif',
  'mp4',
  'webm',
  'mov',
  'm4v',
  'avi',
  'mkv',
  'json',
  'lottie',
  'riv',
] as const;

export type SupportedAssetExtension = (typeof SUPPORTED_ASSET_EXTENSIONS)[number];

export type AssetsViewerEventMap = {
  'set-folder-paths': {
    folderPaths: string[];
    basePath?: string;
  };
  'refresh-assets': {
    requestedAt: number;
  };
  'panel-ready': Record<string, never>;
};
