import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import lottie, { AnimationItem } from 'lottie-web';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { useRive } from '@rive-app/react-canvas';
import { useRozeniteDevToolsClient } from '@rozenite/plugin-bridge';
import { ASSETS_VIEWER_PLUGIN_ID, AssetsViewerEventMap } from './shared';
import { Badge } from './ui/components/Badge';
import { Button } from './ui/components/Button';
import { Input } from './ui/components/Input';
import { ScrollArea } from './ui/components/ScrollArea';
import { cn } from './ui/utils/cn';
import './ui/globals.css';

// ---------------------------------------------------------------------------
// Inline SVG icons (avoids external dependency)
// ---------------------------------------------------------------------------

const IconSearch = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const IconX = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconImageOff = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <line x1="2" y1="2" x2="22" y2="22" />
    <path d="M10.41 10.41a2 2 0 1 1-2.83-2.83" />
    <line x1="13.5" y1="13.5" x2="6" y2="21" />
    <line x1="18" y1="12" x2="21" y2="15" />
    <path d="M3.59 3.59A1.99 1.99 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.42-.58" />
    <path d="M21 15V5a2 2 0 0 0-2-2H9" />
  </svg>
);

const IconFolder = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

const IconRefresh = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <polyline points="23 4 23 10 17 10" />
    <polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

const IconCopy = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const IconCheck = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconImage = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="36"
    height="36"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

const IconPlay = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M8 5v14l11-7z" />
  </svg>
);

const IconAnimation = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M3 12h6l3-9 3 18 3-9h3" />
  </svg>
);

const IconChevronDown = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const IconPlugin = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ScanResponse = {
  folderPath: string;
  assets: string[];
};

type AssetItem = {
  folderPath: string;
  path: string;
  fileName: string;
  extension: string;
  category: AssetCategory;
};

type AssetCategory = 'image' | 'svg' | 'video' | 'animation';

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

const filePathToProxyUrl = (filePath: string) =>
  `/__rozenite_assets_viewer/file?path=${encodeURIComponent(filePath)}`;

const ALL_FOLDERS_FILTER = '__all_folders__';
const ALL_CATEGORIES_FILTER = '__all_categories__';
const MIN_PREVIEW_ZOOM = 0.5;
const MAX_PREVIEW_ZOOM = 5;
const PREVIEW_ZOOM_STEP = 0.25;

const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'm4v', 'avi', 'mkv']);
const ANIMATION_EXTENSIONS = new Set(['json', 'lottie', 'riv']);

const CATEGORY_LABELS: Record<AssetCategory, string> = {
  image: 'Images',
  svg: 'SVGs',
  video: 'Videos',
  animation: 'Animations',
};

const getAssetCategory = (extension: string): AssetCategory => {
  if (extension === 'svg') return 'svg';
  if (VIDEO_EXTENSIONS.has(extension)) return 'video';
  if (ANIMATION_EXTENSIONS.has(extension)) return 'animation';
  return 'image';
};

// Show the shortest suffix of `folderPath` that uniquely identifies it among
// `allFolderPaths`. Strips the longest path prefix shared with every other
// folder, falling back to the basename when there's only one folder.
//
// Example: ['/repo/src/assets', '/repo/assets'] → ['src/assets', 'assets']
// (Without this, both pills would label as 'assets' — indistinguishable.)
const shortestUniqueFolderLabel = (
  folderPath: string,
  allFolderPaths: string[],
): string => {
  if (allFolderPaths.length < 2) {
    return folderPath.split('/').pop() || folderPath;
  }
  const segments = folderPath.split('/');
  let prefixLen = 0;
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (allFolderPaths.every((p) => p.split('/')[i] === seg)) {
      prefixLen = i + 1;
    } else {
      break;
    }
  }
  const suffix = segments.slice(prefixLen).join('/');
  return suffix || folderPath.split('/').pop() || folderPath;
};

const normalizeFolderPaths = (folderPaths: string[]) =>
  Array.from(
    new Set(
      folderPaths
        .map((folderPath) => folderPath.trim().replace(/\\/g, '/'))
        .filter((folderPath) => folderPath.length > 0),
    ),
  );

const areFolderPathListsEqual = (left: string[], right: string[]) => {
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) {
    if (left[i] !== right[i]) return false;
  }
  return true;
};

