import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput } from 'react-native';

import { Banner, Button, Txt } from '@/components/ui';
import { FontFamily, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isDemoMode, sendFeedback } from '@/lib/backend';
import { useStore } from '@/state/app-store';

export default function Feedback() {
  const t = useTheme();
  const { userId } = useStore();
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSend = async () => {
    if (!msg.trim()) return;
    if (!userId) return setError('Not connected yet — try again in a moment.');
    setSaving(true);
    setError(null);
    try {
      await sendFeedback(userId, msg.trim());
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      {done ? (
        <>
          <Txt variant="title">Thanks! 💛</Txt>
          <Txt>Your feedback helps make Kafio better.</Txt>
          <Button title="Back" onPress={() => router.back()} />
        </>
      ) : (
        <>
          <Txt color="secondary">
            Found a bug? Something confusing? Wrong cafe details? A feature you want? Tell us anything — it goes straight to the team.
          </Txt>
          {isDemoMode && <Banner tone="warn">Demo mode: feedback isn’t sent anywhere yet.</Banner>}
          <TextInput
            value={msg}
            onChangeText={setMsg}
            multiline
            maxLength={4000}
            placeholder="Your feedback…"
            placeholderTextColor={t.textSecondary}
            style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }]}
          />
          {error && <Txt color="danger">{error}</Txt>}
          <Button title="Send" onPress={onSend} loading={saving} disabled={!msg.trim()} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  input: { borderWidth: 1, borderRadius: Radius.md, padding: 12, fontSize: 15, minHeight: 160, textAlignVertical: 'top' , fontFamily: FontFamily.regular},
});
