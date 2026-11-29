import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type TextStyle, type StyleProp, type ViewStyle } from 'react-native';

import { fontFor, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Chip({
  label,
  selected,
  onPress,
  small,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  small?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? 'transparent' : t.card,
          borderColor: selected ? 'transparent' : t.border,
          opacity: pressed ? 0.75 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}>
      {selected && <LinearGradient colors={t.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      <Text style={[styles.chipText, small && styles.chipSmall, small && { fontSize: 13 }, { color: selected ? t.onGradient : t.text }, withFont(styles.chipText)]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipRow({ children, wrap = true }: { children: ReactNode; wrap?: boolean }) {
  return <View style={[styles.chipRow, wrap && { flexWrap: 'wrap' }]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = { primary: 'transparent', secondary: t.primarySoft, danger: t.danger, ghost: 'transparent' }[variant];
  const fg = variant === 'primary' ? t.onGradient : variant === 'danger' ? '#FFFFFF' : variant === 'secondary' ? t.primary : t.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        variant === 'primary' && !disabled && { shadowColor: t.gradient[1], shadowOpacity: t.isDark ? 0.35 : 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
        style,
      ]}>
      {variant === 'primary' && (
        <LinearGradient colors={t.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: Radius.pill }]} />
      )}
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[styles.buttonText, { color: fg }, withFont(styles.buttonText)]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const t = useTheme();
  const base = [
    styles.card,
    { backgroundColor: t.card, borderColor: t.isDark ? t.border : 'transparent', shadowColor: t.shadow, shadowOpacity: t.isDark ? 0 : 0.07 },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] }]}>
      {children}
    </Pressable>
  );
}

export function Txt({
  children,
  variant = 'body',
  color,
  style,
  numberOfLines,
  onPress,
}: {
  children: ReactNode;
  variant?: 'title' | 'heading' | 'body' | 'small' | 'label';
  color?: 'secondary' | 'primary' | 'danger' | 'success';
  style?: StyleProp<any>;
  numberOfLines?: number;
  onPress?: () => void;
}) {
  const t = useTheme();
  const c = color === 'secondary' ? t.textSecondary : color === 'primary' ? t.primary : color === 'danger' ? t.danger : color === 'success' ? t.success : variant === 'label' ? t.label : t.text;
  return (
    <Text numberOfLines={numberOfLines} onPress={onPress} style={[textStyles[variant], { color: c }, style, withFont([textStyles[variant], style])]}>
      {children}
    </Text>
  );
}

/** Pick the Plus Jakarta Sans file matching the final fontWeight (and drop the weight so it isn't synthesised twice). */
export function withFont(style: StyleProp<TextStyle>): TextStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  return { fontFamily: fontFor(flat.fontWeight), fontWeight: 'normal' };
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          size={size}
          color={t.star}
          name={value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline'}
        />
      ))}
    </View>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.two }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable key={i} onPress={() => onChange(i)} accessibilityLabel={`${i} star${i > 1 ? 's' : ''}`} hitSlop={6}>
          <Ionicons size={34} color={t.star} name={value >= i ? 'star' : 'star-outline'} />
        </Pressable>
      ))}
    </View>
  );
}

export function Banner({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: tone === 'warn' ? t.backgroundSelected : t.primarySoft, borderColor: 'transparent' },
      ]}>
      <Txt variant="small">{children}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  chipSmall: { paddingHorizontal: 11, paddingVertical: 6 },
  chipText: { fontSize: 14, fontWeight: '700', paddingHorizontal: 15, paddingVertical: 9 },
  chipRow: { flexDirection: 'row', gap: Spacing.two },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 13,
    borderRadius: Radius.pill,
    minHeight: 50,
  },
  buttonText: { fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  banner: { borderRadius: Radius.md, borderWidth: 1, padding: Spacing.three },
});

const textStyles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  heading: { fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.2 },
});
