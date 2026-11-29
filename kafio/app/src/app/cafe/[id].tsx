import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DoodleBackground } from '@/components/doodle-background';
import { PhotoViewer, photoSrc as src, type PhotoSource } from '@/components/photo-viewer';
import { Banner, Button, Card, Chip, ChipRow, StarInput, Stars, Txt } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { reportReview } from '@/lib/backend';
import { CATEGORIES, GOOD_FOR } from '@/lib/catalog';
import { directionsUrl, distanceKm, formatDistance, googleMapsUrl, instagramUrl } from '@/lib/geo';
import { successHaptic, tapHaptic } from '@/lib/haptics';
import { detailed, isHiddenGem, MIN_REVIEWS_FOR_TAGS, personalityTags, statsFor } from '@/lib/tags';
import type { Cafe, Review } from '@/lib/types';
import { isSeedReview } from '@/data/seed-reviews';
import { CAFES_BY_ID, useStore } from '@/state/app-store';

const REPORT_REASONS = ['Fake / not a real visit', 'Offensive or abusive', 'Spam or advertising', 'Inappropriate photo', 'Other'];

function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

export default function CafeScreen() {
  const { id, surprise } = useLocalSearchParams<{ id: string; surprise?: string }>();
  const cafe = CAFES_BY_ID.get(id);
  const { location, saved, setSaved, reviewsByCafe, userId } = useStore();

  if (!cafe) {
    return (
      <View style={styles.page}>
        <Txt>Cafe not found.</Txt>
      </View>
    );
  }

  const reviews = reviewsByCafe.get(cafe.id) ?? [];
  const mine = reviews.find((r) => r.user_id === userId);
  const s = statsFor(reviews);
  const full = statsFor(detailed(reviews));
  const tags = personalityTags(reviews);
  const photos = reviews.flatMap((r) => r.photos ?? []).slice(0, 12);
  const status = saved[cafe.id];
  const facts = [
    cafe.wifi && '📶 Wi-Fi',
    cafe.outdoor && '🌿 Outdoor seating',
    cafe.veg && '🥗 Vegetarian',
    cafe.wheelchair && '♿ Wheelchair access',
  ].filter(Boolean) as string[];
  const ig = instagramUrl(cafe.instagram);

  return (
    <View style={{ flex: 1 }}>
      <DoodleBackground />
      <ScrollView style={{ backgroundColor: 'transparent' }} contentContainerStyle={styles.page}>
        <Stack.Screen options={{ title: cafe.name }} />
        {surprise && <Banner>🎲 Surprise pick for you!</Banner>}

        {photos.length > 0 && <Gallery photos={photos} />}

        <View style={{ gap: 4 }}>
          <Txt variant="title">{cafe.name}</Txt>
          <Txt color="secondary">
            {[cafe.area, formatDistance(distanceKm(location, cafe)) + ' away'].filter(Boolean).join(' · ')}
          </Txt>
        </View>

        <ChipRow>
          {cafe.categories.map((c) => (
            <Chip key={c} small label={`${CATEGORIES[c]?.emoji ?? ''} ${CATEGORIES[c]?.label ?? c}`} />
          ))}
          {isHiddenGem(reviews) && <Chip small label="💎 Hidden gem" />}
        </ChipRow>

        <View style={styles.actions}>
          <Button title="Directions" icon="navigate" onPress={() => Linking.openURL(directionsUrl(cafe))} style={{ flex: 1 }} />
          <Button
            title={status === 'want_to_go' ? 'Saved' : status === 'visited' ? 'Visited' : 'Want to go'}
            icon={status ? 'bookmark' : 'bookmark-outline'}
            variant="secondary"
            onPress={() => {
              tapHaptic();
              setSaved(cafe.id, status === 'want_to_go' ? null : status ?? 'want_to_go');
            }}
            style={{ flex: 1 }}
          />
        </View>
        <View style={styles.actions}>
          <Button title="Google Maps" icon="map-outline" variant="secondary" onPress={() => Linking.openURL(googleMapsUrl(cafe))} style={{ flex: 1 }} />
          {ig && <Button title="Instagram" icon="logo-instagram" variant="secondary" onPress={() => Linking.openURL(ig)} style={{ flex: 1 }} />}
        </View>

        {/* Have you visited? (PROJECT.md section 7, step 0) */}
        {mine ? (
          <Card style={{ gap: Spacing.two }}>
            <Txt variant="heading">Your review</Txt>
            <Stars value={mine.overall} size={18} />
            {mine.kind === 'quick' && (
              <Txt variant="small" color="secondary">
                Quick rating. Add details and photos to help others even more.
              </Txt>
            )}
            <Button
              title={mine.kind === 'quick' ? 'Add details & photos' : 'Edit my review'}
              variant="secondary"
              onPress={() => router.push({ pathname: '/review/[id]', params: { id: cafe.id } })}
            />
          </Card>
        ) : (
          <QuickRate cafe={cafe} />
        )}

        {/* Rating summary */}
        <Card style={{ gap: Spacing.two }}>
          <Txt variant="heading">What visitors say</Txt>
          {s.count === 0 ? (
            <Txt color="secondary">No reviews yet. Been here? Your rating helps others decide.</Txt>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
                <Txt variant="title">{s.avg.toFixed(1)}</Txt>
                <View>
                  <Stars value={s.avg} size={18} />
                  <Txt variant="small" color="secondary">
                    from {s.count} visitor{s.count > 1 ? 's' : ''}
                  </Txt>
                </View>
              </View>
              <Txt variant="small">🔁 {pct(s.share((r) => r.visit_again))} would visit again</Txt>
              {full.count > 0 && (
                <>
                  <Txt variant="small">💸 {pct(full.share((r) => r.worth === 'yes'))} say it’s worth the money</Txt>
                  <Txt variant="small">
                    👥 Usually:{' '}
                    {(['quiet', 'moderate', 'packed'] as const).reduce(
                      (best, c) => (full.share((r) => r.crowd === c) > full.share((r) => r.crowd === best) ? c : best),
                      'moderate',
                    )}
                  </Txt>
                </>
              )}
              {tags.length > 0 ? (
                <ChipRow>
                  {tags.map((tg) => (
                    <Chip key={tg.key} small label={tg.label} />
                  ))}
                </ChipRow>
              ) : (
                <Txt variant="small" color="secondary">
                  Personality tags appear after {MIN_REVIEWS_FOR_TAGS} detailed reviews.
                </Txt>
              )}
            </>
          )}
        </Card>

        {/* Info */}
        <Card style={{ gap: Spacing.two }}>
          <Txt variant="heading">Info</Txt>
          {cafe.price ? <InfoLine icon="cash-outline" text={cafe.price} /> : null}
          {cafe.address ? <InfoLine icon="location-outline" text={cafe.address} /> : null}
          {cafe.hours ? <InfoLine icon="time-outline" text={cafe.hours} /> : <InfoLine icon="time-outline" text="Hours not verified yet" />}
          {cafe.phone ? <InfoLine icon="call-outline" text={cafe.phone} onPress={() => Linking.openURL(`tel:${cafe.phone.replace(/\s/g, '')}`)} /> : null}
          {cafe.website ? <InfoLine icon="globe-outline" text={cafe.website} onPress={() => Linking.openURL(cafe.website)} /> : null}
          {facts.length > 0 && <Txt variant="small">{facts.join('   ')}</Txt>}
          <Txt variant="small" color="secondary">
            Data: {cafe.src.includes('osm') ? '© OpenStreetMap contributors' : ''}
            {cafe.src === 'osm+overture' ? ', ' : ''}
            {cafe.src.includes('overture') ? '© Overture Maps Foundation' : ''}
            {cafe.src === 'manual' ? 'added by the Kafio team' : ''}. Something wrong? Profile → Send feedback.
          </Txt>
        </Card>

        {/* Reviews */}
        {reviews.length > 0 && (
          <View style={{ gap: Spacing.two }}>
            <Txt variant="heading">Reviews</Txt>
            {reviews.map((r) => (
              <ReviewItem key={r.id} review={r} isMine={r.user_id === userId} />
            ))}
          </View>
        )}
        <View style={{ height: Spacing.four }} />
      </ScrollView>
    </View>
  );
}

