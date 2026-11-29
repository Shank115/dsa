import Ionicons from '@expo/vector-icons/Ionicons';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AuthCancelled, appleSignInSupported, signInWithApple, signInWithGoogle } from '@/lib/auth';
import { isDemoMode } from '@/lib/backend';
import { successHaptic, tapHaptic } from '@/lib/haptics';

import { Txt } from './ui';

/** "Continue with Apple" (iPhone + web) and "Continue with Google". Apple must be offered wherever Google is (App Store rule). */
export function AccountButtons({ onSignedIn }: { onSignedIn?: (appleName: string | null) => void }) {
  const t = useTheme();
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nativeApple, setNativeApple] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setNativeApple).catch(() => {});
  }, []);

  const run = async (provider: 'google' | 'apple') => {
    tapHaptic();
    setError(null);
    if (isDemoMode) {
      setError('Sign-in turns on once the Kafio server is connected (coming before the friends test). You can continue as a guest for now.');
      return;
    }
    setBusy(provider);
    try {
      const name = provider === 'apple' ? await signInWithApple() : (await signInWithGoogle(), null);
      successHaptic();
      onSignedIn?.(name);
    } catch (e) {
      if (!(e instanceof AuthCancelled)) setError(e instanceof Error ? e.message : 'Sign-in failed');
    } finally {
      setBusy(null);
    }
  };

  const dark = t.isDark;

  return (
    <View style={{ gap: Spacing.two }}>
      {appleSignInSupported &&
        (nativeApple ? (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={dark ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={Radius.lg}
            style={styles.native}
            onPress={() => run('apple')}
          />
        ) : (
          <Pressable
            onPress={() => run('apple')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.btn, { backgroundColor: dark ? '#fff' : '#000', opacity: pressed ? 0.85 : 1 }]}>
            {busy === 'apple' ? (
              <ActivityIndicator color={dark ? '#000' : '#fff'} />
            ) : (
              <>
                <Ionicons name="logo-apple" size={20} color={dark ? '#000' : '#fff'} />
                <Text style={[styles.label, { color: dark ? '#000' : '#fff' }]}>Continue with Apple</Text>
              </>
            )}
          </Pressable>
        ))}
      <Pressable
        onPress={() => run('google')}
        accessibilityRole="button"
        style={({ pressed }) => [styles.btn, styles.google, { opacity: pressed ? 0.85 : 1 }]}>
        {busy === 'google' ? (
          <ActivityIndicator color="#1F1F1F" />
        ) : (
          <>
            <Ionicons name="logo-google" size={18} color="#4285F4" />
            <Text style={[styles.label, { color: '#1F1F1F' }]}>Continue with Google</Text>
          </>
        )}
      </Pressable>
      {error && (
        <Txt variant="small" color="danger">
          {error}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  native: { width: '100%', height: 52 },
  btn: {
    height: 52,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  google: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#DADCE0' },
  label: { fontSize: 17, fontWeight: '600' },
});
