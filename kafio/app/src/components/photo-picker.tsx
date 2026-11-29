import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PickedPhoto } from '@/lib/backend';
import { tapHaptic } from '@/lib/haptics';

import { Txt } from './ui';

export const MAX_PHOTOS = 3;

export function PhotoPicker({ photos, onChange }: { photos: PickedPhoto[]; onChange: (p: PickedPhoto[]) => void }) {
  const t = useTheme();
  const left = MAX_PHOTOS - photos.length;

  const pick = async () => {
    tapHaptic();
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: left,
      quality: 0.6,
    });
    if (res.canceled || !res.assets) return;
    const picked = res.assets.slice(0, left).map((a) => ({ uri: a.uri, mimeType: a.mimeType, file: a.file ?? null }));
    onChange([...photos, ...picked]);
  };

  return (
    <View style={styles.row}>
      {photos.map((p, i) => (
        <View key={p.uri + i}>
          <Image source={{ uri: p.uri }} style={[styles.thumb, { backgroundColor: t.backgroundElement }]} contentFit="cover" />
          <Pressable
            onPress={() => onChange(photos.filter((_, j) => j !== i))}
            style={[styles.remove, { backgroundColor: t.text }]}
            accessibilityLabel="Remove photo"
            hitSlop={8}>
            <Ionicons name="close" size={14} color={t.background} />
          </Pressable>
        </View>
      ))}
      {left > 0 && (
        <Pressable
          onPress={pick}
          accessibilityRole="button"
          style={({ pressed }) => [styles.thumb, styles.add, { borderColor: t.border, backgroundColor: t.card, opacity: pressed ? 0.7 : 1 }]}>
          <Ionicons name="camera-outline" size={26} color={t.primary} />
          <Txt variant="small" color="secondary">
            Add photo
          </Txt>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  thumb: { width: 96, height: 96, borderRadius: Radius.md },
  add: { borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 2 },
  remove: { position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