const parseAssetItem = (assetPath: string, folderPath: string): AssetItem => {
  const normalized = assetPath.replace(/\\/g, '/');
  const fileName = normalized.split('/').pop() ?? assetPath;
  const extension = fileName.includes('.')
    ? (fileName.split('.').pop()?.toLowerCase() ?? 'unknown')
    : 'unknown';
  return {
    folderPath,
    path: assetPath,
    fileName,
    extension,
    category: getAssetCategory(extension),
  };
};

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border/80 bg-card/80 text-muted-foreground/70 shadow-sm">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function LottieJsonPreview({
  src,
  onError,
  zoom,
  offset,
}: {
  src: string;
  onError: () => void;
  zoom: number;
  offset: { x: number; y: number };
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animationRef = useRef<AnimationItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;

    animationRef.current = lottie.loadAnimation({
      container: containerRef.current,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      path: src,
    });

    animationRef.current.addEventListener('data_failed', onError);
    animationRef.current.addEventListener('error', onError);

    return () => {
      if (animationRef.current) {
        animationRef.current.removeEventListener('data_failed', onError);
        animationRef.current.removeEventListener('error', onError);
        animationRef.current.destroy();
      }
    };
  }, [onError, src]);

  const togglePlayback = () => {
    if (!animationRef.current) return;
    if (isPlaying) {
      animationRef.current.pause();
      setIsPlaying(false);
      return;
    }
    animationRef.current.play();
    setIsPlaying(true);
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="flex h-full items-center justify-center overflow-hidden">
        <div
          className="h-full w-full origin-center"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          }}
        >
          <div ref={containerRef} className="h-full w-full" />
        </div>
      </div>
      <div
        data-preview-controls="true"
        className="absolute bottom-2 right-2 z-10 rounded-md border border-border/80 bg-background/80 p-1 backdrop-blur-sm"
      >
        <Button variant="outline" size="sm" className="h-6 px-2 text-[11px]" onClick={togglePlayback}>
          {isPlaying ? 'Pause' : 'Play'}
        </Button>
      </div>
    </div>
  );
}

function DotLottiePreview({
  src,
  onError,
  zoom,
  offset,
}: {
  src: string;
  onError: () => void;
  zoom: number;
  offset: { x: number; y: number };
}) {
  const dotLottieRef = useRef<{
    play: () => void;
    pause: () => void;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  const togglePlayback = () => {
    if (!dotLottieRef.current) return;
    if (isPlaying) {
      dotLottieRef.current.pause();
      setIsPlaying(false);
      return;
    }
    dotLottieRef.current.play();
    setIsPlaying(true);
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="flex h-full items-center justify-center overflow-hidden">
        <div
          className="h-full w-full origin-center"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          }}
          onError={onError}
        >
          <DotLottieReact
            src={src}
            loop
            autoplay
            dotLottieRefCallback={(instance) => {
              dotLottieRef.current = instance as typeof dotLottieRef.current;
            }}
            className="h-full w-full"
          />
        </div>
      </div>
      <div
        data-preview-controls="true"
        className="absolute bottom-2 right-2 z-10 rounded-md border border-border/80 bg-background/80 p-1 backdrop-blur-sm"
      >
        <Button variant="outline" size="sm" className="h-6 px-2 text-[11px]" onClick={togglePlayback}>
          {isPlaying ? 'Pause' : 'Play'}
        </Button>
      </div>
    </div>
  );
}

function RivePreview({
  src,
  onError,
  zoom,
  offset,
}: {
  src: string;
  onError: () => void;
  zoom: number;
  offset: { x: number; y: number };
}) {
  const [isPlaying, setIsPlaying] = useState(true);
  const activeTrackRef = useRef<string | null>(null);
  const riveOptions = useMemo(
    () => ({
      src,
      autoplay: false,
      automaticallyHandleEvents: true,
      onLoadError: onError,
    }),
    [onError, src],
  );
  const { RiveComponent, rive } = useRive(riveOptions);

  useEffect(() => {
    if (!rive) return;

    const stateMachineNames = rive.stateMachineNames ?? [];
    const animationNames = rive.animationNames ?? [];

    const nextTrack = stateMachineNames[0] ?? animationNames[0] ?? null;
    activeTrackRef.current = nextTrack;

    if (nextTrack) {
      rive.play(nextTrack);
      setIsPlaying(true);
      return;
    }

    // Fall back to default play if track names are not exposed.
    rive.play();
    setIsPlaying(true);
  }, [rive]);

  const togglePlayback = () => {
    if (!rive) return;
    if (isPlaying) {
      rive.pause();
      setIsPlaying(false);
      return;
    }
    if (activeTrackRef.current) {
      rive.play(activeTrackRef.current);
    } else {
      rive.play();
    }
    setIsPlaying(true);
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="flex h-full items-center justify-center overflow-hidden">
        <div
          className="h-full w-full origin-center"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          }}
        >
          <RiveComponent />
        </div>
      </div>
      <div
        data-preview-controls="true"
        className="absolute bottom-2 right-2 z-10 rounded-md border border-border/80 bg-background/80 p-1 backdrop-blur-sm"
      >
        <Button variant="outline" size="sm" className="h-6 px-2 text-[11px]" onClick={togglePlayback}>
          {isPlaying ? 'Pause' : 'Play'}
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main panel
// ---------------------------------------------------------------------------

