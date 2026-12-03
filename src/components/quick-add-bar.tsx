import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';

import { formatDue } from '@/lib/dates';
import { parseQuickAdd } from '@/lib/quick-add';
import { firstOccurrence, repeatLabel } from '@/lib/repeat';
import { PRIORITY_LABEL } from '@/lib/types';
import { useStore } from '@/store/task-store';
import { MAX_CONTENT_WIDTH, radius, space, type } from '@/theme/tokens';
import { useColors, useListColor } from '@/theme/use-theme';

import { Icon, styles as ui } from './ui';

export interface QuickAddDefaults {
  /** Due date for tasks typed without a date (ISO date), `null` for none. */
  due?: string | null;
  /** List for tasks typed without "#Liste". */
  listId?: string | null;
}

/**
 * Always-visible input at the bottom of the main screens. Type and press enter:
 * "Zahnarzt morgen 10 Uhr !hoch #Privat" is split into title, date, priority and list,
 * and the recognised parts are shown as chips while typing.
 */
export function QuickAddBar({ due = null, listId = null }: QuickAddDefaults) {
  const c = useColors();
  const { lists, today, addTask, ensureList } = useStore();
  const [text, setText] = useState('');
  const input = useRef<TextInputInstance>(null);

  const parsed = parseQuickAdd(text, new Date(), lists.map((l) => l.name));
  const title = parsed.title || text.trim();
  const existingList = parsed.listName ? lists.find((l) => l.name === parsed.listName) : undefined;
  const prioTone = parsed.priority === 'high' ? c.high : parsed.priority === 'low' ? c.low : c.medium;
  const listColor = useListColor(existingList?.color);

  const chips: { key: string; label: string; fg: string; bg: string }[] = [];
  if (parsed.dueDate || parsed.dueTime) {
    chips.push({ key: 'due', label: formatDue(parsed.dueDate ?? due ?? today, parsed.dueTime, today), fg: c.accent, bg: c.accentSoft });
  }
  if (parsed.priority) chips.push({ key: 'prio', label: PRIORITY_LABEL[parsed.priority], fg: prioTone, bg: c.field });
  if (parsed.listName) {
    chips.push({
      key: 'list',
      label: existingList ? parsed.listName : `${parsed.listName} (neu)`,
      fg: existingList ? listColor.fg : c.text,
      bg: existingList ? listColor.soft : c.field,
    });
  }
  if (parsed.repeat) chips.push({ key: 'repeat', label: repeatLabel(parsed.repeat), fg: c.text, bg: c.field });

  const save = () => {
    if (!title) return;
    const repeat = parsed.repeat ?? 'none';
    let dueDate = parsed.dueDate ?? (parsed.dueTime ? (due ?? today) : due);
    if (repeat !== 'none' && !dueDate) dueDate = firstOccurrence(repeat, today);
    const dueTime = dueDate ? parsed.dueTime : null;
    const finalList = parsed.listName ? (existingList?.id ?? ensureList(parsed.listName)) : listId;
    addTask({
      title,
      notes: '',
      dueDate,
      dueTime,
      priority: parsed.priority ?? 'medium',
      repeat,
      reminder: dueDate && dueTime ? 0 : null,
      listId: finalList,
    });
    setText('');
    AccessibilityInfo.announceForAccessibility?.(`${title} hinzugefügt`);
    // Keep the keyboard open so several tasks can be typed in a row.
    input.current?.focus();
  };

  const moreOptions = () => {
    const params: Record<string, string> = {};
    if (text.trim()) params.title = text.trim();
    if (due) params.due = due;
    if (listId) params.list = listId;
    setText('');
    router.push({ pathname: '/new', params });
  };

  return (
    <View style={[styles.wrap, { backgroundColor: c.background }]}>
      <View style={styles.column}>
        {chips.length > 0 ? (
          <View style={styles.chips} accessibilityLiveRegion="polite" accessibilityLabel={`Erkannt: ${chips.map((ch) => ch.label).join(', ')}`}>
            {chips.map((ch) => (
              <View key={ch.key} style={[styles.chip, { backgroundColor: ch.bg }]}>
                <Text style={[type.label, { fontSize: 12, color: ch.fg }]}>{ch.label}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <View style={[styles.bar, { backgroundColor: c.field, borderColor: text ? c.text : c.border }]}>
          <Pressable
            onPress={moreOptions}
            accessibilityRole="button"
            accessibilityLabel="Neue Aufgabe mit allen Optionen"
            hitSlop={4}
            style={({ pressed }) => [styles.sideButton, pressed && ui.pressed]}>
            <Icon name="options-outline" size={22} color={c.textMuted} />
          </Pressable>
          <TextInput
            ref={input}
            value={text}
            onChangeText={setText}
            onSubmitEditing={save}
            submitBehavior="submit"
            returnKeyType="done"
            placeholder="Neue Aufgabe …"
            placeholderTextColor={c.textMuted}
            accessibilityLabel="Neue Aufgabe"
            accessibilityHint="Datum, Uhrzeit, !hoch und #Liste werden automatisch erkannt"
            style={[styles.input, { color: c.text }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
          />
          <Pressable
            onPress={save}
            disabled={!title}
            accessibilityRole="button"
            accessibilityLabel="Aufgabe hinzufügen"
            accessibilityState={{ disabled: !title }}
            style={({ pressed }) => [
              styles.send,
              { backgroundColor: title ? c.accent : c.track },
              pressed && ui.pressed,
            ]}>
            <Icon name={title ? 'arrow-up' : 'add'} size={22} color={title ? c.onAccent : c.textMuted} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.sm },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    paddingLeft: 4,
    paddingRight: 6,
    gap: 2,
  },
  sideButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '500', paddingVertical: 12 },
  send: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
