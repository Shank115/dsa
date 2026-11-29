import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CafeCard } from '@/components/cafe-card';
import { CafeMap, canTestGoogleOnIos } from '@/components/cafe-map';
import { Chip, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useRanked } from '@/hooks/use-ranked';
import { useTheme } from '@/hooks/use-theme';
import { useStore } from '@/state/app-store';

const RADII = [1, 3, 5];

export default function MapScreen() {
  const t = useTheme();
  const { location, reviewsByCafe } = useStore();
  const [radius, setRadius] = useState(3);
  const ranked = useRanked(null, null, radius);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [forceGoogle, setForceGoogle] = useState(false);
  const selected = ranked.find((s) => s.cafe.id === selectedId);

  return (
    <View style={{ flex: 1 }}>
      <CafeMap cafes={ranked.map((s) => s.cafe)} center={location} selectedId={selectedId} onSelect={setSelectedId} forceGoogle={forceGoogle} />
      <View style={styles.radius} pointerEvents="box-none">
        {RADII.map((r) => (
          <Chip key={r} small label={`${r} km`} selected={radius === r} onPress={() => setRadius(r)} />
        ))}
        {canTestGoogleOnIos && (
          <Chip small label={forceGoogle ? 'Google ✓' : 'Try Google'} selected={forceGoogle} onPress={() => setForceGoogle(!forceGoogle)} />
        )}
      </View>
      <View style={styles.bottom} pointerEvents="box-none">
        {selected ? (
          <View style={{ width: '100%', maxWidth: MaxContentWidth }}>
            <CafeCard cafe={selected.cafe} distance={selected.distance} reviews={reviewsByCafe.get(selected.cafe.id) ?? []} />
          </View>
        ) : (
          <View style={[styles.hint, { backgroundColor: t.card, borderColor: t.border }]}>
            <Txt variant="small">{ranked.length} cafes · tap a dot to see details</Txt>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  radius: { position: 'absolute', top: Spacing.three, right: Spacing.three, flexDirection: 'row', gap: Spacing.two, zIndex: 1000 },
  bottom: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: Spacing.three,
    alignItems: 'center',
    zIndex: 1000,
  },
  hint: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
});
