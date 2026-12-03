import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Calendar } from '@/components/date-time-sheet';
import { EmptyState, Screen } from '@/components/screen';
import { TaskRow } from '@/components/task-row';
import { PillGroup, styles as ui } from '@/components/ui';
import { formatDueDate, formatShortDate, fromISODate } from '@/lib/dates';
import { countsByDate, upcomingDays } from '@/lib/sections';
import { useStore } from '@/store/task-store';
import { radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

/** What is coming up: the next 7 days at a glance, or a month calendar. */
export default function UpcomingScreen() {
  const c = useColors();
  const { tasks, today } = useStore();
  const [mode, setMode] = useState<'week' | 'month'>('week');
  const [selected, setSelected] = useState<string | null>(null);
  const days = upcomingDays(tasks, today, 14);
  const counts = countsByDate(tasks);
  const day = selected ?? today;
  const dayTasks = tasks.filter((t) => !t.completedAt && t.dueDate === day);
  const weekTotal = days.slice(0, 7).reduce((n, d) => n + d.tasks.length, 0);

  const addFor = (date: string) => router.push({ pathname: '/new', params: { due: date } });

  return (
    <Screen
      title="Demnächst"
      subtitle={weekTotal === 1 ? '1 Aufgabe in den nächsten 7 Tagen' : `${weekTotal} Aufgaben in den nächsten 7 Tagen`}
      onAdd={() => addFor(mode === 'month' ? day : today)}
      headerExtra={
        <PillGroup
          label="Ansicht"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'week', label: '2 Wochen' },
            { value: 'month', label: 'Monat' },
          ]}
        />
      }>
      {mode === 'week' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
            {days.map((d) => {
              const date = fromISODate(d.date);
              const isToday = d.date === today;
              return (
                <Pressable
                  key={d.date}
                  onPress={() => addFor(d.date)}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDueDate(d.date, today)}, ${d.tasks.length} Aufgaben. Neue Aufgabe für diesen Tag`}
                  style={({ pressed }) => [
                    styles.dayChip,
                    { backgroundColor: isToday ? c.accent : c.surface, borderColor: isToday ? c.accent : c.border },
                    pressed && ui.pressed,
                  ]}>
                  <Text style={[type.label, { color: isToday ? c.onAccent : c.textMuted }]}>{WD[date.getDay()]}</Text>
                  <Text style={[type.headline, { color: isToday ? c.onAccent : c.text }]}>{date.getDate()}</Text>
                  <View style={styles.dots}>
                    {Array.from({ length: Math.min(3, d.tasks.length) }, (_, i) => (
                      <View key={i} style={[styles.dot, { backgroundColor: isToday ? c.onAccent : c.accent }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
          {days.map((d) => (
            <View key={d.date} style={{ gap: space.sm }}>
              <Text accessibilityRole="header" style={[type.sectionTitle, { color: c.textMuted }]}>
                {formatDueDate(d.date, today)}
                {d.date > today ? ` · ${formatShortDate(d.date, today)}` : ''} · {d.tasks.length}
              </Text>
              {d.tasks.length ? (
                d.tasks.map((t) => <TaskRow key={t.id} task={t} />)
              ) : (
                <Pressable
                  onPress={() => addFor(d.date)}
                  accessibilityRole="button"
                  accessibilityLabel={`Frei. Aufgabe für ${formatDueDate(d.date, today)} anlegen`}
                  style={({ pressed }) => [styles.free, { borderColor: c.border }, pressed && ui.pressed]}>
                  <Text style={[type.meta, { color: c.textMuted }]}>Frei · tippen, um etwas einzuplanen</Text>
                </Pressable>
              )}
            </View>
          ))}
        </>
      ) : (
        <>
          <View style={[styles.calendar, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Calendar value={day} onChange={setSelected} marks={counts} />
          </View>
          <View style={{ gap: space.sm }}>
            <Text accessibilityRole="header" style={[type.sectionTitle, { color: c.textMuted }]}>
              {formatDueDate(day, today)} · {formatShortDate(day, today)} · {dayTasks.length}
            </Text>
            {dayTasks.length ? (
              dayTasks.map((t) => <TaskRow key={t.id} task={t} />)
            ) : (
              <EmptyState title="Nichts geplant" text="Tippe auf Plus, um für diesen Tag etwas einzuplanen." />
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  strip: { gap: space.sm, paddingVertical: 2 },
  dayChip: { width: 56, paddingVertical: space.sm, borderRadius: radius.lg, borderWidth: 1.5, alignItems: 'center', gap: 2 },
  dots: { flexDirection: 'row', gap: 3, height: 6, alignItems: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3 },
  free: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radius.lg, padding: space.md, minHeight: 48, justifyContent: 'center' },
  calendar: { borderRadius: radius.xl, borderWidth: 1, padding: space.md },
});
