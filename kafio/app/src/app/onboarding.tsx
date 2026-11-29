// Step-by-step onboarding (one or two questions per screen, light haptic on every step).
// Questions are required (at least one pick); name is optional; location is a choice (store rule).
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccountButtons } from '@/components/account-buttons';
import { Button, Txt } from '@/components/ui';
import { FontFamily, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORIES, PICKABLE_CATEGORIES } from '@/lib/catalog';
import { nextHaptic, successHaptic, tapHaptic } from '@/lib/haptics';
import type { Budget, WentWith } from '@/lib/types';
import { useStore } from '@/state/app-store';

const COMPANY: { value: WentWith; label: string; emoji: string }[] = [
  { value: 'solo', label: 'Just me', emoji: '🙋' },
  { value: 'friends', label: 'Friends', emoji: '🧑‍🤝‍🧑' },
  { value: 'date', label: 'A date', emoji: '❤️' },
  { value: 'family', label: 'Family', emoji: '👨‍👩‍👧' },
  { value: 'work', label: 'Work / colleagues', emoji: '💼' },
];
const BUDGETS: { value: Budget; label: string }[] = [
  { value: 'low', label: 'Under ₹300' },
  { value: 'mid', label: '₹300–600' },
  { value: 'high', label: '₹600–1,000' },
  { value: 'premium', label: '₹1,000+' },
  { value: 'any', label: 'Doesn’t matter' },
];

const STEPS = ['welcome', 'account', 'interests', 'company', 'budget', 'location'] as const;
type Step = (typeof STEPS)[number];

