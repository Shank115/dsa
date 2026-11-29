import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Banner, Button, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AREAS } from '@/lib/geo';
import { useStore } from '@/state/app-store';

export default function AreaPicker() {
  const t = useTheme();
  const { location, setArea, locate, locationStatus } = useStore();

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Button
        title={locationStatus === 'locating' ? 'Locating…' : 'Use my current location'}
        icon="navigate"
        loading={locationStatus === 'locating'}
        onPress={async () => {
          if ((await locate()) === 'ok') router.back();
        }}
      />
      {locationStatus === 'denied' && <Banner>Location permission is off. You can turn it on in your browser/phone settings, or pick an area below.</Banner>}
      {locationStatus === 'outside' && <Banner>You seem to be outside Bangalore. Pick an area below.</Banner>}
      <Txt variant="label">
        Or pick an area
      </Txt>
      {AREAS.map((a) => {
        const selected = location.source === 'area' && location.label === a.label;
        return (
          <Pressable
            key={a.label}
            onPress={() => {
              setArea({ ...a, source: 'area' });
              router.back();
            }}
            style={({ pressed }) => [styles.row, { borderColor: t.border }, pressed && { opacity: 0.7 }]}>
            <Ionicons name="location-outline" size={18} color={t.primary} />
            <Txt style={{ flex: 1 }}>{a.label}</Txt>
            {selected && <Ionicons name="checkmark" size={18} color={t.primary} />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.three, gap: Spacing.two, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 14, borderBottomWidth: 1 },
});
