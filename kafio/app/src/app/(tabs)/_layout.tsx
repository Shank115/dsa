import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { Pressable } from 'react-native';

import { FontFamily } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMusic } from '@/lib/music';

export default function TabLayout() {
  const t = useTheme();
  const music = useMusic();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.textSecondary,
        tabBarStyle: { backgroundColor: t.card, borderTopColor: t.border },
        tabBarLabelStyle: { fontFamily: FontFamily.bold },
        headerStyle: { backgroundColor: t.background },
        headerTitleStyle: { color: t.primary, fontFamily: FontFamily.extrabold, fontSize: 22, letterSpacing: 0.4 },
        headerShadowVisible: false,
        headerRight: () => (
          <Pressable
            onPress={music.toggle}
            hitSlop={10}
            role="button"
            aria-label={music.enabled ? 'Turn music off' : 'Turn music on'}
            style={{ marginRight: 16, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: t.primarySoft }}>
            <Ionicons name={music.enabled ? 'musical-notes' : 'volume-mute'} size={18} color={t.primary} />
          </Pressable>
        ),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Discover',
          headerTitle: 'Kafio',
          tabBarIcon: ({ color, size }) => <Ionicons name="compass" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{ title: 'Map', tabBarIcon: ({ color, size }) => <Ionicons name="map" size={size} color={color as string} /> }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: 'Saved',
          tabBarIcon: ({ color, size }) => <Ionicons name="bookmark" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle" size={size} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
