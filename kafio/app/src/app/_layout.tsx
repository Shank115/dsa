import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';

import { Colors, FontFamily } from '@/constants/theme';
import { MusicProvider } from '@/lib/music';
import { AppStoreProvider } from '@/state/app-store';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const fontsReady = fontsLoaded || !!fontError; // if fonts fail, carry on with the system font
  useEffect(() => {
    if (fontsReady) SplashScreen.hideAsync().catch(() => {});
  }, [fontsReady]);
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, primary: c.primary, background: c.background, card: c.background, text: c.text, border: c.border },
  };

  if (!fontsReady) return null;

  return (
    <ThemeProvider value={theme}>
      <AppStoreProvider>
        <MusicProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerTintColor: c.primary, headerTitleStyle: { color: c.text, fontFamily: FontFamily.bold } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Kafio' }} />
          <Stack.Screen name="cafe/[id]" options={{ title: '' }} />
          <Stack.Screen name="review/[id]" options={{ title: 'Rate your visit', presentation: 'modal' }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="area" options={{ title: 'Choose area', presentation: 'modal' }} />
          <Stack.Screen name="add-cafe" options={{ title: 'Add a missing cafe' }} />
          <Stack.Screen name="feedback" options={{ title: 'Send feedback' }} />
          <Stack.Screen name="privacy" options={{ title: 'Privacy policy' }} />
          <Stack.Screen name="preferences" options={{ title: 'Your preferences' }} />
          <Stack.Screen name="sign-in" options={{ title: '', presentation: 'modal' }} />
        </Stack>
        </MusicProvider>
      </AppStoreProvider>
    </ThemeProvider>
  );
}
