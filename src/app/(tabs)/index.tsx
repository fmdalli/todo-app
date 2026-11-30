import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState, Screen } from '@/components/screen';
import { TaskSections } from '@/components/task-sections';
import { formatLongDate } from '@/lib/dates';
import { todaySections } from '@/lib/sections';
import { useStore } from '@/store/task-store';
import { radius, space, type } from '@/theme/tokens';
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
      onAdd={() => router.push({ pathname: '/new', params: { due: 'today' } })}
      headerExtra={
        total > 0 ? (
          <View
            style={[styles.progress, { backgroundColor: c.surface, borderColor: c.border }]}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Fortschritt heute"
            accessibilityValue={{ min: 0, max: total, now: doneToday, text: `${doneToday} von ${total} erledigt` }}>
            <View style={styles.progressText}>
              <Text style={[type.bodyStrong, { fontSize: 14, color: c.text }]}>Fortschritt heute</Text>
              <Text style={[type.bodyStrong, { fontSize: 14, color: c.textMuted }]}>
                {doneToday} von {total} erledigt
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: c.track }]}>
              <View style={[styles.bar, { width: `${pct}%`, backgroundColor: c.accent }]} />
            </View>
          </View>
        ) : null
      }>
      {sections.length > 0 ? (
        <TaskSections sections={sections} />
      ) : (
        <EmptyState title="Nichts mehr für heute" text="Tippe auf Plus, um eine neue Aufgabe anzulegen." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { borderRadius: radius.lg, borderWidth: 1, padding: space.lg, gap: space.sm },
  progressText: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4 },
});
