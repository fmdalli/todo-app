import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

import { ListIcon } from './list-style';
import { Icon, IconButton } from './ui';

const ROW = 64;
const GAP = 8;
const STEP = ROW + GAP;

interface Item {
  id: string;
  label: string;
  color: string;
  icon: string;
}

/**
 * Vertical list whose rows can be dragged by their handle into a new order.
 * Up/down buttons do the same for people who prefer tapping or use a screen reader.
 */
export function ReorderList({ items, onMove }: { items: Item[]; onMove: (id: string, toIndex: number) => void }) {
  const [drag, setDrag] = useState<{ id: string; from: number; dy: number } | null>(null);

  const target = drag ? Math.max(0, Math.min(items.length - 1, Math.round(drag.from + drag.dy / STEP))) : -1;

  return (
    <View style={{ height: items.length * STEP - GAP }}>
      {items.map((item, i) => {
        let offset = 0;
        if (drag) {
          if (item.id === drag.id) offset = drag.dy;
          else if (drag.from < i && i <= target) offset = -STEP;
          else if (target <= i && i < drag.from) offset = STEP;
        }
        return (
          <Row
            key={item.id}
            item={item}
            index={i}
            count={items.length}
            top={i * STEP + offset}
            active={drag?.id === item.id}
            onDrag={(dy) => setDrag({ id: item.id, from: i, dy })}
            onDrop={(dy) => {
              const to = Math.max(0, Math.min(items.length - 1, Math.round(i + dy / STEP)));
              setDrag(null);
              if (to !== i) onMove(item.id, to);
            }}
            onMove={onMove}
          />
        );
      })}
    </View>
  );
}

function Row({
  item,
  index,
  count,
  top,
  active,
  onDrag,
  onDrop,
  onMove,
}: {
  item: Item;
  index: number;
  count: number;
  top: number;
  active: boolean;
  onDrag: (dy: number) => void;
  onDrop: (dy: number) => void;
  onMove: (id: string, toIndex: number) => void;
}) {
  const c = useColors();
  const pan = Gesture.Pan()
    .runOnJS(true)
    .onUpdate((e) => onDrag(e.translationY))
    .onEnd((e) => onDrop(e.translationY))
    .onFinalize((_e, success) => {
      if (!success) onDrop(0);
    });

  return (
    <View
      style={[
        styles.row,
        {
          top,
          backgroundColor: c.surface,
          borderColor: active ? c.accent : c.border,
          zIndex: active ? 10 : 1,
          boxShadow: active ? '0 8px 24px rgba(0,0,0,0.18)' : undefined,
        },
      ]}>
      <ListIcon color={item.color} icon={item.icon} size={32} />
      <Text style={[type.headline, { color: c.text, flex: 1 }]} numberOfLines={1}>
        {item.label}
      </Text>
      <IconButton
        icon="arrow-up"
        label={`${item.label} nach oben`}
        bordered={false}
        onPress={() => index > 0 && onMove(item.id, index - 1)}
      />
      <IconButton
        icon="arrow-down"
        label={`${item.label} nach unten`}
        bordered={false}
        onPress={() => index < count - 1 && onMove(item.id, index + 1)}
      />
      <GestureDetector gesture={pan}>
        <View style={styles.handle} accessibilityLabel={`${item.label} verschieben`} accessible>
          <Icon name="reorder-three" size={28} color={c.textMuted} />
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  handle: { width: 48, height: ROW, alignItems: 'center', justifyContent: 'center', cursor: 'grab' } as never,
});
