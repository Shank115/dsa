// F8 — Add a missing cafe. Goes to a moderation queue (cafe_submissions table).
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput } from 'react-native';

import { Banner, Button, Chip, ChipRow, Txt } from '@/components/ui';
import { FontFamily, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isDemoMode, submitCafe } from '@/lib/backend';
import { CATEGORIES, PICKABLE_CATEGORIES } from '@/lib/catalog';
import { useStore } from '@/state/app-store';

export default function AddCafe() {
  const t = useTheme();
  const { userId, location } = useStore();
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [mapsLink, setMapsLink] = useState('');
  const [notes, setNotes] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  const [useHere, setUseHere] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = [styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }];

  const onSubmit = async () => {
    if (!name.trim()) return setError('Please enter the cafe name.');
    if (!area.trim() && !mapsLink.trim() && !useHere) return setError('Please add the area or a Google Maps link.');
    if (!userId) return setError('Not connected yet — try again in a moment.');
    setSaving(true);
    setError(null);
    try {
      await submitCafe(userId, {
        name: name.trim(),
        area: area.trim(),
        categories: cats,
        lat: useHere && location.source === 'gps' ? location.lat : null,
        lon: useHere && location.source === 'gps' ? location.lon : null,
        maps_link: mapsLink.trim(),
        notes: notes.trim(),
      });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Txt variant="title">Thank you! 🙌</Txt>
        <Txt>We’ll check “{name}” and add it to Kafio soon.</Txt>
        <Button title="Back" onPress={() => router.back()} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Txt color="secondary">Know a cafe that’s not on Kafio? Tell us and we’ll add it after a quick check.</Txt>
      {isDemoMode && <Banner tone="warn">Demo mode: submissions aren’t sent anywhere yet.</Banner>}
      <Txt style={styles.label}>Cafe name *</Txt>
      <TextInput value={name} onChangeText={setName} maxLength={120} placeholder="e.g. Dice & Dine" placeholderTextColor={t.textSecondary} style={input} />
      <Txt style={styles.label}>Area</Txt>
      <TextInput value={area} onChangeText={setArea} maxLength={80} placeholder="e.g. Koramangala 5th Block" placeholderTextColor={t.textSecondary} style={input} />
      <Txt style={styles.label}>Google Maps link</Txt>
      <TextInput value={mapsLink} onChangeText={setMapsLink} maxLength={500} autoCapitalize="none" placeholder="Paste a share link (optional)" placeholderTextColor={t.textSecondary} style={input} />
      {location.source === 'gps' && (
        <ChipRow>
          <Chip label="📍 I'm at this cafe right now" selected={useHere} onPress={() => setUseHere(!useHere)} />
        </ChipRow>
      )}
      <Txt style={styles.label}>Type of cafe</Txt>
      <ChipRow>
        {PICKABLE_CATEGORIES.map((c) => (
          <Chip
            key={c}
            small
            label={`${CATEGORIES[c].emoji} ${CATEGORIES[c].label}`}
            selected={cats.includes(c)}
            onPress={() => setCats(cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c])}
          />
        ))}
      </ChipRow>
      <Txt style={styles.label}>Anything else?</Txt>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        multiline
        maxLength={1000}
        placeholder="Games they have, price per hour, timings…"
        placeholderTextColor={t.textSecondary}
        style={[...input, { minHeight: 80, textAlignVertical: 'top' }]}
      />
      {error && <Txt color="danger">{error}</Txt>}
      <Button title="Submit cafe" onPress={onSubmit} loading={saving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.three, gap: Spacing.two, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: Spacing.six },
  label: { fontWeight: '700', marginTop: Spacing.two },
  input: { borderWidth: 1, borderRadius: Radius.md, padding: 12, fontSize: 15 , fontFamily: FontFamily.regular},
});