export default function AssetsViewerPanel() {
  const client = useRozeniteDevToolsClient<AssetsViewerEventMap>({
    pluginId: ASSETS_VIEWER_PLUGIN_ID,
  });

  const [folderPaths, setFolderPaths] = useState<string[]>([]);
  const [assetItems, setAssetItems] = useState<AssetItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedAssets, setFailedAssets] = useState<Record<string, boolean>>({});
  const [searchText, setSearchText] = useState('');
  const [isFiltersOpen, setIsFiltersOpen] = useState(true);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>(ALL_FOLDERS_FILTER);
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES_FILTER);
  const [selectedExtension, setSelectedExtension] = useState('all');
  const [selectedAssetPath, setSelectedAssetPath] = useState<string | null>(null);
  const [selectedPreviewError, setSelectedPreviewError] = useState<string | null>(null);
  const [previewZoom, setPreviewZoom] = useState(1);
  const [previewOffset, setPreviewOffset] = useState({ x: 0, y: 0 });
  const [isPreviewPanning, setIsPreviewPanning] = useState(false);
  const [pathCopied, setPathCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadRequestIdRef = useRef(0);
  const folderPathsRef = useRef<string[]>([]);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const pointerStartOffsetRef = useRef({ x: 0, y: 0 });
  const zoomHoldIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const zoomHoldTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadAssets = useCallback(async (folderPathsFromEvent: string[]) => {
    const requestId = ++loadRequestIdRef.current;

    if (folderPathsFromEvent.length === 0) {
      if (requestId === loadRequestIdRef.current) {
        setAssetItems([]);
      }
      return;
    }

    setIsLoading(true);
    setError(null);
    setFailedAssets({});
    try {
      const responses = await Promise.all(
        folderPathsFromEvent.map(async (folderPath) => {
          const response = await fetch(
            `/__rozenite_assets_viewer/scan?folderPath=${encodeURIComponent(folderPath)}`,
          );
          if (!response.ok) {
            let errorMessage = `Unable to scan folder (${response.status})`;
            try {
              const errorPayload = (await response.json()) as { error?: string };
              if (errorPayload.error) errorMessage = errorPayload.error;
            } catch {
              const fallback = await response.text();
              if (fallback) errorMessage = fallback;
            }
            throw new Error(`${folderPath}: ${errorMessage}`);
          }
          return response.json() as Promise<ScanResponse>;
        }),
      );

      const nextItems = responses.flatMap((payload) =>
        (payload.assets ?? []).map((assetPath) =>
          parseAssetItem(assetPath, payload.folderPath || ''),
        ),
      );
      const resolvedFolderPaths = normalizeFolderPaths(
        responses
          .map((payload) => payload.folderPath || '')
          .filter((folderPath) => folderPath.length > 0),
      );

      if (requestId !== loadRequestIdRef.current) {
        return;
      }

      folderPathsRef.current = resolvedFolderPaths;
      setFolderPaths(resolvedFolderPaths);
      setAssetItems(nextItems);
    } catch (requestError) {
      if (requestId !== loadRequestIdRef.current) {
        return;
      }
      setError(
        requestError instanceof Error ? requestError.message : 'Unexpected scan error',
      );
      setAssetItems([]);
    } finally {
      if (requestId === loadRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    folderPathsRef.current = folderPaths;
  }, [folderPaths]);

  useEffect(() => {
    if (!client) return;
    client.send('panel-ready', {});

    const folderPathSub = client.onMessage(
      'set-folder-paths',
      ({ folderPaths: nextFolderPaths }: { folderPaths: string[] }) => {
        const normalizedFolderPaths = normalizeFolderPaths(nextFolderPaths);
        if (areFolderPathListsEqual(folderPathsRef.current, normalizedFolderPaths)) return;

        folderPathsRef.current = normalizedFolderPaths;
        setFolderPaths(normalizedFolderPaths);
        setSelectedFolderFilter(ALL_FOLDERS_FILTER);
        void loadAssets(normalizedFolderPaths);
      },
    );

    const refreshSub = client.onMessage('refresh-assets', () => {
      if (folderPathsRef.current.length > 0) {
        void loadAssets(folderPathsRef.current);
      }
    });

    return () => {
      folderPathSub.remove();
      refreshSub.remove();
    };
  }, [client, loadAssets]);

  const visibleAssetItems = useMemo(
    () =>
      selectedFolderFilter === ALL_FOLDERS_FILTER
        ? assetItems
        : assetItems.filter((item) => item.folderPath === selectedFolderFilter),
    [assetItems, selectedFolderFilter],
  );

  const folderOptions = useMemo(() => {
    return folderPaths;
  }, [folderPaths]);

  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of assetItems) {
      counts[item.folderPath] = (counts[item.folderPath] ?? 0) + 1;
    }
    return counts;
  }, [assetItems]);

  const categoryCounts = useMemo(() => {
    const counts: Record<AssetCategory, number> = {
      image: 0,
      svg: 0,
      video: 0,
      animation: 0,
    };
    for (const item of visibleAssetItems) {
      counts[item.category] += 1;
    }
    return counts;
  }, [visibleAssetItems]);

  useEffect(() => {
    if (selectedFolderFilter === ALL_FOLDERS_FILTER) return;
    const stillExists = folderOptions.includes(selectedFolderFilter);
    if (!stillExists) {
      setSelectedFolderFilter(ALL_FOLDERS_FILTER);
    }
  }, [folderOptions, selectedFolderFilter]);

  const extensionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of visibleAssetItems) {
      const categoryMatch =
        selectedCategory === ALL_CATEGORIES_FILTER || item.category === selectedCategory;
      if (!categoryMatch) continue;
      counts[item.extension] = (counts[item.extension] ?? 0) + 1;
    }
    return counts;
  }, [visibleAssetItems, selectedCategory]);

  const extensionOptions = useMemo(
    () => Object.keys(extensionCounts).sort((a, b) => a.localeCompare(b)),
    [extensionCounts],
  );

  useEffect(() => {
    if (selectedExtension === 'all') return;
    if (!extensionOptions.includes(selectedExtension)) {
      setSelectedExtension('all');
    }
  }, [extensionOptions, selectedExtension]);

  useEffect(() => {
    if (selectedCategory === ALL_CATEGORIES_FILTER) return;
    if (!Object.keys(CATEGORY_LABELS).includes(selectedCategory)) {
      setSelectedCategory(ALL_CATEGORIES_FILTER);
    }
  }, [selectedCategory]);

  const filteredAssets = useMemo(() => {
    const normalizedSearch = searchText.trim().toLowerCase();
    return visibleAssetItems
      .filter((item) => {
        const categoryMatch =
          selectedCategory === ALL_CATEGORIES_FILTER || item.category === selectedCategory;
        const extMatch = selectedExtension === 'all' || item.extension === selectedExtension;
        const nameMatch =
          normalizedSearch.length === 0 ||
          item.fileName.toLowerCase().includes(normalizedSearch);
        return categoryMatch && extMatch && nameMatch;
      })
      .sort((left, right) => {
        const byName = left.fileName.localeCompare(right.fileName);
        if (byName !== 0) {
          return byName;
        }
        return left.path.localeCompare(right.path);
      });
  }, [visibleAssetItems, searchText, selectedCategory, selectedExtension]);

  useEffect(() => {
    if (!selectedAssetPath) return;
    const stillVisible = filteredAssets.some((i) => i.path === selectedAssetPath);
    if (!stillVisible) setSelectedAssetPath(null);
  }, [filteredAssets, selectedAssetPath]);

  const selectedAsset = useMemo(
    () => (selectedAssetPath ? (assetItems.find((i) => i.path === selectedAssetPath) ?? null) : null),
    [assetItems, selectedAssetPath],
  );

  useEffect(() => {
    setSelectedPreviewError(null);
    setPreviewZoom(1);
    setPreviewOffset({ x: 0, y: 0 });
    setIsPreviewPanning(false);
    pointerStartRef.current = null;
  }, [selectedAssetPath]);

  useEffect(() => {
    if (searchText.length > 0) {
      setIsSearchOpen(true);
    }
  }, [searchText]);

  useEffect(() => {
    if (!isFiltersOpen) {
      setIsSearchOpen(false);
    }
  }, [isFiltersOpen]);

  const canZoomSelectedAsset = Boolean(selectedAsset && selectedAsset.category !== 'video');
  const handleRivePreviewError = useCallback(() => {
    setSelectedPreviewError('rive-error');
  }, []);
  const handleDotLottiePreviewError = useCallback(() => {
    setSelectedPreviewError('dotlottie-error');
  }, []);
  const handleLottieJsonPreviewError = useCallback(() => {
    setSelectedPreviewError('lottie-json-error');
  }, []);

  const handleZoomReset = () => {
    setPreviewZoom(1);
    setPreviewOffset({ x: 0, y: 0 });
  };

  const clearZoomHold = () => {
    if (zoomHoldTimeoutRef.current) {
      clearTimeout(zoomHoldTimeoutRef.current);
      zoomHoldTimeoutRef.current = null;
    }
    if (zoomHoldIntervalRef.current) {
      clearInterval(zoomHoldIntervalRef.current);
      zoomHoldIntervalRef.current = null;
    }
  };

  const applyZoomStep = (direction: 'in' | 'out') => {
    if (direction === 'in') {
      setPreviewZoom((prev) => Math.min(MAX_PREVIEW_ZOOM, prev + PREVIEW_ZOOM_STEP));
      return;
    }
    setPreviewZoom((prev) => {
      const next = Math.max(MIN_PREVIEW_ZOOM, prev - PREVIEW_ZOOM_STEP);
      if (next <= 1) {
        setPreviewOffset({ x: 0, y: 0 });
      }
      return next;
    });
  };

  const startZoomHold = (direction: 'in' | 'out') => {
    clearZoomHold();
    applyZoomStep(direction);
    zoomHoldTimeoutRef.current = setTimeout(() => {
      zoomHoldIntervalRef.current = setInterval(() => {
        setPreviewZoom((prev) => {
          if (direction === 'in') {
            const next = Math.min(MAX_PREVIEW_ZOOM, prev + PREVIEW_ZOOM_STEP);
            if (next >= MAX_PREVIEW_ZOOM) clearZoomHold();
            return next;
          }

          const next = Math.max(MIN_PREVIEW_ZOOM, prev - PREVIEW_ZOOM_STEP);
          if (next <= 1) {
            setPreviewOffset({ x: 0, y: 0 });
          }
          if (next <= MIN_PREVIEW_ZOOM) clearZoomHold();
          return next;
        });
      }, 80);
    }, 280);
  };

  useEffect(() => {
    return () => {
      clearZoomHold();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handlePreviewPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!canZoomSelectedAsset || previewZoom <= 1) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-preview-controls="true"]')) return;
    if (event.button !== 0) return;
    event.preventDefault();
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    pointerStartOffsetRef.current = previewOffset;
    setIsPreviewPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePreviewPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isPreviewPanning || !pointerStartRef.current) return;
    event.preventDefault();
    const dx = event.clientX - pointerStartRef.current.x;
    const dy = event.clientY - pointerStartRef.current.y;
    setPreviewOffset({
      x: pointerStartOffsetRef.current.x + dx,
      y: pointerStartOffsetRef.current.y + dy,
    });
  };

  const handlePreviewPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerStartRef.current = null;
    setIsPreviewPanning(false);
  };

  const handlePreviewDragStart = (event: React.DragEvent<HTMLElement>) => {
    event.preventDefault();
  };

  const handleCopyPath = () => {
    if (!selectedAsset) return;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return;
    }
    void navigator.clipboard.writeText(selectedAsset.path).catch(() => undefined);
    setPathCopied(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => setPathCopied(false), 1500);
  };

  // Grid content
  const renderGrid = () => {
    if (!client) {
      return (
        <EmptyState
          icon={<IconPlugin />}
          title="Connecting…"
          description="Waiting for a connection to React Native."
        />
      );
    }
    if (folderPaths.length === 0) {
      return (
        <EmptyState
          icon={<IconFolder />}
          title="No folders configured"
          description="Call useAssetsViewer({ folderPaths: ['/abs/path'] }) in your React Native app."
        />
      );
    }
    if (isLoading) {
      return (
        <EmptyState
          icon={<IconRefresh className="animate-spin" />}
          title="Scanning…"
          description="Looking for assets in the folder."
        />
      );
    }
    if (error) {
      return (
        <EmptyState
          icon={<IconImageOff />}
          title="Scan failed"
          description={error}
        />
      );
    }
    if (assetItems.length === 0) {
      return (
        <EmptyState
          icon={<IconImage />}
          title="No assets found"
          description="No supported image, video, or animation files were found in these folders."
        />
      );
    }
    if (filteredAssets.length === 0) {
      return (
        <EmptyState
          icon={<IconSearch />}
          title="No results"
          description="No assets match your current search or extension filter."
        />
      );
    }

    return (
      <ScrollArea className="h-full">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(156px,1fr))] gap-3 p-4">
          {filteredAssets.map((asset) => {
            const failed = Boolean(failedAssets[asset.path]);
            const selected = selectedAssetPath === asset.path;
            return (
              <button
                key={asset.path}
                type="button"
                onClick={() => setSelectedAssetPath(asset.path)}
                className={cn(
                  'group w-full overflow-hidden rounded-xl border text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selected
                    ? 'border-primary/60 bg-card shadow-[0_0_0_1px_hsl(var(--primary)/0.3)]'
                    : 'border-border/80 bg-card/70 hover:border-primary/35 hover:bg-card hover:shadow-md hover:shadow-black/20',
                )}
              >
                <div className="relative border-b border-border/70">
                  <div className="checkerboard flex h-24 items-center justify-center">
                    {failed ? (
                      <div className="flex flex-col items-center gap-1.5 text-muted-foreground/60">
                        <IconImageOff />
                        <span className="text-[10px]">Preview unavailable</span>
                      </div>
                    ) : asset.category === 'video' ? (
                      <div className="relative h-full w-full overflow-hidden">
                        <video
                          src={filePathToProxyUrl(asset.path)}
                          className="h-full w-full object-cover opacity-70"
                          preload="none"
                          muted
                          onError={() =>
                            setFailedAssets((prev) => ({ ...prev, [asset.path]: true }))
                          }
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                          <div className="rounded-full bg-black/60 p-2 text-white">
                            <IconPlay className="h-3.5 w-3.5" />
                          </div>
                        </div>
                      </div>
                    ) : asset.category === 'animation' ? (
                      <div className="flex flex-col items-center gap-1.5 text-muted-foreground/80">
                        <IconAnimation className="h-5 w-5" />
                        <span className="text-[10px] uppercase tracking-wide">
                          {asset.extension === 'riv'
                            ? 'Rive'
                            : asset.extension === 'lottie'
                              ? '.lottie'
                              : 'Lottie JSON'}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={filePathToProxyUrl(asset.path)}
                        alt={asset.fileName}
                        className="max-h-full max-w-full object-contain p-2"
                        loading="lazy"
                        onError={() =>
                          setFailedAssets((prev) => ({ ...prev, [asset.path]: true }))
                        }
                      />
                    )}
                  </div>
                  {selected && (
                    <div className="absolute inset-0 ring-1 ring-inset ring-primary/50" />
                  )}
                </div>

                <div className="space-y-1 px-3 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <p
                      className="flex-1 truncate text-xs font-semibold text-foreground"
                      title={asset.fileName}
                    >
                      {asset.fileName}
                    </p>
                    <Badge
                      variant="secondary"
                      className="shrink-0 px-1.5 py-0 text-[9px] uppercase tracking-wide"
                    >
                      {asset.extension}
                    </Badge>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    );
  };

  return (
    <div
      className="dark flex h-screen flex-col bg-background text-foreground"
      style={{
        backgroundImage:
          'radial-gradient(ellipse_70%_45%_at_50%_-22%, rgba(59,130,246,0.12), transparent)',
      }}
    >

      {/* ── Top toolbar ──────────────────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border bg-card/90 px-3 py-2 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg border border-primary/25 bg-primary/15 text-primary shadow-sm">
            <IconImage className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            Assets Viewer
          </span>
        </div>

        {folderOptions.length > 0 && (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border border-border/80 bg-muted/35 px-2.5 py-1 text-[11px] text-muted-foreground">
            <IconFolder className="h-3 w-3 shrink-0 text-muted-foreground/90" />
            <span
              className="truncate font-mono"
              title={
                selectedFolderFilter === ALL_FOLDERS_FILTER
                  ? folderOptions.join('\n')
                  : selectedFolderFilter
              }
            >
              {selectedFolderFilter === ALL_FOLDERS_FILTER
                ? `${folderOptions.length} folders`
                : selectedFolderFilter}
            </span>
          </div>
        )}

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {assetItems.length > 0 && (
            <span className="rounded-md border border-border/70 bg-muted/35 px-2 py-1 text-[11px] text-muted-foreground">
              {filteredAssets.length}
              {filteredAssets.length !== assetItems.length && (
                <span className="text-muted-foreground/50"> / {assetItems.length}</span>
              )}{' '}
              assets
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0"
            title="Re-scan folders"
            disabled={folderPaths.length === 0 || isLoading}
            onClick={() => void loadAssets(folderPaths)}
          >
            <IconRefresh className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {/* ── Filter bar ───────────────────────────────────────────────── */}
      <div className="flex shrink-0 flex-col gap-2 border-b border-border bg-card/75 px-3 py-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setIsFiltersOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/80 transition-colors hover:text-foreground"
          >
            <IconChevronDown
              className={cn(
                'h-3.5 w-3.5 transition-transform',
                isFiltersOpen ? 'rotate-0' : '-rotate-90',
              )}
            />
            Filters
          </button>
          {isFiltersOpen && (
            <Button
              variant={isSearchOpen ? 'secondary' : 'outline'}
              size="sm"
              className="h-7 w-7 p-0"
              title={isSearchOpen ? 'Hide search' : 'Show search'}
              onClick={() => setIsSearchOpen((prev) => !prev)}
            >
              <IconSearch className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        {isFiltersOpen && isSearchOpen && (
          <Input
            placeholder="Search by filename…"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            startIcon={<IconSearch />}
            endIcon={
              searchText ? (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  className="flex items-center text-muted-foreground/60 transition-colors hover:text-foreground"
                >
                  <IconX />
                </button>
              ) : undefined
            }
          />
        )}

        {isFiltersOpen && folderOptions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedFolderFilter(ALL_FOLDERS_FILTER)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-all',
                selectedFolderFilter === ALL_FOLDERS_FILTER
                  ? 'border-primary/50 bg-primary/15 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]'
                  : 'border-border/80 bg-muted/35 text-muted-foreground hover:border-border hover:text-foreground',
              )}
            >
              All folders · {assetItems.length}
            </button>
            {folderOptions.map((folderPath) => (
              <button
                key={folderPath}
                type="button"
                onClick={() => setSelectedFolderFilter(folderPath)}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-all',
                  selectedFolderFilter === folderPath
                    ? 'border-primary/50 bg-primary/15 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]'
                    : 'border-border/80 bg-muted/35 text-muted-foreground hover:border-border hover:text-foreground',
                )}
                title={folderPath}
              >
                {shortestUniqueFolderLabel(folderPath, folderOptions)} · {folderCounts[folderPath] ?? 0}
              </button>
            ))}
          </div>
        )}

        {isFiltersOpen && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategory(ALL_CATEGORIES_FILTER)}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-all',
              selectedCategory === ALL_CATEGORIES_FILTER
                ? 'border-primary/50 bg-primary/15 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]'
                : 'border-border/80 bg-muted/35 text-muted-foreground hover:border-border hover:text-foreground',
            )}
          >
            All categories · {visibleAssetItems.length}
          </button>
          {(Object.keys(CATEGORY_LABELS) as AssetCategory[]).map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-all',
                selectedCategory === category
                  ? 'border-primary/50 bg-primary/15 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]'
                  : 'border-border/80 bg-muted/35 text-muted-foreground hover:border-border hover:text-foreground',
              )}
            >
              {CATEGORY_LABELS[category]} · {categoryCounts[category]}
            </button>
          ))}
        </div>
        )}

        {isFiltersOpen && extensionOptions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedExtension('all')}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-all',
                selectedExtension === 'all'
                  ? 'border-primary/50 bg-primary/15 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]'
                  : 'border-border/80 bg-muted/35 text-muted-foreground hover:border-border hover:text-foreground',
              )}
            >
              All · {Object.values(extensionCounts).reduce((acc, count) => acc + count, 0)}
            </button>
            {extensionOptions.map((ext) => (
              <button
                key={ext}
                type="button"
                onClick={() => setSelectedExtension(ext)}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-all',
                  selectedExtension === ext
                    ? 'border-primary/50 bg-primary/15 text-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.25)]'
                    : 'border-border/80 bg-muted/35 text-muted-foreground hover:border-border hover:text-foreground',
                )}
              >
                .{ext} · {extensionCounts[ext]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Main content ─────────────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1 overflow-hidden">

        {/* Grid */}
        <div
          className={cn(
            'min-w-0',
            selectedAsset ? 'w-[48%] border-r border-border bg-background/40' : 'w-full',
          )}
        >
          {renderGrid()}
        </div>

        {/* Details panel */}
        {selectedAsset && (
          <div className="flex w-[52%] min-w-[420px] flex-col overflow-hidden bg-card/70">
            {/* Details header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <Badge variant="secondary" className="shrink-0 uppercase tracking-wide text-[10px]">
                  {selectedAsset.extension}
                </Badge>
                <span
                  className="truncate text-sm font-medium text-foreground"
                  title={selectedAsset.fileName}
                >
                  {selectedAsset.fileName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAssetPath(null)}
                className="shrink-0 rounded-md p-1 text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
                title="Close"
              >
                <IconX />
              </button>
            </div>

            <ScrollArea className="flex-1">
              <div className="space-y-4 p-4">
                {/* Preview */}
                <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/25">
                  <div className="checkerboard h-[420px]">
                    {selectedPreviewError ? (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground">
                        <IconImageOff className="h-6 w-6" />
                        <p className="text-xs">Preview is unavailable for this file.</p>
                      </div>
                    ) : selectedAsset.category === 'video' ? (
                      <video
                        key={selectedAsset.path}
                        src={filePathToProxyUrl(selectedAsset.path)}
                        className="h-full w-full bg-black object-contain"
                        controls
                        preload="none"
                        onError={() => setSelectedPreviewError('video-error')}
                      />
                    ) : selectedAsset.category === 'animation' ? (
                      <div
                        className={cn(
                          'relative h-full w-full select-none overflow-hidden touch-none',
                          previewZoom > 1 ? 'cursor-grab' : 'cursor-default',
                          isPreviewPanning && 'cursor-grabbing',
                        )}
                        onPointerDown={handlePreviewPointerDown}
                        onPointerMove={handlePreviewPointerMove}
                        onPointerUp={handlePreviewPointerUp}
                        onPointerCancel={handlePreviewPointerUp}
                        onDragStart={handlePreviewDragStart}
                      >
                        {canZoomSelectedAsset && (
                          <div
                            data-preview-controls="true"
                            className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-md border border-border/80 bg-background/80 p-1 backdrop-blur-sm"
                          >
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-6 px-2 text-[11px]"
                              onPointerDown={(event) => {
                                event.preventDefault();
                                startZoomHold('out');
                              }}
                              onPointerUp={clearZoomHold}
                              onPointerLeave={clearZoomHold}
                              onPointerCancel={clearZoomHold}
                              disabled={previewZoom <= MIN_PREVIEW_ZOOM}
                            >
                              -
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-[10px]"
                              onClick={handleZoomReset}
                            >
                              {Math.round(previewZoom * 100)}%
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-6 px-2 text-[11px]"
                              onPointerDown={(event) => {
                                event.preventDefault();
                                startZoomHold('in');
                              }}
                              onPointerUp={clearZoomHold}
                              onPointerLeave={clearZoomHold}
                              onPointerCancel={clearZoomHold}
                              disabled={previewZoom >= MAX_PREVIEW_ZOOM}
                            >
                              +
                            </Button>
                          </div>
                        )}
                        {selectedAsset.extension === 'riv' ? (
                          <RivePreview
                            key={selectedAsset.path}
                            src={filePathToProxyUrl(selectedAsset.path)}
                            onError={handleRivePreviewError}
                            zoom={previewZoom}
                            offset={previewOffset}
                          />
                        ) : selectedAsset.extension === 'lottie' ? (
                          <DotLottiePreview
                            key={selectedAsset.path}
                            src={filePathToProxyUrl(selectedAsset.path)}
                            onError={handleDotLottiePreviewError}
                            zoom={previewZoom}
                            offset={previewOffset}
                          />
                        ) : (
                          <LottieJsonPreview
                            key={selectedAsset.path}
                            src={filePathToProxyUrl(selectedAsset.path)}
                            onError={handleLottieJsonPreviewError}
                            zoom={previewZoom}
                            offset={previewOffset}
                          />
                        )}
                      </div>
                    ) : (
                      <div
                        className={cn(
                          'relative flex h-full select-none items-center justify-center overflow-hidden touch-none',
                          previewZoom > 1 ? 'cursor-grab' : 'cursor-default',
                          isPreviewPanning && 'cursor-grabbing',
                        )}
                        onPointerDown={handlePreviewPointerDown}
                        onPointerMove={handlePreviewPointerMove}
                        onPointerUp={handlePreviewPointerUp}
                        onPointerCancel={handlePreviewPointerUp}
                        onDragStart={handlePreviewDragStart}
                      >
                        {canZoomSelectedAsset && (
                          <div
                            data-preview-controls="true"
                            className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-md border border-border/80 bg-background/80 p-1 backdrop-blur-sm"
                          >
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-6 px-2 text-[11px]"
                              onPointerDown={(event) => {
                                event.preventDefault();
                                startZoomHold('out');
                              }}
                              onPointerUp={clearZoomHold}
                              onPointerLeave={clearZoomHold}
                              onPointerCancel={clearZoomHold}
                              disabled={previewZoom <= MIN_PREVIEW_ZOOM}
                            >
                              -
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-[10px]"
                              onClick={handleZoomReset}
                            >
                              {Math.round(previewZoom * 100)}%
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-6 px-2 text-[11px]"
                              onPointerDown={(event) => {
                                event.preventDefault();
                                startZoomHold('in');
                              }}
                              onPointerUp={clearZoomHold}
                              onPointerLeave={clearZoomHold}
                              onPointerCancel={clearZoomHold}
                              disabled={previewZoom >= MAX_PREVIEW_ZOOM}
                            >
                              +
                            </Button>
                          </div>
                        )}
                        <img
                          key={selectedAsset.path}
                          src={filePathToProxyUrl(selectedAsset.path)}
                          alt={selectedAsset.fileName}
                          className="max-h-full max-w-full object-contain p-3"
                          loading="lazy"
                          draggable={false}
                          style={{
                            transform: `translate(${previewOffset.x}px, ${previewOffset.y}px) scale(${previewZoom})`,
                            userSelect: 'none',
                            WebkitUserDrag: 'none',
                          }}
                          onError={() => setSelectedPreviewError('image-error')}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Metadata */}
                <div className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border/80 bg-background/40 shadow-sm">
                  <MetaRow label="Filename" value={selectedAsset.fileName} />
                  <div className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground/70">
                        Full path
                      </p>
                      <p
                        className="break-all font-mono text-xs leading-relaxed text-foreground/85"
                        title={selectedAsset.path}
                      >
                        {selectedAsset.path}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPath}
                      title="Copy path"
                      className={cn(
                        'mt-5 shrink-0 rounded-md p-1.5 transition-all',
                        pathCopied
                          ? 'bg-green-500/15 text-green-400'
                          : 'text-muted-foreground/60 hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {pathCopied ? <IconCheck /> : <IconCopy />}
                    </button>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Placeholder when nothing selected */}
        {!selectedAsset && assetItems.length > 0 && (
          <div className="hidden w-0" />
        )}
      </div>
    </div>
  );
}

function MetaRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="px-3.5 py-2.5">
      <p className="mb-0.5 text-[10px] uppercase tracking-wider text-muted-foreground/70">
        {label}
      </p>
      <p className={cn('text-xs text-foreground/90', mono && 'font-mono')}>
        {value}
      </p>
    </div>
  );
}
