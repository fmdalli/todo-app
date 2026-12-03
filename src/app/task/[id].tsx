import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostponeSheet } from '@/components/postpone-sheet';
import { EmptyState } from '@/components/screen';
import { DueField, ListField, ReminderField, RepeatField } from '@/components/task-fields';
import { Button, Icon, IconButton, PillGroup, styles as ui } from '@/components/ui';
import { addDays, formatDue, nextMonday } from '@/lib/dates';
import { firstOccurrence, isRepeating, repeatLabel } from '@/lib/repeat';
import { PRIORITY_LABEL } from '@/lib/types';
import { useStore } from '@/store/task-store';
import { MAX_CONTENT_WIDTH, radius, space, TOUCH, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

export default function TaskDetailScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { today } = store;
  const task = store.tasks.find((t) => t.id === id);

  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [newSubtask, setNewSubtask] = useState('');
  const [postponing, setPostponing] = useState(false);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!task) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
        <View style={styles.column}>
          <IconButton icon="chevron-back" label="Zurück" onPress={back} bordered={false} />
          <EmptyState title="Aufgabe nicht gefunden" text="Sie wurde vielleicht gelöscht." />
        </View>
      </SafeAreaView>
    );
  }

  const done = !!task.completedAt;
  const update = (patch: Parameters<typeof store.updateTask>[1]) => store.updateTask(task.id, patch);

  const dueChoices = [
    { label: 'Heute', date: today },
    { label: 'Morgen', date: addDays(today, 1) },
    { label: 'Nächste Woche', date: nextMonday(today) },
    { label: 'Ohne Datum', date: null },
  ];

  const addSub = () => {
    store.addSubtask(task.id, newSubtask);
    setNewSubtask('');
  };

  const inputStyle = [styles.input, { color: c.text, borderColor: c.borderStrong, backgroundColor: c.background }];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>
            <View style={styles.header}>
              <View style={{ marginLeft: -10 }}>
                <IconButton icon="chevron-back" label="Zurück" onPress={back} bordered={false} />
              </View>
              <Text style={[type.label, { color: c.textMuted, flex: 1 }]}>
                {formatDue(task.dueDate, task.dueTime, today)}
                {isRepeating(task.repeat) ? ` · ${repeatLabel(task.repeat)}` : ''}
              </Text>
              <IconButton
                icon="trash-outline"
                label="Aufgabe löschen"
                onPress={() => {
                  store.deleteTask(task.id);
                  back();
                }}
              />
            </View>

            <TextInput
              value={title}
              onChangeText={(t) => {
                setTitle(t);
                if (t.trim()) update({ title: t });
              }}
              multiline
              accessibilityLabel="Titel"
              style={[type.title, styles.titleInput, { color: c.text, textDecorationLine: done ? 'line-through' : 'none' }]}
            />

            <View style={styles.row}>
              <Button
                label={done ? 'Wieder öffnen' : 'Erledigt'}
                icon={done ? 'arrow-undo' : 'checkmark'}
                onPress={() => store.toggleComplete(task.id)}
                style={{ flex: 1 }}
              />
              {!done ? (
                <Button
                  label="Später …"
                  icon="play-forward"
                  variant="secondary"
                  onPress={() => setPostponing(true)}
                  style={{ flex: 1 }}
                />
              ) : null}
            </View>

            {/* Subtasks */}
            <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
              <Text style={[type.sectionTitle, { color: c.textMuted }]} accessibilityRole="header">
                Unteraufgaben · {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
              </Text>
              {task.subtasks.map((st) => (
                <View key={st.id} style={styles.subRow}>
                  <Pressable
                    onPress={() => store.toggleSubtask(task.id, st.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: st.done }}
                    accessibilityLabel={st.title}
                    style={({ pressed }) => [styles.subCheck, pressed && ui.pressed]}>
                    <View
                      style={[
                        styles.box,
                        { borderColor: st.done ? c.accent : c.borderStrong, backgroundColor: st.done ? c.accent : 'transparent' },
                      ]}>
                      {st.done ? <Icon name="checkmark" size={14} color={c.onAccent} /> : null}
                    </View>
                    <Text
                      style={[
                        type.body,
                        { flex: 1, color: st.done ? c.textDone : c.text, textDecorationLine: st.done ? 'line-through' : 'none' },
                      ]}>
                      {st.title}
                    </Text>
                  </Pressable>
                  <IconButton icon="close" label={`${st.title} entfernen`} onPress={() => store.removeSubtask(task.id, st.id)} bordered={false} />
                </View>
              ))}
              <View style={styles.inputRow}>
                <TextInput
                  value={newSubtask}
                  onChangeText={setNewSubtask}
                  onSubmitEditing={addSub}
                  placeholder="Unteraufgabe hinzufügen"
                  placeholderTextColor={c.textMuted}
                  accessibilityLabel="Neue Unteraufgabe"
                  returnKeyType="done"
                  submitBehavior="submit"
                  style={[inputStyle, { flex: 1 }]}
                />
                <IconButton icon="add" label="Unteraufgabe hinzufügen" onPress={addSub} />
              </View>
            </View>

            <DueField
              date={task.dueDate}
              time={task.dueTime}
              chips={dueChoices}
              onChange={(dueDate, dueTime) =>
                update({
                  dueDate,
                  dueTime,
                  // Setting a time for the first time turns on a reminder at that time.
                  ...(dueTime && !task.dueTime && task.reminder === null ? { reminder: 0 } : null),
                })
              }
            />

            <ReminderField
              value={task.reminder}
              onChange={(reminder) => update({ reminder })}
              hasDate={task.dueDate !== null}
              hasTime={task.dueTime !== null}
            />

            <PillGroup
              label="Priorität"
              value={task.priority}
              onChange={(priority) => update({ priority })}
              options={(['high', 'medium', 'low'] as const).map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))}
            />

            <ListField value={task.listId} onChange={(listId) => update({ listId })} />

            <RepeatField
              value={task.repeat}
              onChange={(repeat) =>
                update({
                  repeat,
                  dueDate:
                    repeat !== 'none' && (!task.dueDate || repeat.startsWith('days:') || repeat.startsWith('monthday:') || repeat === 'weekdays')
                      ? firstOccurrence(repeat, task.dueDate ?? today)
                      : task.dueDate,
                })
              }
            />

            <View style={{ gap: 6 }}>
              <Text style={[type.label, { color: c.textMuted }]}>Notizen</Text>
              <TextInput
                value={notes}
                onChangeText={(t) => {
                  setNotes(t);
                  update({ notes: t });
                }}
                multiline
                placeholder="Details, Links, Gedanken …"
                placeholderTextColor={c.textMuted}
                accessibilityLabel="Notizen"
                style={[inputStyle, styles.notes]}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <PostponeSheet taskId={postponing ? task.id : null} onClose={() => setPostponing(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.xl, paddingBottom: 140 },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', gap: space.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  titleInput: { padding: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  card: { borderRadius: radius.xl, borderWidth: 1, padding: space.lg, gap: space.xs },
  subRow: { flexDirection: 'row', alignItems: 'center' },
  subCheck: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TOUCH },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 48, borderRadius: radius.md, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 16 },
  notes: { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
  small: { minHeight: 44, paddingHorizontal: space.md },
});