/** "Quick rate": stars + would you go again — 2 taps. Full review stays optional. */
function QuickRate({ cafe }: { cafe: Cafe }) {
  const { setSaved, submitReview, prefs, needsAccount } = useStore();
  const [stars, setStars] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (again: boolean) => {
    if (needsAccount) {
      router.push({ pathname: '/sign-in', params: { reason: 'review' } });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await submitReview({
        cafe_id: cafe.id,
        display_name: prefs.name,
        kind: 'quick',
        overall: stars,
        ambience: null,
        staff: null,
        worth: null,
        crowd: null,
        visit_again: again,
        went_with: null,
        good_for: [],
        photos_match: null,
        category_answers: {},
        text: '',
        photos: [],
      });
      successHaptic();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card style={{ gap: Spacing.two }}>
      <Txt variant="heading">Been here? Rate it</Txt>
      <StarInput
        value={stars}
        onChange={(v) => {
          tapHaptic();
          setStars(v);
        }}
      />
      {stars > 0 ? (
        <>
          <Txt style={{ fontWeight: '700' }}>Would you go again?</Txt>
          <View style={styles.actions}>
            <Button title="👍 Yes" onPress={() => save(true)} loading={saving} style={{ flex: 1 }} />
            <Button title="👎 No" variant="secondary" onPress={() => save(false)} disabled={saving} style={{ flex: 1 }} />
          </View>
        </>
      ) : (
        <View style={styles.actions}>
          <Button
            title="Full review + photos"
            variant="secondary"
            icon="create-outline"
            onPress={() =>
              needsAccount
                ? router.push({ pathname: '/sign-in', params: { reason: 'review' } })
                : router.push({ pathname: '/review/[id]', params: { id: cafe.id } })
            }
            style={{ flex: 1 }}
          />
          <Button title="Not been yet" variant="ghost" onPress={() => setSaved(cafe.id, 'want_to_go')} style={{ flex: 1 }} />
        </View>
      )}
      {error && <Txt color="danger">{error}</Txt>}
    </Card>
  );
}

function Gallery({ photos }: { photos: PhotoSource[] }) {
  const t = useTheme();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }}>
        {photos.map((p, i) => (
          <Pressable key={String(p) + i} onPress={() => setOpen(i)} role="button" aria-label={`Open photo ${i + 1}`}>
            <Image
              source={src(p)}
              style={[styles.photo, { backgroundColor: t.backgroundElement }, i === 0 && styles.photoBig]}
              contentFit="cover"
              transition={200}
            />
          </Pressable>
        ))}
      </ScrollView>
      <PhotoViewer photos={photos} index={open} onClose={() => setOpen(null)} />
    </>
  );
}

