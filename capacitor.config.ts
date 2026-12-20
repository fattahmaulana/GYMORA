import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gymora.app',
  appName: 'GYMORA',
  webDir: 'dist',
  backgroundColor: '#0b0c0e',
  android: { allowMixedContent: false },
  plugins: {
    // Edge-to-edge with --safe-area-inset-* CSS variables injected into the WebView.
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover', style: 'DARK' },
    LocalNotifications: { iconColor: '#C6F432' },
  },
};

export default config;
