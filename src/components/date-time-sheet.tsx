import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addDays, fromISODate, nextMonday, toISODate } from '@/lib/dates';
import { useStore } from '@/store/task-store';
import { radius, space, TOUCH, type } from '@/theme/tokens';
import { useColors } from '@/theme/use-theme';

import { Button, Icon, IconButton, Pill, styles as ui } from './ui';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WEEK_HEADER = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const QUICK_TIMES = ['08:00', '09:00', '12:00', '15:00', '18:00', '20:00'];

const pad = (n: number) => String(n).padStart(2, '0');

/** The 42 days (6 weeks, Monday first) shown for a month. */
function monthGrid(year: number, month: number): string[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, i) => toISODate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
}

/** Month calendar, usable on its own (Demnächst view) and inside the sheet. */
export function Calendar({
  value,
  onChange,
  marks,
}: {
  value: string | null;
  onChange: (date: string) => void;
  /** Number of tasks per date, shown as a dot. */
  marks?: Record<string, number>;
}) {
  const c = useColors();
  const { today } = useStore();
  const base = fromISODate(value ?? today);
  const [cursor, setCursor] = useState({ y: base.getFullYear(), m: base.getMonth() });
  // Jump to the month of a newly chosen date (e.g. after tapping "Nächste Woche").
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    if (value) {
      const d = fromISODate(value);
      setCursor({ y: d.getFullYear(), m: d.getMonth() });
    }
  }

  const shift = (delta: number) => {
    const d = new Date(cursor.y, cursor.m + delta, 1);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
  };
  const days = monthGrid(cursor.y, cursor.m);
  // Drop the 6th week when it lies completely in the next month.
  const visible = fromISODate(days[35]).getMonth() !== cursor.m ? days.slice(0, 35) : days;

  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.monthRow}>
        <IconButton icon="chevron-back" label="Vorheriger Monat" onPress={() => shift(-1)} bordered={false} />
        <Text style={[type.headline, { color: c.text }]} accessibilityLiveRegion="polite">
          {MONTHS[cursor.m]} {cursor.y}
        </Text>
        <IconButton icon="chevron-forward" label="Nächster Monat" onPress={() => shift(1)} bordered={false} />
      </View>
      <View style={styles.week}>
        {WEEK_HEADER.map((d) => (
          <Text key={d} style={[type.label, styles.headCell, { color: c.textMuted }]}>
            {d}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {visible.map((iso) => {
          const d = fromISODate(iso);
          const inMonth = d.getMonth() === cursor.m;
          const selected = iso === value;
          const isToday = iso === today;
          const count = marks?.[iso] ?? 0;
          return (
            <Pressable
              key={iso}
              onPress={() => onChange(iso)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${d.getDate()}. ${MONTHS[d.getMonth()]}${isToday ? ', heute' : ''}${count ? `, ${count} Aufgaben` : ''}`}
              style={({ pressed }) => [styles.cell, pressed && ui.pressed]}>
              <View
                style={[
                  styles.day,
                  selected && { backgroundColor: c.accent },
                  !selected && isToday && { borderWidth: 2, borderColor: c.accent },
                ]}>
                <Text
                  style={[
                    type.bodyStrong,
                    { color: selected ? c.onAccent : inMonth ? c.text : c.textDone, fontWeight: isToday || selected ? '800' : '600' },
                  ]}>
                  {d.getDate()}
                </Text>
              </View>
              <View style={[styles.mark, { backgroundColor: count ? (selected ? c.accent : c.textMuted) : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Hour and minute stepper plus common times. */
export function TimePicker({ value, onChange }: { value: string | null; onChange: (time: string | null) => void }) {
  const c = useColors();
  const [h, m] = (value ?? '09:00').split(':').map(Number);
  const set = (hours: number, minutes: number) => onChange(`${pad((hours + 24) % 24)}:${pad((minutes + 60) % 60)}`);

  return (
    <View style={{ gap: space.sm }}>
      <View style={ui.wrapRow}>
        <Pill label="Ohne Uhrzeit" selected={value === null} onPress={() => onChange(null)} />
        {QUICK_TIMES.map((t) => (
          <Pill key={t} label={t} selected={value === t} onPress={() => onChange(t)} />
        ))}
      </View>
      {value !== null ? (
        <View style={styles.stepperRow} accessibilityLabel={`Uhrzeit ${value} Uhr`}>
          <View style={styles.stepper}>
            <IconButton icon="remove" label="Eine Stunde früher" onPress={() => set(h - 1, m)} />
            <Text style={[type.title, styles.timeText, { color: c.text }]}>{pad(h)}</Text>
            <IconButton icon="add" label="Eine Stunde später" onPress={() => set(h + 1, m)} />
          </View>
          <Text style={[type.title, { color: c.text }]}>:</Text>
          <View style={styles.stepper}>
            <IconButton icon="remove" label="Fünf Minuten früher" onPress={() => set(h, Math.ceil(m / 5) * 5 - 5)} />
            <Text style={[type.title, styles.timeText, { color: c.text }]}>{pad(m)}</Text>
            <IconButton icon="add" label="Fünf Minuten später" onPress={() => set(h, Math.floor(m / 5) * 5 + 5)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Bottom sheet to pick a due date and time. */
export function DateTimeSheet({
  visible,
  date,
  time,
  onClose,
  onApply,
  title = 'Fälligkeit wählen',
}: {
  visible: boolean;
  date: string | null;
  time: string | null;
  onClose: () => void;
  onApply: (date: string | null, time: string | null) => void;
  title?: string;
}) {
  const c = useColors();
  const { today } = useStore();
  const [d, setD] = useState<string | null>(date);
  const [t, setT] = useState<string | null>(time);
  // Start from the task's current values each time the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setD(date);
      setT(time);
    }
  }

  const quick = [
    { label: 'Heute', date: today },
    { label: 'Morgen', date: addDays(today, 1) },
    { label: 'Nächste Woche', date: nextMonday(today) },
  ];

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <View style={ui.wrapRow}>
        {quick.map((q) => (
          <Pill key={q.label} label={q.label} selected={d === q.date} onPress={() => setD(q.date)} />
        ))}
      </View>
      <Calendar value={d} onChange={setD} />
      <Text style={[type.label, { color: c.textMuted }]}>Uhrzeit</Text>
      <TimePicker value={t} onChange={setT} />
      <View style={styles.actions}>
        <Button
          label="Ohne Datum"
          variant="secondary"
          onPress={() => {
            onApply(null, null);
            onClose();
          }}
          style={{ flex: 1 }}
        />
        <Button
          label="Übernehmen"
          icon="checkmark"
          onPress={() => {
            onApply(d ?? today, t);
            onClose();
          }}
          style={{ flex: 1 }}
        />
      </View>
    </Sheet>
  );
}

/** Generic bottom sheet: dims the screen and slides a card up from the bottom. */
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Schließen"
        />
        <View
          accessibilityViewIsModal
          style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: space.xl + insets.bottom }]}>
          <View style={styles.sheetHeader}>
            <Text style={[type.title, { color: c.text, flex: 1 }]} accessibilityRole="header">
              {title}
            </Text>
            <IconButton icon="close" label="Schließen" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ gap: space.lg }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** A row in a sheet: icon, label and optional detail on the right. */
export function SheetOption({
  icon,
  label,
  detail,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>['name'];
  label: string;
  detail?: string;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      style={({ pressed }) => [styles.option, { borderColor: c.border, backgroundColor: c.background }, pressed && ui.pressed]}>
      <Icon name={icon} size={22} color={c.accent} />
      <Text style={[type.bodyStrong, { color: c.text, flex: 1 }]}>{label}</Text>
      {detail ? <Text style={[type.meta, { color: c.textMuted }]}>{detail}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '92%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    gap: space.md,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', minHeight: TOUCH + 4, justifyContent: 'center' },
  headCell: { width: `${100 / 7}%`, textAlign: 'center' },
  day: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 5, height: 5, borderRadius: 3, marginTop: 1 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.md },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  timeText: { minWidth: 36, textAlign: 'center', fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
