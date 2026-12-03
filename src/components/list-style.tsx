import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LIST_COLOR_KEYS, LIST_COLORS, LIST_ICON_NAMES, LIST_ICONS, radius, space, type } from '@/theme/tokens';
import { useColors, useListColor, useScheme } from '@/theme/use-theme';

import { Icon, styles as ui, type IconName } from './ui';

/** Rounded square with the list's icon in its colour. */
export function ListIcon({ color, icon, size = 36 }: { color: string; icon: string; size?: number }) {
  const lc = useListColor(color);
  return (
    <View style={[styles.icon, { width: size, height: size, backgroundColor: lc.soft }]}>
      <Icon name={icon as IconName} size={Math.round(size * 0.55)} color={lc.fg} />
    </View>
  );
}

/** Colour swatches and icon grid for a list. */
export function ListStylePicker({
  color,
  icon,
  onChange,
}: {
  color: string;
  icon: string;
  onChange: (style: { color?: string; icon?: string }) => void;
}) {
  const c = useColors();
  const scheme = useScheme();
  const lc = useListColor(color);
  return (
    <View style={{ gap: space.md }}>
      <Text style={[type.label, { color: c.textMuted }]}>Farbe</Text>
      <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Farbe">
        {LIST_COLOR_KEYS.map((k) => {
          const selected = k === color;
          return (
            <Pressable
              key={k}
              onPress={() => onChange({ color: k })}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={LIST_COLORS[k].name}
              style={({ pressed }) => [
                styles.swatchWrap,
                { borderColor: selected ? c.text : 'transparent' },
                pressed && ui.pressed,
              ]}>
              <View style={[styles.swatch, { backgroundColor: LIST_COLORS[k][scheme].fg }]}>
                {selected ? <Icon name="checkmark" size={18} color={c.background} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={[type.label, { color: c.textMuted }]}>Symbol</Text>
      <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Symbol">
        {LIST_ICONS.map((name) => {
          const selected = name === icon;
          return (
            <Pressable
              key={name}
              onPress={() => onChange({ icon: name })}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={LIST_ICON_NAMES[name]}
              style={({ pressed }) => [
                styles.iconChoice,
                { backgroundColor: selected ? lc.soft : c.background, borderColor: selected ? lc.fg : c.border },
                pressed && ui.pressed,
              ]}>
              <Icon name={name as IconName} size={22} color={selected ? lc.fg : c.text} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  swatchWrap: { width: 48, height: 48, borderRadius: 24, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  iconChoice: { width: 48, height: 48, borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
