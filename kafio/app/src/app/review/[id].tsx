// Structured review form — PROJECT.md section 7. Single taps; target < 30 seconds.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { PhotoPicker } from '@/components/photo-picker';
import { Button, Chip, ChipRow, StarInput, Txt } from '@/components/ui';
import { FontFamily, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AMBIENCE, CATEGORIES, CATEGORY_QUESTIONS, CROWD, GOOD_FOR, questionSetsFor, STAFF, WENT_WITH, WORTH } from '@/lib/catalog';
import { uploadReviewPhotos, type PickedPhoto } from '@/lib/backend';
import type { Ambience, Crowd, GoodFor, NewReview, Staff, WentWith, Worth } from '@/lib/types';
import { CAFES_BY_ID, useStore } from '@/state/app-store';

function Question({ n, label, children, optional }: { n?: number; label: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <Txt style={{ fontWeight: '700' }}>
        {n ? `${n}. ` : ''}
        {label}
        {optional ? <Txt variant="small" color="secondary"> (optional)</Txt> : null}
      </Txt>
      {children}
    </View>
  );
}

function Pick<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <ChipRow>
      {options.map((o) => (
        <Chip key={o.value} label={o.label} selected={value === o.value} onPress={() => onChange(o.value)} />
      ))}
    </ChipRow>
  );
}

