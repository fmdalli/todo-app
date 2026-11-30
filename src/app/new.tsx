import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, Pill, PillGroup } from '@/components/ui';
import { addDays, formatDue, formatDueDate, nextMonday } from '@/lib/dates';
import { parseQuickAdd } from '@/lib/quick-add';
import { PRIORITY_LABEL, REPEAT_LABEL, type Priority, type Repeat } from '@/lib/types';
import { useStore } from '@/store/task-store';
import { MAX_CONTENT_WIDTH, radius, space, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

type DueChoice = 'today' | 'tomorrow' | 'nextweek' | 'none';

export default function NewTaskScreen() {
  const c = useColors();
  const params = useLocalSearchParams<{ due?: string; list?: string }>();
  const { lists, today, addTask, ensureList } = useStore();

  const [text, setText] = useState('');
  // `undefined` = not chosen by hand, so the value recognised in the text is used.
  const [dueOverride, setDueOverride] = useState<string | null | undefined>(undefined);
  const [prioOverride, setPrioOverride] = useState<Priority | undefined>(undefined);
  const [listOverride, setListOverride] = useState<string | null | undefined>(undefined);
  const [repeatOverride, setRepeatOverride] = useState<Repeat | undefined>(undefined);

  const parsed = parseQuickAdd(text, new Date(), lists.map((l) => l.name));
  const defaultList = lists.some((l) => l.id === params.list) ? (params.list as string) : null;

  const dueDate = dueOverride !== undefined ? dueOverride : parsed.dueDate ?? (params.due === 'today' ? today : null);
  const priority = prioOverride ?? parsed.priority ?? 'medium';
  const repeat = repeatOverride ?? parsed.repeat ?? 'none';
  const parsedListId = parsed.listName ? lists.find((l) => l.name === parsed.listName)?.id ?? `new:${parsed.listName}` : undefined;
  const listId = listOverride !== undefined ? listOverride : parsedListId ?? defaultList;
  const title = parsed.title || text.trim();

  const dueChoices: { value: DueChoice; label: string; date: string | null }[] = [
    { value: 'today', label: 'Heute', date: today },
    { value: 'tomorrow', label: 'Morgen', date: addDays(today, 1) },
    { value: 'nextweek', label: 'Nächste Woche', date: nextMonday(today) },
    { value: 'none', label: 'Ohne Datum', date: null },
  ];
  const customDue = dueDate !== null && !dueChoices.some((d) => d.date === dueDate);

  const save = () => {
    if (!title) return;
    const finalListId = listId?.startsWith('new:') ? ensureList(listId.slice(4)) : listId;
    addTask({ title, dueDate, dueTime: parsed.dueTime, priority, repeat, listId: finalListId });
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
                    parsed.repeat ? REPEAT_LABEL[parsed.repeat] : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            ) : null}

            <View style={{ gap: space.sm }}>
              <Text style={[type.label, { color: c.textMuted }]}>Fällig</Text>
              <View style={styles.wrapRow}>
                {dueChoices.map((d) => (
                  <Pill key={d.value} label={d.label} selected={!customDue && d.date === dueDate} onPress={() => setDueOverride(d.date)} />
                ))}
                {customDue && dueDate ? <Pill label={formatDueDate(dueDate, today)} selected onPress={() => {}} icon="calendar-outline" /> : null}
              </View>
              {parsed.dueTime ? (
                <Text style={[type.meta, { color: c.textMuted }]}>Uhrzeit: {parsed.dueTime} Uhr</Text>
              ) : null}
            </View>

            <PillGroup
              label="Priorität"
              value={priority}
              onChange={setPrioOverride}
              options={(['high', 'medium', 'low'] as const).map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))}
            />

            <View style={{ gap: space.sm }}>
              <Text style={[type.label, { color: c.textMuted }]}>Liste</Text>
              <View style={styles.wrapRow}>
                <Pill label="Keine" selected={listId === null} onPress={() => setListOverride(null)} />
                {lists.map((l) => (
                  <Pill key={l.id} label={l.name} selected={listId === l.id} onPress={() => setListOverride(l.id)} />
                ))}
                {listId?.startsWith('new:') ? <Pill label={`${listId.slice(4)} (neu)`} selected onPress={() => {}} /> : null}
              </View>
            </View>

            <PillGroup
              label="Wiederholen"
              value={repeat}
              onChange={setRepeatOverride}
              options={(['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'] as const).map((r) => ({
                value: r,
                label: REPEAT_LABEL[r],
              }))}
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
