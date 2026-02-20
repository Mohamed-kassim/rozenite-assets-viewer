# rozenite-assets-viewer

A Rozenite plugin that lets you browse image, animation, and video files from your project directly in React Native DevTools.

## Features

- Scan one or more asset folders from your workspace
- Preview common image, video, Lottie (`.json`, `.lottie`), and Rive (`.riv`) files
- Refresh assets on demand from your app runtime
- Keep access scoped to files scanned by the plugin

## Demo



https://github.com/user-attachments/assets/2873b8a2-ff2c-4f29-a0de-521a8a60ec4f



## Installation

```bash
npm install rozenite-assets-viewer
```

## Quick Start

### 1. Add the Metro enhancer

Use `withRozenite` and compose `withRozeniteAssetsViewer` inside `enhanceMetroConfig`.

```js
// metro.config.js
const { withRozenite } = require('@rozenite/metro');
const { withRozeniteAssetsViewer } = require('rozenite-assets-viewer/metro');

module.exports = withRozenite(
  withSentryConfig(
    wrapWithReanimatedMetroConfig(mergeConfig(defaultConfig, config))
  ),
  {
    enabled: process.env.WITH_ROZENITE === 'true',
    enhanceMetroConfig: (configuration) => withRozeniteAssetsViewer(configuration),
  }
);
```

If you need multiple Rozenite Metro plugins, chain them inside `enhanceMetroConfig`:

```js
// metro.config.js
const { withRozenite } = require('@rozenite/metro');
const { withRozeniteAssetsViewer } = require('rozenite-assets-viewer/metro');
const {
  withRozeniteRequireProfiler,
} = require('@rozenite/require-profiler-plugin/metro');

module.exports = withRozenite(baseMetroConfig, {
  enabled: process.env.WITH_ROZENITE === 'true',
  enhanceMetroConfig: (configuration) =>
    withRozeniteRequireProfiler(withRozeniteAssetsViewer(configuration)),
});
```

### 2. Register folders in your app

Call `useAssetsViewer` in development with the folders you want to inspect.

```tsx
import { useAssetsViewer } from 'rozenite-assets-viewer';

function App() {
  useAssetsViewer({
    folderPaths: ['src/assets'],
  });

 }
```

You can pass absolute and relative paths too in `folderPaths`.

```tsx
import { useAssetsViewer } from 'rozenite-assets-viewer';

function App() {
  useAssetsViewer({
    folderPaths: [
      '../../apps/mobile/src/assets',
      '/Users/you/monorepo/packages/shared-assets/icons',
    ],
  });

  return null;
}
```

Team setup with env-based workspace root:

```tsx
import { useAssetsViewer } from 'rozenite-assets-viewer';

const workspaceRoot = process.env.WORKSPACE_ROOT;

function App() {
  useAssetsViewer({
    folderPaths: [
      `${workspaceRoot}/apps/mobile/src/assets`,
      `${workspaceRoot}/packages/shared-assets/icons`,
    ],
  });

}
```

Example `.env`:

```bash
WORKSPACE_ROOT=/Users/you/repo
```

### 3. Open the Assets panel

Start Metro, open React Native DevTools, and go to the **Assets** panel.

## API

### `useAssetsViewer(options)`

```ts
type UseAssetsViewerOptions = {
  folderPaths: string[];
};
```

- `folderPaths`: list of folders to scan (required)

## Support

If this package helps your workflow, please star the repo: https://github.com/CodeByRahulSaini/rozenite-assets-viewer.git


## License

MIT
