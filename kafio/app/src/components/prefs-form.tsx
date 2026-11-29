// Onboarding quiz (also used to edit preferences): interests, company, vibe, budget.
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORIES, PICKABLE_CATEGORIES, WENT_WITH } from '@/lib/catalog';
import type { Budget, Prefs, WentWith } from '@/lib/types';

import { Button, Chip, ChipRow, Txt } from './ui';

const BUDGETS: { value: Budget; label: string }[] = [
  { value: 'low', label: 'Under ₹300' },
  { value: 'mid', label: '₹300–600' },
  { value: 'high', label: '₹600–1,000' },
  { value: 'premium', label: '₹1,000+' },
  { value: 'any', label: 'Any' },
];

export function PrefsForm({ initial, submitLabel, onSubmit }: { initial: Prefs; submitLabel: string; onSubmit: (p: Prefs) => void }) {
  const t = useTheme();
  const [name, setName] = useState(initial.name);
  const [categories, setCategories] = useState<string[]>(initial.categories);
  const [purposes, setPurposes] = useState<WentWith[]>(initial.purposes);
  const [budget, setBudget] = useState<Budget>(initial.budget);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <View style={{ gap: Spacing.four }}>
      <View style={styles.q}>
        <Txt style={styles.qText}>What should we call you?</Txt>
        <TextInput
          value={name}
          onChangeText={setName}
          maxLength={40}
          placeholder="Your first name (optional)"
          placeholderTextColor={t.textSecondary}
          style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.card }]}
        />
      </View>
      <View style={styles.q}>
        <Txt style={styles.qText}>Which cafes do you enjoy? (pick any)</Txt>
        <ChipRow>
          <Chip
            label="✨ All"
            selected={categories.length === PICKABLE_CATEGORIES.length}
            onPress={() => setCategories(categories.length === PICKABLE_CATEGORIES.length ? [] : [...PICKABLE_CATEGORIES])}
          />
          {PICKABLE_CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={`${CATEGORIES[c].emoji} ${CATEGORIES[c].label}`}
              selected={categories.includes(c)}
              onPress={() => setCategories(toggle(categories, c))}
            />
          ))}
        </ChipRow>
      </View>
      <View style={styles.q}>
        <Txt style={styles.qText}>Who do you usually go with?</Txt>
        <ChipRow>
          <Chip
            label="✨ All"
            selected={purposes.length === WENT_WITH.length}
            onPress={() => setPurposes(purposes.length === WENT_WITH.length ? [] : WENT_WITH.map((w) => w.value))}
          />
          {WENT_WITH.map((w) => (
            <Chip key={w.value} label={w.label} selected={purposes.includes(w.value)} onPress={() => setPurposes(toggle(purposes, w.value))} />
          ))}
        </ChipRow>
      </View>
      <View style={styles.q}>
        <Txt style={styles.qText}>Usual budget for two</Txt>
        <ChipRow>
          {BUDGETS.map((b) => (
            <Chip key={b.value} label={b.label} selected={budget === b.value} onPress={() => setBudget(b.value)} />
          ))}
        </ChipRow>
      </View>
      <Button
        title={submitLabel}
        onPress={() => onSubmit({ name: name.trim(), categories, purposes, vibe: initial.vibe, budget, onboarded: true })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  q: { gap: Spacing.two },
  qText: { fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: Radius.md, padding: 12, fontSize: 15 , fontFamily: FontFamily.regular},
});