function Option({ label, emoji, selected, onPress, full }: { label: string; emoji?: string; selected: boolean; onPress: () => void; full?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.option,
        full && styles.optionFull,
        {
          backgroundColor: selected ? t.primarySoft : t.card,
          borderColor: selected ? t.primary : t.border,
          borderWidth: selected ? 2 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}>
      {emoji ? <Txt style={{ fontSize: 20 }}>{emoji}</Txt> : null}
      <Txt style={{ fontWeight: '700', color: selected ? t.primary : t.text, flexShrink: 1 }}>{label}</Txt>
      {selected && <Ionicons name="checkmark-circle" size={22} color={t.accent} style={{ marginLeft: 'auto' }} />}
    </Pressable>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

export default function Onboarding() {
  const t = useTheme();
  const { prefs, setPrefs, locate, locationStatus, account } = useStore();
  const [guest, setGuest] = useState(false);
  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState(prefs.name);
  const [categories, setCategories] = useState<string[]>(prefs.categories);
  const [company, setCompany] = useState<WentWith[]>(prefs.purposes);
  const [budget, setBudget] = useState<Budget | null>(prefs.onboarded ? prefs.budget : null);

  // prefill the name from the Google/Apple account the first time it arrives
  const [prefilled, setPrefilled] = useState(false);
  if (account && !prefilled) {
    setPrefilled(true);
    if (!name && account.name) setName(account.name.split(' ')[0]);
  }

  const index = STEPS.indexOf(step);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const canContinue: Record<Step, boolean> = {
    welcome: true,
    account: account !== null || guest,
    interests: categories.length > 0,
    company: company.length > 0,
    budget: budget !== null,
    location: true,
  };

  const finish = () => {
    successHaptic();
    setPrefs({ name: name.trim(), categories, purposes: company, vibe: 'any', budget: budget ?? 'any', onboarded: true });
    router.replace('/');
  };

  const next = () => {
    if (!canContinue[step]) return;
    nextHaptic();
    setStep(STEPS[index + 1]);
  };
  const back = () => {
    tapHaptic();
    setStep(STEPS[index - 1]);
  };

  const firstName = name.trim().split(' ')[0];

  let body: ReactNode;
  let cta = 'Next';
  switch (step) {
    case 'welcome':
      cta = 'Let’s go';
      body = (
        <View style={styles.welcome}>
          <Txt style={{ fontSize: 72 }}>☕</Txt>
          <Txt variant="title" style={{ fontSize: 38, textAlign: 'center' }}>
            Kafio
          </Txt>
          <Txt variant="heading" style={{ textAlign: 'center' }}>
            Find your kind of cafe in Bangalore
          </Txt>
          <Txt color="secondary" style={{ textAlign: 'center' }}>
            Board games, gaming, work, dates or just great coffee. Answer a few quick questions and we’ll match you with places you’ll love.
          </Txt>
        </View>
      );
      break;
    case 'account':
      body = account ? (
        <>
          <Txt style={{ fontSize: 56 }}>🎉</Txt>
          <Txt variant="title">You’re in!</Txt>
          <Txt color="success" style={{ fontWeight: '700' }}>
            ✓ Signed in with {account.provider === 'apple' ? 'Apple' : 'Google'}
            {account.email ? ` · ${account.email}` : ''}
          </Txt>
          <Txt style={{ fontWeight: '700', marginTop: Spacing.two }}>What should we call you?</Txt>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={40}
            returnKeyType="next"
            onSubmitEditing={next}
            placeholder="Your first name"
            placeholderTextColor={t.textSecondary}
            style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }]}
          />
          <Txt variant="small" color="secondary">
            Shown on your reviews. You can change it anytime.
          </Txt>
        </>
      ) : !guest ? (
        <>
          <Txt variant="title">Create your Kafio account</Txt>
          <Txt color="secondary">One tap, no passwords. Your account keeps your reviews, photos and saved cafes safe, even if you change phones.</Txt>
          <View style={{ gap: 6, marginVertical: Spacing.two }}>
            <Txt>⭐ Rate and review cafes</Txt>
            <Txt>📷 Share photos of your visits</Txt>
            <Txt>🔖 Keep your bucket list on any phone</Txt>
          </View>
          <AccountButtons
            onSignedIn={(appleName) => {
              if (appleName && !name) setName(appleName.split(' ')[0]);
            }}
          />
          <Pressable
            onPress={() => {
              tapHaptic();
              setGuest(true);
            }}
            hitSlop={8}
            style={{ alignSelf: 'center', marginTop: Spacing.two }}>
            <Txt variant="small" color="secondary" style={{ textDecorationLine: 'underline' }}>
              Just browsing? Continue as guest
            </Txt>
          </Pressable>
          <Txt variant="small" color="secondary" style={{ textAlign: 'center' }}>
            We only get your name and email from Apple/Google, never your password.
          </Txt>
        </>
      ) : (
        <>
          <Txt variant="title">No problem — what should we call you?</Txt>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={40}
            autoFocus
            returnKeyType="next"
            onSubmitEditing={next}
            placeholder="Your first name"
            placeholderTextColor={t.textSecondary}
            style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }]}
          />
          <Txt variant="small" color="secondary">
            Optional. You can browse everything as a guest. To write reviews you’ll be asked to create an account (Profile → Sign in).
          </Txt>
        </>
      );
      break;
    case 'interests':
      body = (
        <>
          <Txt variant="title">{firstName ? `Nice to meet you, ${firstName}! ` : ''}Which cafes are your vibe?</Txt>
          <Txt color="secondary">Pick as many as you like.</Txt>
          <Grid>
            <Option
              full
              emoji="✨"
              label="All of them — I love every kind"
              selected={categories.length === PICKABLE_CATEGORIES.length}
              onPress={() => setCategories(categories.length === PICKABLE_CATEGORIES.length ? [] : [...PICKABLE_CATEGORIES])}
            />
            {PICKABLE_CATEGORIES.map((c) => (
              <Option
                key={c}
                emoji={CATEGORIES[c].emoji}
                label={CATEGORIES[c].label}
                selected={categories.includes(c)}
                onPress={() => setCategories(toggle(categories, c))}
              />
            ))}
          </Grid>
        </>
      );
      break;
    case 'company':
      body = (
        <>
          <Txt variant="title">Who do you usually go with?</Txt>
          <Txt color="secondary">Pick all that apply.</Txt>
          <Grid>
            <Option
              full
              emoji="✨"
              label="All of these"
              selected={company.length === COMPANY.length}
              onPress={() => setCompany(company.length === COMPANY.length ? [] : COMPANY.map((c) => c.value))}
            />
            {COMPANY.map((c) => (
              <Option key={c.value} full emoji={c.emoji} label={c.label} selected={company.includes(c.value)} onPress={() => setCompany(toggle(company, c.value))} />
            ))}
          </Grid>
        </>
      );
      break;
    case 'budget':
      body = (
        <>
          <Txt variant="title">What do you usually spend for two?</Txt>
          <Txt color="secondary">Helps us suggest places that fit your pocket.</Txt>
          <Grid>
            {BUDGETS.map((b) => (
              <Option key={b.value} full label={b.label} selected={budget === b.value} onPress={() => setBudget(b.value)} />
            ))}
          </Grid>
        </>
      );
      break;
    case 'location':
      cta = 'Show me cafes';
      body = (
        <>
          <Txt style={{ fontSize: 56 }}>📍</Txt>
          <Txt variant="title">Find cafes near you</Txt>
          <Txt color="secondary">
            Kafio uses your location only while the app is open, to sort cafes by distance. It’s never stored on our servers. Prefer not to? You can
            pick an area like Koramangala instead.
          </Txt>
          {locationStatus === 'ok' ? (
            <Txt color="success" style={{ fontWeight: '700' }}>
              ✓ Got it — showing cafes around you
            </Txt>
          ) : (
            <Button
              title={locationStatus === 'locating' ? 'Locating…' : 'Use my location'}
              icon="navigate"
              variant="secondary"
              loading={locationStatus === 'locating'}
              onPress={() => {
                tapHaptic();
                locate();
              }}
            />
          )}
          {locationStatus === 'denied' && <Txt variant="small">No problem — you can pick an area on the next screen.</Txt>}
          {locationStatus === 'outside' && <Txt variant="small">You seem to be outside Bangalore — you can pick an area on the next screen.</Txt>}
          <Txt variant="small" color="secondary" onPress={() => router.push('/privacy')} style={{ textDecorationLine: 'underline' }}>
            Read our privacy policy
          </Txt>
        </>
      );
      break;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.background }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.inner}>
          {/* top bar: back + progress */}
          <View style={styles.topBar}>
            {index > 0 ? (
              <Pressable onPress={back} hitSlop={12} accessibilityLabel="Back">
                <Ionicons name="chevron-back" size={26} color={t.text} />
              </Pressable>
            ) : (
              <View style={{ width: 26 }} />
            )}
            <View style={[styles.track, { backgroundColor: t.backgroundElement }]}>
              <LinearGradient colors={t.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${((index + 1) / STEPS.length) * 100}%` }]} />
            </View>
            <Txt variant="small" color="secondary" style={{ width: 34, textAlign: 'right' }}>
              {index + 1}/{STEPS.length}
            </Txt>
          </View>

          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Animated.View key={step} entering={FadeInRight.duration(260)} exiting={FadeOutLeft.duration(160)} style={styles.stepBody}>
              {body}
            </Animated.View>
          </ScrollView>

          <Button title={cta} onPress={step === 'location' ? finish : next} disabled={!canContinue[step]} style={styles.cta} />
          {!canContinue[step] && (
            <Txt variant="small" color="secondary" style={{ textAlign: 'center' }}>
              {step === 'budget' ? 'Pick one to continue' : step === 'account' ? 'Sign in, or continue as guest' : 'Pick at least one to continue'}
            </Txt>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  inner: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three, gap: Spacing.two },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, height: 40 },
  track: { flex: 1, height: 6, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
  scroll: { flexGrow: 1, paddingVertical: Spacing.three },
  stepBody: { flex: 1, gap: Spacing.three },
  welcome: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, paddingVertical: Spacing.five },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.two },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    width: '48.5%',
  },
  optionFull: { width: '100%' },
  input: { borderWidth: 1.5, borderRadius: Radius.lg, padding: 16, fontSize: 20 , fontFamily: FontFamily.semibold},
  cta: { minHeight: 54, borderRadius: Radius.lg },
});
