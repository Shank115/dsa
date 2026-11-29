// Native map — Google Maps on Android and iPhone (D22).
// • Android: always Google Maps (Expo Go works without a key; store builds need GOOGLE_MAPS_ANDROID_KEY).
// • iPhone: Google Maps once the app is built with GOOGLE_MAPS_IOS_KEY (see app.config.ts).
//   In Expo Go on iPhone the Google SDK isn't available, so it falls back to Apple Maps.
// Web uses Leaflet instead (cafe-map.web.tsx).
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { useTheme } from '@/hooks/use-theme';
import type { Cafe, LatLon } from '@/lib/types';

export type CafeMapProps = {
  cafes: Cafe[];
  center: LatLon;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** dev-only: force Google Maps on iPhone in Expo Go to test whether it's supported there */
  forceGoogle?: boolean;
};

const DELTA = 0.035; // ~3–4 km across
const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const iosHasGoogle = Boolean(Constants.expoConfig?.extra?.googleMapsIos);
const defaultGoogle = Platform.OS === 'android' || (Platform.OS === 'ios' && iosHasGoogle && !inExpoGo);
export const canTestGoogleOnIos = __DEV__ && Platform.OS === 'ios' && !defaultGoogle;

export function CafeMap({ cafes, center, selectedId, onSelect, forceGoogle }: CafeMapProps) {
  const useGoogle = defaultGoogle || Boolean(forceGoogle);
  const t = useTheme();
  const map = useRef<MapView>(null);

  useEffect(() => {
    map.current?.animateToRegion(
      { latitude: center.lat, longitude: center.lon, latitudeDelta: DELTA, longitudeDelta: DELTA },
      400,
    );
  }, [center.lat, center.lon]);

  return (
    <MapView
      key={useGoogle ? 'google' : 'default'}
      ref={map}
      provider={useGoogle ? PROVIDER_GOOGLE : undefined}
      style={StyleSheet.absoluteFill}
      initialRegion={{ latitude: center.lat, longitude: center.lon, latitudeDelta: DELTA, longitudeDelta: DELTA }}
      showsPointsOfInterests={false}
      toolbarEnabled={false}>
      <Marker coordinate={{ latitude: center.lat, longitude: center.lon }} pinColor="#2F6FED" title="You / selected area" tracksViewChanges={false} />
      {cafes.map((c) => (
        <Marker
          key={c.id}
          coordinate={{ latitude: c.lat, longitude: c.lon }}
          pinColor={c.id === selectedId ? t.accent : t.primary}
          title={c.name}
          tracksViewChanges={false}
          onPress={() => onSelect(c.id)}
        />
      ))}
    </MapView>
  );
}