function InfoLine({ icon, text, onPress }: { icon: keyof typeof Ionicons.glyphMap; text: string; onPress?: () => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' }}>
      <Ionicons name={icon} size={18} color={t.textSecondary} style={{ marginTop: 2 }} />
      <Txt
        variant="small"
        color={onPress ? 'primary' : undefined}
        style={[{ flex: 1 }, onPress && { textDecorationLine: 'underline' }]}
        onPress={onPress}>
        {text}
      </Txt>
    </View>
  );
}

function ReviewItem({ review, isMine }: { review: Review; isMine: boolean }) {
  const t = useTheme();
  const { userId, blockUser } = useStore();
  const [menu, setMenu] = useState<'closed' | 'open' | 'report' | 'done'>('closed');
  const [photoOpen, setPhotoOpen] = useState<number | null>(null);
  const goodFor = GOOD_FOR.filter((g) => review.good_for?.includes(g.value)).map((g) => g.label);
  const details = [
    review.ambience && `Ambience ${review.ambience}`,
    review.staff && `Staff ${review.staff}`,
    review.worth && `Worth it: ${review.worth}`,
    review.crowd,
    review.visit_again ? 'would go again' : 'wouldn’t go again',
  ].filter(Boolean);

  const onReport = async (reason: string) => {
    if (!userId) return;
    try {
      await reportReview(userId, review.id, reason);
    } catch {}
    setMenu('done');
  };

  return (
    <Card style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
        <Txt style={{ fontWeight: '700', flex: 1 }} numberOfLines={1}>
          {review.display_name || 'Kafio user'} {isMine ? '(you)' : ''}
        </Txt>
        {!isMine && !isSeedReview(review) && (
          <Button title="⋯" variant="ghost" onPress={() => setMenu(menu === 'closed' ? 'open' : 'closed')} style={{ minHeight: 0, paddingVertical: 2 }} />
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center' }}>
        <Stars value={review.overall} />
        <Txt variant="small" color="secondary">
          {new Date(review.created_at).toLocaleDateString()}
          {review.went_with ? ` · went with ${review.went_with}` : ''}
          {review.kind === 'quick' ? ' · quick rating' : ''}
        </Txt>
      </View>
      <Txt variant="small" color="secondary">
        {details.join(' · ')}
      </Txt>
      {goodFor.length > 0 && <Txt variant="small">Good for: {goodFor.join(', ')}</Txt>}
      {review.text ? <Txt>{review.text}</Txt> : null}
      {review.photos?.length > 0 && (
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          {review.photos.map((p, i) => (
            <Pressable key={String(p) + i} onPress={() => setPhotoOpen(i)} role="button" aria-label={`Open photo ${i + 1}`}>
              <Image source={src(p)} style={[styles.reviewPhoto, { backgroundColor: t.backgroundElement }]} contentFit="cover" />
            </Pressable>
          ))}
          <PhotoViewer photos={review.photos} index={photoOpen} onClose={() => setPhotoOpen(null)} />
        </View>
      )}

      {menu === 'open' && (
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Button title="Report review" variant="secondary" icon="flag-outline" onPress={() => setMenu('report')} style={{ flex: 1 }} />
          <Button title="Block user" variant="secondary" icon="ban-outline" onPress={() => blockUser(review.user_id)} style={{ flex: 1 }} />
        </View>
      )}
      {menu === 'report' && (
        <View style={{ gap: Spacing.two }}>
          <Txt variant="small">Why are you reporting this review?</Txt>
          <ChipRow>
            {REPORT_REASONS.map((r) => (
              <Chip key={r} small label={r} onPress={() => onReport(r)} />
            ))}
          </ChipRow>
        </View>
      )}
      {menu === 'done' && (
        <Txt variant="small" color="success">
          Thanks — we’ll review it. Reviews reported by several people are hidden automatically.
        </Txt>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.two },
  photo: { width: 160, height: 160, borderRadius: Radius.lg },
  photoBig: { width: 260 },
  reviewPhoto: { width: 80, height: 80, borderRadius: Radius.md },
});
