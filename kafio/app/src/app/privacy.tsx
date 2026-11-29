// Beta privacy policy. Review before public launch (PROJECT.md section 12c). Fill in CONTACT_EMAIL.
import { ScrollView, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';

const CONTACT_EMAIL = '[contact email — to be added]';
const UPDATED = '28 November 2026';

const SECTIONS: [string, string][] = [
  [
    'Who we are',
    'Kafio is a cafe discovery app for Bangalore, run by an individual developer. This policy explains what data Kafio collects and why.',
  ],
  [
    'What we collect',
    '• Location — only while the app is open and only if you allow it, to show cafes near you. Your location is used on your device and is not stored on our servers.\n' +
      '• An anonymous account ID — created automatically so your reviews can be linked to you. We do not ask for your phone number or email in this beta.\n' +
      '• What you choose to share — reviews, photos you add to reviews, the name you show on reviews, cafes you suggest, feedback and reports.\n' +
      '• Your preferences and saved cafes — stored on your device.',
  ],
  [
    'How we use it',
    'To show nearby cafes, personalise recommendations, display reviews to other users, add missing cafes, and fix problems. We do not sell your data and we do not show ads.',
  ],
  [
    'Who can see it',
    'Your reviews and the display name on them are public to other Kafio users. Reports and feedback are visible only to the Kafio team. Data is stored with our hosting provider (Supabase).',
  ],
  [
    'Your choices',
    'You can deny location access and pick an area instead. You can edit or delete any of your reviews. You can delete your whole account in Profile → Delete my account, which permanently removes your reviews and reports.',
  ],
  [
    'Reviews and safety',
    "Please only review cafes you've visited and keep it respectful. You can report any review or block a user. Reviews reported by several people are hidden automatically and checked by us.",
  ],
  [
    'Map data',
    'Cafe information comes from OpenStreetMap (© OpenStreetMap contributors, Open Database License) and Overture Maps (© Overture Maps Foundation; includes Foursquare open data, Apache 2.0). Kafio does not show Google reviews or Google photos.',
  ],
  [
    'Contact & grievances',
    `For questions, data requests or complaints (including under India's Digital Personal Data Protection Act, 2023), contact: ${CONTACT_EMAIL}.`,
  ],
];

export default function Privacy() {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Txt variant="small" color="secondary">
        Last updated: {UPDATED}
      </Txt>
      {SECTIONS.map(([h, body]) => (
        <View key={h} style={{ gap: Spacing.one }}>
          <Txt variant="heading">{h}</Txt>
          <Txt>{body}</Txt>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.three, gap: Spacing.three, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: Spacing.six },
});