export default function ReviewScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cafe = CAFES_BY_ID.get(id);
  const { prefs, setPrefs, reviewsByCafe, userId, submitReview, deleteReview, needsAccount } = useStore();
  const existing = (reviewsByCafe.get(id) ?? []).find((r) => r.user_id === userId);

  const [overall, setOverall] = useState(existing?.overall ?? 0);
  const [ambience, setAmbience] = useState<Ambience | null>(existing?.ambience ?? null);
  const [staff, setStaff] = useState<Staff | null>(existing?.staff ?? null);
  const [worth, setWorth] = useState<Worth | null>(existing?.worth ?? null);
  const [crowd, setCrowd] = useState<Crowd | null>(existing?.crowd ?? null);
  const [visitAgain, setVisitAgain] = useState<boolean | null>(existing?.visit_again ?? null);
  const [wentWith, setWentWith] = useState<WentWith | null>(existing?.went_with ?? null);
  const [goodFor, setGoodFor] = useState<GoodFor[]>(existing?.good_for ?? []);
  const [photosMatch, setPhotosMatch] = useState<boolean | null>(existing?.photos_match ?? null);
  const [answers, setAnswers] = useState<Record<string, string | number>>(existing?.category_answers ?? {});
  const [text, setText] = useState(existing?.text ?? '');
  const [name, setName] = useState(existing?.display_name ?? prefs.name);
  const [photos, setPhotos] = useState<PickedPhoto[]>(
    (existing?.photos ?? []).filter((p): p is string => typeof p === 'string').map((uri) => ({ uri })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!cafe) return <Txt>Cafe not found.</Txt>;

  const sets = questionSetsFor(cafe.categories);
  const missing = [
    !overall && 'overall rating',
    !ambience && 'ambience',
    !staff && 'staff',
    !worth && 'worth the money',
    !crowd && 'how crowded',
    visitAgain === null && 'visit again',
    !wentWith && 'who you went with',
  ].filter(Boolean) as string[];

  const onSubmit = async () => {
    if (needsAccount) {
      router.push({ pathname: '/sign-in', params: { reason: 'review' } });
      return;
    }
    if (missing.length) {
      setError(`Please answer: ${missing.join(', ')}`);
      return;
    }
    setSaving(true);
    setError(null);
    let photoUrls: string[] = [];
    try {
      photoUrls = userId ? await uploadReviewPhotos(userId, cafe.id, photos) : [];
    } catch (e) {
      setSaving(false);
      setError(`Photo upload failed: ${e instanceof Error ? e.message : 'unknown error'}`);
      return;
    }
    const review: NewReview = {
      kind: 'full',
      cafe_id: cafe.id,
      display_name: name.trim().slice(0, 40),
      overall,
      ambience: ambience!,
      staff: staff!,
      worth: worth!,
      crowd: crowd!,
      visit_again: visitAgain!,
      went_with: wentWith!,
      good_for: goodFor,
      photos_match: photosMatch,
      category_answers: answers,
      text: text.trim().slice(0, 2000),
      photos: photoUrls,
    };
    try {
      await submitReview(review);
      if (name.trim() && !prefs.name) setPrefs({ name: name.trim() });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your review');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }];

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Txt variant="heading">{cafe.name}</Txt>
      <Txt variant="small" color="secondary">
        Only people who’ve visited can rate. Takes about 30 seconds.
      </Txt>

      <Question n={1} label="Overall experience">
        <StarInput value={overall} onChange={setOverall} />
      </Question>
      <Question n={2} label="How was the ambience?">
        <Pick options={AMBIENCE} value={ambience} onChange={setAmbience} />
      </Question>
      <Question n={3} label="Was the staff friendly?">
        <Pick options={STAFF} value={staff} onChange={setStaff} />
      </Question>
      <Question n={4} label="Was it worth the money?">
        <Pick options={WORTH} value={worth} onChange={setWorth} />
      </Question>
      <Question n={5} label="How crowded was it?">
        <Pick options={CROWD} value={crowd} onChange={setCrowd} />
      </Question>
      <Question n={6} label="Would you visit again?">
        <ChipRow>
          <Chip label="Yes" selected={visitAgain === true} onPress={() => setVisitAgain(true)} />
          <Chip label="No" selected={visitAgain === false} onPress={() => setVisitAgain(false)} />
        </ChipRow>
      </Question>
      <Question n={7} label="Who did you go with?">
        <Pick options={WENT_WITH} value={wentWith} onChange={setWentWith} />
      </Question>
      <Question n={8} label="Good for… (pick any)" optional>
        <ChipRow>
          {GOOD_FOR.map((g) => (
            <Chip
              key={g.value}
              label={g.label}
              selected={goodFor.includes(g.value)}
              onPress={() => setGoodFor(goodFor.includes(g.value) ? goodFor.filter((x) => x !== g.value) : [...goodFor, g.value])}
            />
          ))}
        </ChipRow>
      </Question>

      {sets.map((set) => (
        <View key={set} style={{ gap: Spacing.three }}>
          <Txt variant="label">
            {CATEGORIES[set]?.emoji} {CATEGORIES[set]?.label} questions
          </Txt>
          {CATEGORY_QUESTIONS[set].map((q) => (
            <Question key={q.key} label={q.label} optional>
              {q.options.length ? (
                <ChipRow>
                  {q.options.map((o) => (
                    <Chip key={o} label={o} selected={answers[q.key] === o} onPress={() => setAnswers({ ...answers, [q.key]: o })} />
                  ))}
                </ChipRow>
              ) : (
                <StarInput value={Number(answers[q.key] ?? 0)} onChange={(v) => setAnswers({ ...answers, [q.key]: v })} />
              )}
            </Question>
          ))}
        </View>
      ))}

      <Question label="Did the place match its photos online?" optional>
        <ChipRow>
          <Chip label="Yes" selected={photosMatch === true} onPress={() => setPhotosMatch(photosMatch === true ? null : true)} />
          <Chip label="No" selected={photosMatch === false} onPress={() => setPhotosMatch(photosMatch === false ? null : false)} />
        </ChipRow>
      </Question>

      <Question label="Add photos (up to 3)" optional>
        <PhotoPicker photos={photos} onChange={setPhotos} />
        <Txt variant="small" color="secondary">
          Your own photos of the place, food or games. No people’s faces without permission, please.
        </Txt>
      </Question>

      <Question label="Anything else?" optional>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          maxLength={2000}
          placeholder="What should others know? (dishes, games, seating, tips…)"
          placeholderTextColor={t.textSecondary}
          style={[...inputStyle, { minHeight: 90, textAlignVertical: 'top' }]}
        />
      </Question>

      <Question label="Name shown on your review" optional>
        <TextInput
          value={name}
          onChangeText={setName}
          maxLength={40}
          placeholder="Leave empty to post as “Kafio user”"
          placeholderTextColor={t.textSecondary}
          style={inputStyle}
        />
      </Question>

      {error && <Txt color="danger">{error}</Txt>}
      <Button title={existing ? 'Update review' : 'Submit review'} onPress={onSubmit} loading={saving} />
      {existing && (
        <Button
          title="Delete my review"
          variant="ghost"
          onPress={async () => {
            await deleteReview(existing.id);
            router.back();
          }}
        />
      )}
      <Txt variant="small" color="secondary" style={{ textAlign: 'center' }}>
        Please keep it honest and respectful. Fake or abusive reviews are removed.
      </Txt>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.three, gap: Spacing.four, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: Spacing.six },
  input: { borderWidth: 1, borderRadius: Radius.md, padding: 12, fontSize: 15 , fontFamily: FontFamily.regular},
});
