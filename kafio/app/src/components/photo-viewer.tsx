// Full-screen photo viewer: tap a photo to open, swipe left/right between photos, ✕ to close.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamily } from '@/constants/theme';

export type PhotoSource = string | number;

// remote/local URI strings need { uri }; bundled images (number on native, asset object on web) pass through
export const photoSrc = (p: PhotoSource) => (typeof p === 'string' ? { uri: p } : p);

export function PhotoViewer({
  photos,
  index,
  onClose,
}: {
  photos: PhotoSource[];
  index: number | null; // null = closed
  onClose: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(0);
  const open = index !== null;

  return (
    <Modal visible={open} animationType="fade" onRequestClose={onClose} onShow={() => setCurrent(index ?? 0)} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.backdrop}>
        {open && (
          <FlatList
            data={photos}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={index}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            keyExtractor={(p, i) => String(p) + i}
            onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
            onScroll={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
            scrollEventThrottle={64}
            renderItem={({ item }) => (
              <Image source={photoSrc(item)} style={{ width, height }} contentFit="contain" transition={150} />
            )}
          />
        )}
        <View style={[styles.topBar, { top: insets.top + 8 }]} pointerEvents="box-none">
          <Text style={styles.counter}>{photos.length > 1 ? `${current + 1} / ${photos.length}` : ''}</Text>
          <Pressable onPress={onClose} hitSlop={12} role="button" aria-label="Close photo" style={styles.close}>
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000' },
  topBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  counter: { color: '#fff', fontSize: 15, fontFamily: FontFamily.semibold },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
});
