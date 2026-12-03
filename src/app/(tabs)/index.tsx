import { StyleSheet, Text, View } from 'react-native';

import { EmptyState, Screen } from '@/components/screen';
import { TaskSections } from '@/components/task-sections';
import { formatLongDate } from '@/lib/dates';
import { todaySections } from '@/lib/sections';
import { useStore } from '@/store/task-store';
import { space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

export default function TodayScreen() {
  const c = useColors();
  const { tasks, today } = useStore();
  const sections = todaySections(tasks, today);

  const dueToday = tasks.filter((t) => t.dueDate && t.dueDate <= today && !t.completedAt).length;
  const doneToday = sections.find((s) => s.key === 'done')?.tasks.length ?? 0;
  const total = dueToday + doneToday;
  const pct = total ? Math.round((doneToday / total) * 100) : 0;

  return (
    <Screen
      title="Heute"
      subtitle={formatLongDate(today)}
      quickAdd={{ due: today }}
      headerExtra={
        total > 0 ? (
          <View
            style={styles.progress}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Fortschritt heute"
            accessibilityValue={{ min: 0, max: total, now: doneToday, text: `${doneToday} von ${total} erledigt` }}>
            <View style={[styles.track, { backgroundColor: c.track }]}>
              <View style={[styles.bar, { width: `${pct}%`, backgroundColor: c.accent }]} />
            </View>
            <Text style={[type.label, { color: c.textMuted }]}>
              {doneToday} von {total} erledigt
            </Text>
          </View>
        ) : null
      }>
      {sections.length > 0 ? (
        <TaskSections sections={sections} />
      ) : (
        <EmptyState title="Nichts mehr für heute" text="Schreib unten einfach los, um eine neue Aufgabe anzulegen." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
});
