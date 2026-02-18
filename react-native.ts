export let useAssetsViewer: typeof import('./src/react-native/useAssetsViewer').useAssetsViewer;

const isWeb =
  typeof window !== 'undefined' && window.navigator.product !== 'ReactNative';
const isDev = process.env.NODE_ENV !== 'production';
const isServer = typeof window === 'undefined';

if (isDev && !isWeb && !isServer) {
  useAssetsViewer = require('./src/react-native/useAssetsViewer').useAssetsViewer;
} else {
  useAssetsViewer = () => null;
}
