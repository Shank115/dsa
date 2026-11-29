import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DoodleBackground } from '@/components/doodle-background';
import { AccountButtons } from '@/components/account-buttons';
import { Banner, Button, Card, Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { signOut } from '@/lib/auth';
import { isDemoMode } from '@/lib/backend';
import { useStore } from '@/state/app-store';

function Row({ icon, label, href }: { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => router.push(href)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={20} color={t.primary} />
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <Ionicons name="chevron-forward" size={18} color={t.textSecondary} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { prefs, reviews, userId, saved, deleteAccount, account } = useStore();
  const [signingOut, setSigningOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const myReviews = reviews.filter((r) => r.user_id === userId).length;

  const onDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount();
      setConfirmDelete(false);
      router.replace('/onboarding');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <DoodleBackground />
      <ScrollView style={{ backgroundColor: 'transparent' }} contentContainerStyle={styles.page}>
        <Txt variant="title">{prefs.name || 'Your profile'}</Txt>
        <Txt color="secondary">
          {myReviews} review{myReviews === 1 ? '' : 's'} · {Object.keys(saved).length} saved cafes
        </Txt>
        {isDemoMode && <Banner tone="warn">Demo mode — your data is stored on this device only.</Banner>}

        <Card style={{ gap: Spacing.two }}>
          {account ? (
            <>
              <Txt variant="heading">Your account</Txt>
              <Txt color="success" style={{ fontWeight: '700' }}>
                ✓ Signed in with {account.provider === 'apple' ? 'Apple' : 'Google'}
              </Txt>
              {account.email ? <Txt variant="small" color="secondary">{account.email}</Txt> : null}
              <Button
                title="Sign out"
                variant="secondary"
                icon="log-out-outline"
                loading={signingOut}
                onPress={async () => {
                  setSigningOut(true);
                  try {
                    await signOut();
                  } finally {
                    setSigningOut(false);
                  }
                }}
              />
            </>
          ) : (
            <>
              <Txt variant="heading">You’re browsing as a guest</Txt>
              <Txt variant="small" color="secondary">
                Create an account to rate cafes, add photos and keep your saved list on any phone.
              </Txt>
              <AccountButtons />
            </>
          )}
        </Card>

        <Card style={{ paddingVertical: Spacing.one }}>
          <Row icon="options" label="Your preferences" href="/preferences" />
          <Row icon="sparkles" label="Retake intro questions" href="/onboarding" />
          <Row icon="add-circle" label="Add a missing cafe" href="/add-cafe" />
          <Row icon="chatbubble-ellipses" label="Send feedback / report a bug" href="/feedback" />
          <Row icon="shield-checkmark" label="Privacy policy" href="/privacy" />
        </Card>

        <Card style={{ gap: Spacing.two }}>
          <Txt variant="heading">Delete my account</Txt>
          <Txt variant="small" color="secondary">
            Removes your reviews, reports and preferences from Kafio permanently.
          </Txt>
          {confirmDelete ? (
            <View style={{ gap: Spacing.two }}>
              <Txt variant="small" color="danger">
                Are you sure? This can’t be undone.
              </Txt>
              <View style={{ flexDirection: 'row', gap: Spacing.two }}>
                <Button title="Yes, delete" variant="danger" onPress={onDelete} loading={deleting} style={{ flex: 1 }} />
                <Button title="Cancel" variant="secondary" onPress={() => setConfirmDelete(false)} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <Button title="Delete my account" variant="secondary" icon="trash-outline" onPress={() => setConfirmDelete(true)} />
          )}
          {error && <Txt color="danger">{error}</Txt>}
        </Card>

        <Txt variant="small" color="secondary" style={{ textAlign: 'center' }}>
          Kafio v{Constants.expoConfig?.version} (beta){'\n'}Cafe data © OpenStreetMap contributors (ODbL) · © Overture Maps Foundation (incl. Foursquare open data)
        </Txt>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 14 },
});
