import { router } from 'expo-router';
import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, { SwipeDirection, type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { formatDue } from '@/lib/dates';
import { isRepeating, repeatLabel } from '@/lib/repeat';
import { PRIORITY_LABEL, type Task } from '@/lib/types';
import { useStore } from '@/store/task-store';
import { radius, space, TOUCH, type } from '@/theme/tokens';
import { useColors, useListColor } from '@/theme/use-theme';

import { openPostpone } from './postpone-sheet';
import { Icon, styles as ui, type IconName } from './ui';

/**
 * One task. Swipe right to complete, swipe left for "Morgen", "Später" and "Löschen".
 * Screen readers get the same actions through the accessibility actions menu.
 */
export function TaskRow({ task, showList = true }: { task: Task; showList?: boolean }) {
  const c = useColors();
  const { lists, today, toggleComplete, postponeToTomorrow, deleteTask } = useStore();
  const swipeRef = useRef<SwipeableMethods>(null);
  // A drag must not count as a tap (on the web the click fires after the drag ends).
  const lastDrag = useRef(0);
  const markDrag = () => {
    lastDrag.current = Date.now();
  };
  const tapAllowed = () => Date.now() - lastDrag.current > 350;

  const done = !!task.completedAt;
  const overdue = !done && !!task.dueDate && task.dueDate < today;
  const list = lists.find((l) => l.id === task.listId);
  const listName = showList ? list?.name : undefined;
  const listColor = useListColor(list?.color);
  const subDone = task.subtasks.filter((s) => s.done).length;
  const prioColor = done ? c.textDone : c[task.priority];
  const due = formatDue(task.dueDate, task.dueTime, today);

  const run = (fn: () => void) => {
    swipeRef.current?.close();
    fn();
  };

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      friction={1.5}
      leftThreshold={80}
      rightThreshold={60}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableOpenStartDrag={markDrag}
      onSwipeableCloseStartDrag={markDrag}
      onSwipeableWillOpen={markDrag}
      onSwipeableWillClose={markDrag}
      onSwipeableOpen={(direction) => {
        if (direction === SwipeDirection.RIGHT) run(() => toggleComplete(task.id));
      }}
      renderLeftActions={() => (
        <View style={[styles.leftAction, { backgroundColor: c.accent }]}>
          <Icon name={done ? 'arrow-undo' : 'checkmark'} size={24} color={c.onAccent} />
          <Text style={[type.label, { color: c.onAccent }]}>{done ? 'Öffnen' : 'Erledigt'}</Text>
        </View>
      )}
      renderRightActions={() => (
        <View style={styles.rightActions}>
          {!done ? (
            <Pressable
              onPress={() => run(() => postponeToTomorrow(task.id))}
              accessibilityRole="button"
              accessibilityLabel={`${task.title} auf morgen verschieben`}
              style={[styles.rightAction, { backgroundColor: c.accentSoft }]}>
              <Icon name="play-forward" size={22} color={c.accent} />
              <Text style={[type.label, { color: c.accent }]}>Morgen</Text>
            </Pressable>
          ) : null}
          {!done ? (
            <Pressable
              onPress={() => run(() => openPostpone(task.id))}
              accessibilityRole="button"
              accessibilityLabel={`${task.title} auf einen anderen Tag verschieben`}
              style={[styles.rightAction, { backgroundColor: c.surface, borderLeftWidth: 1, borderColor: c.border }]}>
              <Icon name="calendar-outline" size={22} color={c.text} />
              <Text style={[type.label, { color: c.text }]}>Später</Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => run(() => deleteTask(task.id))}
            accessibilityRole="button"
            accessibilityLabel={`${task.title} löschen`}
            style={[styles.rightAction, { backgroundColor: c.danger, borderTopRightRadius: radius.lg, borderBottomRightRadius: radius.lg }]}>
            <Icon name="trash" size={22} color={c.onDanger} />
            <Text style={[type.label, { color: c.onDanger }]}>Löschen</Text>
          </Pressable>
        </View>
      )}
      containerStyle={styles.swipeContainer}
      childrenContainerStyle={{ backgroundColor: c.background }}>
      <View style={[styles.row, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Pressable
          onPress={() => tapAllowed() && toggleComplete(task.id)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={task.title}
          hitSlop={4}
          style={styles.check}>
          <View
            style={[
              styles.checkRing,
              { borderColor: done ? c.accent : c.borderStrong, backgroundColor: done ? c.accent : 'transparent' },
            ]}>
            {done ? <Icon name="checkmark" size={16} color={c.onAccent} /> : null}
          </View>
        </Pressable>

        <Pressable
          onPress={() => tapAllowed() && router.push(`/task/${task.id}`)}
          accessibilityRole="button"
          accessibilityHint="Öffnet die Details"
          accessibilityActions={[
            { name: 'complete', label: done ? 'Wieder öffnen' : 'Erledigt' },
            { name: 'tomorrow', label: 'Auf morgen verschieben' },
            { name: 'later', label: 'Auf anderen Tag verschieben' },
            { name: 'delete', label: 'Löschen' },
          ]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'complete') toggleComplete(task.id);
            if (e.nativeEvent.actionName === 'tomorrow') postponeToTomorrow(task.id);
            if (e.nativeEvent.actionName === 'later') openPostpone(task.id);
            if (e.nativeEvent.actionName === 'delete') deleteTask(task.id);
          }}
          style={({ pressed }) => [styles.body, pressed && ui.pressed]}>
          <Text
            style={[
              type.bodyStrong,
              { color: done ? c.textDone : c.text, textDecorationLine: done ? 'line-through' : 'none' },
            ]}>
            {task.title}
          </Text>
          <View style={styles.meta}>
            <View style={styles.metaItem}>
              <Icon name="calendar-outline" size={14} color={overdue ? c.overdue : c.textMuted} />
              <Text style={[type.meta, { color: overdue ? c.overdue : c.textMuted, fontWeight: overdue ? '700' : '500' }]}>
                {overdue ? `${due} · überfällig` : due}
              </Text>
            </View>
            {task.reminder !== null && task.dueDate && !done ? (
              <View style={styles.metaItem} accessibilityLabel="mit Erinnerung">
                <Icon name="notifications-outline" size={14} color={c.textMuted} />
              </View>
            ) : null}
            {listName && list ? (
              <View style={styles.metaItem}>
                <Icon name={list.icon as IconName} size={14} color={done ? c.textDone : listColor.fg} />
                <Text style={[type.meta, { color: c.textMuted }]}>{listName}</Text>
              </View>
            ) : null}
            {isRepeating(task.repeat) ? (
              <View style={styles.metaItem}>
                <Icon name="repeat" size={14} color={c.textMuted} />
                <Text style={[type.meta, { color: c.textMuted }]}>{repeatLabel(task.repeat)}</Text>
              </View>
            ) : null}
            {task.subtasks.length > 0 ? (
              <View style={styles.metaItem}>
                <Icon name="list" size={14} color={c.textMuted} />
                <Text style={[type.meta, { color: c.textMuted }]}>
                  {subDone}/{task.subtasks.length}
                </Text>
              </View>
            ) : null}
          </View>
        </Pressable>

        <View style={[styles.badge, { borderColor: prioColor }]}>
          <View style={[styles.dot, { backgroundColor: prioColor }]} />
          <Text style={[type.label, { fontSize: 12, color: prioColor }]}>{PRIORITY_LABEL[task.priority]}</Text>
        </View>
      </View>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  swipeContainer: { borderRadius: radius.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xs,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  check: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  checkRing: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minWidth: 0, gap: 6, paddingTop: 11, paddingBottom: 6 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md, rowGap: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badge: {
    marginTop: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  leftAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: space.xl,
    borderRadius: radius.lg,
  },
  rightActions: { flexDirection: 'row' },
  rightAction: { width: 84, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
