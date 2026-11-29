import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { PrefsForm } from '@/components/prefs-form';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useStore } from '@/state/app-store';

export default function Preferences() {
  const { prefs, setPrefs } = useStore();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <PrefsForm
        initial={prefs}
        submitLabel="Save"
        onSubmit={(p) => {
          setPrefs(p);
          router.back();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: Spacing.six },
});
