// Extends app.json with values that come from environment variables (app.json can't read env).
// Google Maps keys: Google Cloud Console → enable "Maps SDK for Android" + "Maps SDK for iOS" → create keys
// restricted to package/bundle id `app.kafio`. Mobile map display is free (no per-load charge).
// Put them in .env.local:  GOOGLE_MAPS_ANDROID_KEY=...  GOOGLE_MAPS_IOS_KEY=...
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const androidKey = process.env.GOOGLE_MAPS_ANDROID_KEY;
  const iosKey = process.env.GOOGLE_MAPS_IOS_KEY;
  return {
    ...(config as ExpoConfig),
    plugins: [
      ...(config.plugins ?? []),
      ['expo-image-picker', { photosPermission: 'Kafio needs access to your photos so you can add pictures to your cafe reviews.' }],
      ['react-native-maps', { ...(androidKey && { androidGoogleMapsApiKey: androidKey }), ...(iosKey && { iosGoogleMapsApiKey: iosKey }) }],
    ],
    extra: {
      ...config.extra,
      googleMapsIos: Boolean(iosKey),
    },
  };
};
