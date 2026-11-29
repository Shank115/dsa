import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { DoodleBackground } from '@/components/doodle-background';
import { CafeCard } from '@/components/cafe-card';
import { Chip, ChipRow, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { distanceKm } from '@/lib/geo';
import type { SavedStatus } from '@/lib/types';
import { CAFES_BY_ID, useStore } from '@/state/app-store';

export default function SavedScreen() {
  const { saved, location, reviewsByCafe } = useStore();
  const [tab, setTab] = useState<SavedStatus>('want_to_go');
  const ids = Object.keys(saved).filter((id) => saved[id] === tab && CAFES_BY_ID.has(id));
  const counts = {
    want_to_go: Object.values(saved).filter((s) => s === 'want_to_go').length,
    visited: Object.values(saved).filter((s) => s === 'visited').length,
  };

  return (
    <View style={{ flex: 1 }}>
      <DoodleBackground />
      <FlatList
        style={{ backgroundColor: 'transparent' }}
        data={ids}
        keyExtractor={(id) => id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={{ gap: Spacing.three, marginBottom: Spacing.three }}>
            <Txt variant="title">Your cafe bucket list</Txt>
            <ChipRow>
              <Chip label={`⭐ Want to go (${counts.want_to_go})`} selected={tab === 'want_to_go'} onPress={() => setTab('want_to_go')} />
              <Chip label={`✅ Visited (${counts.visited})`} selected={tab === 'visited'} onPress={() => setTab('visited')} />
            </ChipRow>
          </View>
        }
        renderItem={({ item }) => {
          const cafe = CAFES_BY_ID.get(item)!;
          return <CafeCard cafe={cafe} distance={distanceKm(location, cafe)} reviews={reviewsByCafe.get(cafe.id) ?? []} />;
        }}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.two }} />}
        ListEmptyComponent={
          <Txt color="secondary">
            {tab === 'want_to_go'
              ? 'Nothing saved yet. Tap “Want to go” on any cafe to add it here.'
              : 'Cafes you review or mark as visited show up here.'}
          </Txt>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
});
