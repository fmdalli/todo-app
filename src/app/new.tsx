import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DueField, ListField, ReminderField, RepeatField } from '@/components/task-fields';
import { Button, Icon, Pill, PillGroup } from '@/components/ui';
import { addDays, formatDue, nextMonday } from '@/lib/dates';
import { parseQuickAdd } from '@/lib/quick-add';
import { firstOccurrence, repeatLabel } from '@/lib/repeat';
import { PRIORITY_LABEL, type Priority, type Repeat } from '@/lib/types';
import { useStore } from '@/store/task-store';
import { MAX_CONTENT_WIDTH, radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

export default function NewTaskScreen() {
  const c = useColors();
  // `title`, `text` and `url` arrive when something is shared into the app (web app share target).
  const params = useLocalSearchParams<{ due?: string; list?: string; title?: string; text?: string; url?: string }>();
  const { lists, today, addTask, ensureList } = useStore();

  const shared = [params.title, params.text].filter(Boolean).join(' ').trim();
  const [text, setText] = useState(shared.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 300));
  const sharedNotes = params.url ?? (params.text?.match(/https?:\/\/\S+/)?.[0] ?? '');
  // `undefined` = not chosen by hand, so the value recognised in the text is used.
  const [dueOverride, setDueOverride] = useState<string | null | undefined>(undefined);
  const [timeOverride, setTimeOverride] = useState<string | null | undefined>(undefined);
  const [reminderOverride, setReminderOverride] = useState<number | null | undefined>(undefined);
  const [prioOverride, setPrioOverride] = useState<Priority | undefined>(undefined);
  const [listOverride, setListOverride] = useState<string | null | undefined>(undefined);
  const [repeatOverride, setRepeatOverride] = useState<Repeat | undefined>(undefined);

  const parsed = parseQuickAdd(text, new Date(), lists.map((l) => l.name));
  const defaultList = lists.some((l) => l.id === params.list) ? (params.list as string) : null;

  const dueDate = dueOverride !== undefined ? dueOverride : parsed.dueDate ?? (params.due && /^\d{4}-\d{2}-\d{2}$/.test(params.due) ? params.due : params.due === 'today' ? today : null);
  const dueTime = timeOverride !== undefined ? timeOverride : parsed.dueTime;
  const reminder = reminderOverride !== undefined ? reminderOverride : dueTime ? 0 : null;
  const priority = prioOverride ?? parsed.priority ?? 'medium';
  const repeat = repeatOverride ?? parsed.repeat ?? 'none';
  const parsedListId = parsed.listName ? lists.find((l) => l.name === parsed.listName)?.id ?? `new:${parsed.listName}` : undefined;
  const listId = listOverride !== undefined ? listOverride : parsedListId ?? defaultList;
  const title = parsed.title || text.trim();

  const dueChoices = [
    { label: 'Heute', date: today },
    { label: 'Morgen', date: addDays(today, 1) },
    { label: 'Nächste Woche', date: nextMonday(today) },
    { label: 'Ohne Datum', date: null },
  ];

  const save = () => {
    if (!title) return;
    const finalListId = listId?.startsWith('new:') ? ensureList(listId.slice(4)) : listId;
    addTask({ title, notes: sharedNotes, dueDate, dueTime: dueDate ? dueTime : null, priority, repeat, reminder: dueDate ? reminder : null, listId: finalListId });
    router.back();
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: c.surface }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>
            <View style={styles.header}>
              <Text style={[type.title, { color: c.text }]} accessibilityRole="header">
                Neue Aufgabe
              </Text>
              <Button label="Abbrechen" variant="secondary" onPress={() => router.back()} style={styles.cancel} />
            </View>

            <View style={{ gap: 6 }}>
              <Text nativeID="title-label" style={[type.label, { color: c.textMuted }]}>
                Was ist zu tun?
              </Text>
              <TextInput
                autoFocus
                value={text}
                onChangeText={setText}
                onSubmitEditing={save}
                returnKeyType="done"
                placeholder="z. B. Zahnarzt morgen 10 Uhr !hoch #Privat"
                placeholderTextColor={c.textMuted}
                accessibilityLabel="Was ist zu tun?"
                accessibilityLabelledBy="title-label"
                style={[styles.input, { color: c.text, borderColor: c.borderStrong, backgroundColor: c.background }]}
              />
              <Text style={[type.meta, { color: c.textMuted }]}>
                Tipp: Datum, Uhrzeit, !hoch, #Liste und „jede Woche“ werden automatisch erkannt.
              </Text>
            </View>

            {parsed.tokens.length > 0 ? (
              <View style={[styles.recognised, { backgroundColor: c.accentSoft }]} accessibilityLiveRegion="polite">
                <Icon name="sparkles-outline" size={18} color={c.accent} />
                <Text style={[type.meta, { color: c.text, flex: 1 }]}>
                  <Text style={{ fontWeight: '700' }}>Erkannt: </Text>
                  {[
                    parsed.dueDate || parsed.dueTime ? formatDue(parsed.dueDate, parsed.dueTime, today) : null,
                    parsed.priority ? `Priorität ${PRIORITY_LABEL[parsed.priority]}` : null,
                    parsed.listName ? `Liste ${parsed.listName}${parsedListId?.startsWith('new:') ? ' (neu)' : ''}` : null,
                    parsed.repeat ? repeatLabel(parsed.repeat) : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            ) : null}

            <DueField
              date={dueDate}
              time={dueTime}
              chips={dueChoices}
              onChange={(d, t) => {
                setDueOverride(d);
                setTimeOverride(t);
              }}
            />

            <ReminderField value={reminder} onChange={setReminderOverride} hasDate={dueDate !== null} hasTime={dueTime !== null} />

            <PillGroup
              label="Priorität"
              value={priority}
              onChange={setPrioOverride}
              options={(['high', 'medium', 'low'] as const).map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))}
            />

            <ListField
              value={listId}
              onChange={setListOverride}
              extra={listId?.startsWith('new:') ? <Pill label={`${listId.slice(4)} (neu)`} selected onPress={() => {}} /> : null}
            />

            <RepeatField
              value={repeat}
              onChange={(r) => {
                setRepeatOverride(r);
                if (r !== 'none' && (dueDate === null || r.startsWith('days:') || r.startsWith('monthday:') || r === 'weekdays')) {
                  setDueOverride(firstOccurrence(r, dueDate ?? today));
                }
              }}
            />

            <Button label="Aufgabe hinzufügen" icon="add" onPress={save} disabled={!title} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: space.xl, paddingBottom: 48 },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', gap: space.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  cancel: { minHeight: 44, paddingHorizontal: space.lg },
  input: { minHeight: 52, borderRadius: radius.md, borderWidth: 1.5, paddingHorizontal: 14, fontSize: 17 },
  recognised: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
