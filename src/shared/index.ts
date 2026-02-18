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
] as const;

export type SupportedAssetExtension = (typeof SUPPORTED_ASSET_EXTENSIONS)[number];

export type AssetsViewerEventMap = {
  'set-folder-path': {
    folderPath: string;
  };
  'refresh-assets': {
    requestedAt: number;
  };
  'panel-ready': Record<string, never>;
};
