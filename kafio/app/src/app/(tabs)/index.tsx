import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DoodleBackground } from '@/components/doodle-background';
import { CafeCard } from '@/components/cafe-card';
import { Banner, Button, Chip, ChipRow, Txt } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useDiscover } from '@/hooks/use-ranked';
import { useTheme } from '@/hooks/use-theme';
import { isDemoMode } from '@/lib/backend';
import { CATEGORIES, MOODS, PICKABLE_CATEGORIES, type Mood } from '@/lib/catalog';
import { surprise } from '@/lib/recommend';
import type { Vibe } from '@/lib/types';
import { useStore } from '@/state/app-store';

const RADII = [1, 3, 5, 10];
const VIBES: { value: Vibe; label: string }[] = [
  { value: 'any', label: 'Any' },
  { value: 'quiet', label: '🔇 Quiet corner' },
  { value: 'moderate', label: '🙂 In between' },
  { value: 'lively', label: '🎉 Buzzing crowd' },
];
const PAGE = 30;

export default function DiscoverScreen() {
  const t = useTheme();
  const { ready, prefs, location, locationStatus, locate, reviewsByCafe, reviewsError } = useStore();
  const [mood, setMood] = useState<Mood | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [radius, setRadius] = useState(3);
  const [vibe, setVibe] = useState<Vibe>('any');
  const [limit, setLimit] = useState(PAGE);
  const { list: ranked, matched, matchedRadius, widened } = useDiscover(mood, category, radius, vibe);

  if (!prefs.onboarded) return <Redirect href="/onboarding" />;

  const onSurprise = () => {
    const pick = surprise(ranked);
    if (pick) router.push({ pathname: '/cafe/[id]', params: { id: pick.cafe.id, surprise: '1' } });
  };

  const header = (
    <View style={styles.header}>
      <Pressable onPress={() => router.push('/area')} style={[styles.locationPill, { backgroundColor: t.backgroundElement }]}>
        <Ionicons name={location.source === 'gps' ? 'navigate' : 'location'} size={16} color={t.primary} />
        <Txt variant="small" style={{ fontWeight: '700' }} numberOfLines={1}>
          {location.label}
        </Txt>
        <Ionicons name="chevron-down" size={14} color={t.textSecondary} />
      </Pressable>

      {location.source !== 'gps' && (
        <Banner>
          {locationStatus === 'denied'
            ? 'Location is off. You can still pick an area above.'
            : locationStatus === 'outside'
              ? "Looks like you're outside Bangalore — showing the area you picked instead."
              : 'Want cafes closest to you? Kafio uses your location only while the app is open.'}
        </Banner>
      )}
      {location.source !== 'gps' && locationStatus !== 'denied' && locationStatus !== 'outside' && (
        <Button title="Use my location" icon="navigate" variant="secondary" onPress={locate} loading={locationStatus === 'locating'} />
      )}

      {isDemoMode && <Banner tone="warn">Demo mode: reviews are saved only on this device (server not connected yet).</Banner>}
      {reviewsError && <Banner tone="warn">Couldn’t load reviews: {reviewsError}</Banner>}

      <Txt variant="title">{prefs.name ? `Hi ${prefs.name.split(' ')[0]} 👋` : 'Hi there 👋'}</Txt>
      <Txt variant="heading">What are you in the mood for?</Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
        {MOODS.map((m) => (
          <Chip
            key={m.key}
            label={`${m.emoji} ${m.label}`}
            selected={mood?.key === m.key}
            onPress={() => {
              setMood(mood?.key === m.key ? null : m);
              setLimit(PAGE);
            }}
          />
        ))}
      </ScrollView>

      <Button title="Surprise me!" icon="shuffle" onPress={onSurprise} disabled={!ranked.length} />

      <Txt variant="label">
        Distance
      </Txt>
      <ChipRow>
        {RADII.map((r) => (
          <Chip key={r} small label={`${r} km`} selected={radius === r} onPress={() => setRadius(r)} />
        ))}
      </ChipRow>

      <Txt variant="label">
        Quiet corner or buzzing crowd?
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
        {VIBES.map((v) => (
          <Chip key={v.value} small label={v.label} selected={vibe === v.value} onPress={() => setVibe(v.value)} />
        ))}
      </ScrollView>
      {vibe !== 'any' && (
        <Txt variant="small" color="secondary">
          Based on what visitors report. Cafes without reports yet still show, lower down.
        </Txt>
      )}

      <Txt variant="label">
        Type of cafe
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
        <Chip small label="All" selected={!category} onPress={() => setCategory(null)} />
        {PICKABLE_CATEGORIES.map((c) => (
          <Chip
            key={c}
            small
            label={`${CATEGORIES[c].emoji} ${CATEGORIES[c].label}`}
            selected={category === c}
            onPress={() => setCategory(category === c ? null : c)}
          />
        ))}
      </ScrollView>

      <Txt variant="small" color="secondary">
        {mood && matched > 0 && widened
          ? `No ${mood.label.toLowerCase()} cafes within ${radius} km — showing the ${matched} nearest (up to ${matchedRadius} km), then other cafes nearby`
          : mood && matched > 0
          ? `${matched} matching cafe${matched > 1 ? 's' : ''} within ${matchedRadius} km (nearest first), then other cafes nearby`
          : mood && mood.categories.length > 0 && !['coffee', 'friends', 'date'].includes(mood.key)
            ? `No ${mood.label.toLowerCase()} cafes found within ${matchedRadius} km yet — showing other cafes. Know one? Add it below.`
            : `${ranked.length} cafes within ${radius} km${mood ? ` · best for “${mood.label}” first` : ' · ranked for you'}`}
      </Txt>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <DoodleBackground />
      <FlatList
        style={{ backgroundColor: 'transparent' }}
        data={ranked.slice(0, limit)}
        keyExtractor={(s) => s.cafe.id}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <CafeCard cafe={item.cafe} distance={item.distance} reviews={reviewsByCafe.get(item.cafe.id) ?? []} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.two }} />}
        onEndReached={() => setLimit((l) => Math.min(l + PAGE, ranked.length))}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          !ready ? (
            <ActivityIndicator style={{ marginTop: Spacing.five }} />
          ) : (
            <View style={{ gap: Spacing.two, paddingVertical: Spacing.four }}>
              <Txt>No cafes found here yet. Try a bigger distance or another type.</Txt>
              <Button title="Know a cafe we're missing? Add it" variant="secondary" onPress={() => router.push('/add-cafe')} />
            </View>
          )
        }
        ListFooterComponent={
          ranked.length > 0 ? (
            <View style={{ paddingVertical: Spacing.four, gap: Spacing.two }}>
              <Button title="Know a cafe we're missing? Add it" variant="ghost" icon="add-circle-outline" onPress={() => router.push('/add-cafe')} />
              <Txt variant="small" color="secondary" style={{ textAlign: 'center' }}>
                Cafe data © OpenStreetMap contributors · © Overture Maps Foundation
              </Txt>
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { gap: Spacing.three, marginBottom: Spacing.three },
  hScroll: { gap: Spacing.two, paddingRight: Spacing.three },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    maxWidth: '100%',
  },
});
