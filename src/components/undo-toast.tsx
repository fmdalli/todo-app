import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/store/task-store';
import { MAX_CONTENT_WIDTH, radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

const VISIBLE_MS = 5000;

/** Shows the last action with a "Rückgängig" button for a few seconds. */
export function UndoToast({ bottomOffset = 164 }: { bottomOffset?: number }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { undo, undoLast, dismissUndo } = useStore();

  useEffect(() => {
    if (!undo) return;
    const handle = setTimeout(dismissUndo, VISIBLE_MS);
    return () => clearTimeout(handle);
  }, [undo, dismissUndo]);

  if (!undo) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: bottomOffset + insets.bottom }]}>
      <Animated.View
        key={undo.id}
        entering={FadeInDown.duration(180)}
        exiting={FadeOutDown.duration(150)}
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: c.text }]}>
        <Text style={[type.bodyStrong, { color: c.background, flex: 1 }]} numberOfLines={2}>
          {undo.message}
        </Text>
        <Pressable onPress={undoLast} accessibilityRole="button" style={styles.action} hitSlop={6}>
          <Text style={[type.headline, { color: c.background, textDecorationLine: 'underline' }]}>Rückgängig</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.lg },
  toast: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    minHeight: 56,
    borderRadius: radius.lg,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
  },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.md },
});
