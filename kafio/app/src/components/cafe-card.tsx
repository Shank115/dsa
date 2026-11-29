import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORIES } from '@/lib/catalog';
import { formatDistance } from '@/lib/geo';
import { isHiddenGem, personalityTags, statsFor } from '@/lib/tags';
import type { Cafe, Review } from '@/lib/types';
import { useStore } from '@/state/app-store';

import { Card, Stars, Txt } from './ui';

export function CafeCard({ cafe, distance, reviews }: { cafe: Cafe; distance?: number; reviews: Review[] }) {
  const t = useTheme();
  const { saved } = useStore();
  const s = statsFor(reviews);
  const tags = personalityTags(reviews).slice(0, 2);
  const gem = isHiddenGem(reviews);
  const cats = cafe.categories.slice(0, 3);

  const lead = CATEGORIES[cats[0]]?.emoji ?? '☕';
  const meta = [cafe.area, distance !== undefined ? formatDistance(distance) : null].filter(Boolean).join(' · ');

  return (
    <Card onPress={() => router.push({ pathname: '/cafe/[id]', params: { id: cafe.id } })} style={styles.card}>
      <View style={[styles.row, { gap: Spacing.three, alignItems: 'flex-start' }]}>
        <View style={[styles.tile, { backgroundColor: t.primarySoft }]}>
          <Txt style={{ fontSize: 26, lineHeight: 32 }}>{lead}</Txt>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={styles.row}>
            <Txt variant="heading" numberOfLines={1} style={{ flex: 1 }}>
              {cafe.name}
            </Txt>
            {saved[cafe.id] && (
              <Ionicons
                name={saved[cafe.id] === 'visited' ? 'checkmark-circle' : 'bookmark'}
                size={20}
                color={t.accent}
                accessibilityLabel={saved[cafe.id] === 'visited' ? 'Visited' : 'Saved'}
              />
            )}
          </View>
          <View style={[styles.row, { gap: 6 }]}>
            <Ionicons name="location-sharp" size={13} color={t.textSecondary} />
            <Txt variant="small" color="secondary" numberOfLines={1} style={{ flex: 1 }}>
              {meta}
            </Txt>
            {cafe.priceShort ? (
              <View style={[styles.price, { backgroundColor: t.primarySoft }]}>
                <Txt variant="small" color="primary" style={{ fontWeight: '800' }}>
                  {cafe.priceShort}
                </Txt>
              </View>
            ) : null}
          </View>
          <View style={[styles.row, { gap: Spacing.two, marginTop: 2 }]}>
            {s.count > 0 ? (
              <>
                <Stars value={s.avg} />
                <Txt variant="small" style={{ fontWeight: '700' }}>
                  {s.avg.toFixed(1)}
                </Txt>
                <Txt variant="small" color="secondary">
                  ({s.count} review{s.count > 1 ? 's' : ''})
                </Txt>
              </>
            ) : (
              <Txt variant="small" color="secondary">
                ✨ New on Kafio — be the first to review
              </Txt>
            )}
          </View>
        </View>
      </View>

      <View style={styles.pills}>
        {gem && <Pill text="💎 Hidden gem" strong />}
        {cats.map((c) => (
          <Pill key={c} text={`${CATEGORIES[c]?.emoji ?? ''} ${CATEGORIES[c]?.label ?? c}`} />
        ))}
        {tags.map((tg) => (
          <Pill key={tg.label} text={tg.label} />
        ))}
      </View>
    </Card>
  );
}

function Pill({ text, strong }: { text: string; strong?: boolean }) {
  const t = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: strong ? t.gradient[1] : t.backgroundElement }]}>
      <Txt variant="small" style={{ fontWeight: '700', fontSize: 12, color: strong ? t.onGradient : t.text }}>
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center' },
  tile: { width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  price: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
});
