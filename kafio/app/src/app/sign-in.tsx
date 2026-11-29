// Shown when a guest tries to post (review, quick rating, photo). Browsing never needs an account (D28).
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccountButtons } from '@/components/account-buttons';
import { Button, Txt } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useStore } from '@/state/app-store';

export default function SignIn() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const { prefs, setPrefs } = useStore();

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Txt style={{ fontSize: 56, textAlign: 'center' }}>☕</Txt>
      <Txt variant="title" style={{ textAlign: 'center' }}>
        Create your Kafio account
      </Txt>
      <Txt color="secondary" style={{ textAlign: 'center' }}>
        {reason === 'review'
          ? 'Reviews come from real people, so you need an account to rate or review. It takes one tap.'
          : 'Keep your reviews, photos and saved cafes safe across phones.'}
      </Txt>
      <View style={{ height: Spacing.two }} />
      <AccountButtons
        onSignedIn={(appleName) => {
          if (appleName && !prefs.name) setPrefs({ name: appleName.split(' ')[0] });
          router.back();
        }}
      />
      <Button title="Not now" variant="ghost" onPress={() => router.back()} />
      <Txt variant="small" color="secondary" style={{ textAlign: 'center' }}>
        We only get your name and email from Apple/Google, never your password. See our privacy policy in Profile.
      </Txt>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.four, gap: Spacing.three, width: '100%', maxWidth: 480, alignSelf: 'center', paddingTop: Spacing.five },
});

