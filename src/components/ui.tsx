import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useColors } from '@/theme/use-theme';
import { radius, space, TOUCH, type } from '@/theme/tokens';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  return <Ionicons name={name} size={size} color={color} accessibilityElementsHidden importantForAccessibility="no" />;
}

/** Round icon-only button with a 44 pt touch target. */
export function IconButton({
  icon,
  label,
  onPress,
  bordered = true,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  bordered?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [
        styles.iconButton,
        bordered && { borderWidth: 1.5, borderColor: c.border, backgroundColor: c.surface },
        pressed && styles.pressed,
      ]}>
      <Icon name={icon} size={22} color={c.text} />
    </Pressable>
  );
}

/** Selectable chip used for due date, priority, list and repeat choices. */
export function Pill({ label, selected, onPress, icon }: { label: string; selected: boolean; onPress: () => void; icon?: IconName }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.pill,
        {
          borderColor: selected ? c.accent : c.border,
          backgroundColor: selected ? c.accent : c.surface,
        },
        pressed && styles.pressed,
      ]}>
      {icon ? <Icon name={icon} size={16} color={selected ? c.onAccent : c.text} /> : null}
      <Text style={[type.label, { fontSize: 14, color: selected ? c.onAccent : c.text }]}>{label}</Text>
    </Pressable>
  );
}

export function PillGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const c = useColors();
  return (
    <View style={{ gap: space.sm }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[type.label, { color: c.textMuted }]}>{label}</Text>
      <View style={styles.wrapRow}>
        {options.map((o) => (
          <Pill key={o.value} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
        ))}
      </View>
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const bg = disabled ? c.track : variant === 'primary' ? c.accent : variant === 'danger' ? c.danger : c.surface;
  const fg = disabled ? c.textMuted : variant === 'primary' ? c.onAccent : variant === 'danger' ? c.onDanger : c.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg },
        variant === 'secondary' && { borderWidth: 1.5, borderColor: c.border },
        pressed && styles.pressed,
        style,
      ]}>
      {icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <Text style={[type.headline, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }, style]}>{children}</View>;
}

export const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  iconButton: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  button: {
    minHeight: 52,
    borderRadius: radius.lg,
    paddingHorizontal: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: space.lg, gap: space.md },
});
