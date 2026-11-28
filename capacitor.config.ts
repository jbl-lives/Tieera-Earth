/**
 * Capacitor configuration for wrapping Tierra Meditation into a native Android APK.
 * Ready to use once `@capacitor/core`, `@capacitor/cli`, and `@capacitor/android`
 * are installed locally (e.g., in Antigravity).
 */
const config = {
  appId: 'com.tierra.meditation',
  appName: 'Tierra Meditation',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#FAF6F2',
    allowMixedContent: false,
  },
};

export default config;
