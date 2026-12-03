import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { encodeRepeat, parseRepeat, REPEAT_PRESETS, repeatLabel, unitWord, WEEK_ORDER, type Repeat, type RepeatUnit } from '@/lib/repeat';
import { REMINDER_CHOICES } from '@/lib/types';
import { useReminderPermission } from '@/notifications/reminder-manager';
import { supportsActions } from '@/notifications/reminder-service';
import { useStore } from '@/store/task-store';
import { radius, space, type } from '@/theme/tokens';
import { useColors, useListColor } from '@/theme/use-theme';

import { DateTimeSheet } from './date-time-sheet';
import { Icon, IconButton, Pill, styles as ui, type IconName } from './ui';

const WD_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const UNITS: RepeatUnit[] = ['day', 'week', 'month', 'year'];

function Label({ children }: { children: string }) {
  const c = useColors();
  return <Text style={[type.label, { color: c.textMuted }]}>{children}</Text>;
}

/** Due date: quick chips plus a calendar for any other day and a time. */
export function DueField({
  date,
  time,
  onChange,
  chips,
}: {
  date: string | null;
  time: string | null;
  onChange: (date: string | null, time: string | null) => void;
  chips: { label: string; date: string | null }[];
}) {
  const [open, setOpen] = useState(false);
  const { today } = useStore();
  const custom = date !== null && !chips.some((ch) => ch.date === date);
  return (
    <View style={{ gap: space.sm }}>
      <Label>Fällig</Label>
      <View style={ui.wrapRow}>
        {chips.map((ch) => (
          <Pill
            key={ch.label}
            label={ch.label}
            selected={!custom && date === ch.date}
            onPress={() => onChange(ch.date, ch.date ? time : null)}
          />
        ))}
        <Pill
          label={custom && date ? dateChip(date, today) : 'Datum wählen'}
          icon="calendar-outline"
          selected={custom}
          onPress={() => setOpen(true)}
        />
        <Pill
          label={time ? `${time} Uhr` : 'Uhrzeit'}
          icon="time-outline"
          selected={time !== null}
          onPress={() => setOpen(true)}
        />
      </View>
      <DateTimeSheet visible={open} date={date} time={time} onClose={() => setOpen(false)} onApply={onChange} />
    </View>
  );
}

function dateChip(date: string, today: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${d}.${m}.${y !== Number(today.slice(0, 4)) ? y : ''}`;
}

/** Reminder offset, asks for notification permission when one is chosen. */
export function ReminderField({
  value,
  onChange,
  hasDate,
  hasTime,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  hasDate: boolean;
  hasTime: boolean;
}) {
  const c = useColors();
  const { morningTime } = useStore();
  const { permission, ask } = useReminderPermission();

  const choose = async (v: number | null) => {
    onChange(v);
    if (v !== null && permission === 'undetermined') await ask();
  };

  let hint: string | null = null;
  if (!hasDate) hint = 'Wähle zuerst ein Datum, dann kann ich dich erinnern.';
  else if (value !== null && permission === 'denied')
    hint = `Mitteilungen sind für diese App ausgeschaltet. Du kannst sie in den Einstellungen ${supportsActions ? 'deines Geräts' : 'deines Browsers'} erlauben.`;
  else if (value !== null && permission === 'unsupported') hint = 'Dieser Browser kann keine Erinnerungen anzeigen.';
  else if (value !== null && !hasTime) hint = `Ohne Uhrzeit erinnere ich dich um ${morningTime} Uhr.`;
  else if (value !== null && !supportsActions) hint = 'Im Browser kommen Erinnerungen, solange die App in einem Tab geöffnet ist.';

  return (
    <View style={{ gap: space.sm }}>
      <Label>Erinnerung</Label>
      <View style={ui.wrapRow}>
        {REMINDER_CHOICES.map((r) => (
          <Pill
            key={String(r.value)}
            label={r.label}
            icon={r.value === null ? undefined : 'notifications-outline'}
            selected={value === r.value}
            onPress={() => choose(r.value)}
          />
        ))}
      </View>
      {hint ? <Text style={[type.meta, { color: c.textMuted }]}>{hint}</Text> : null}
    </View>
  );
}

/** Repeat presets plus an editor for "every 2 weeks", weekdays, day of month and "after completion". */
export function RepeatField({ value, onChange }: { value: Repeat; onChange: (value: Repeat) => void }) {
  const c = useColors();
  const isPreset = REPEAT_PRESETS.includes(value);
  const [custom, setCustom] = useState(!isPreset);
  const rule = parseRepeat(value);

  type Mode = 'interval' | 'days' | 'monthday' | 'after';
  const mode: Mode =
    rule.kind === 'days' || rule.kind === 'weekdays'
      ? 'days'
      : rule.kind === 'monthday'
        ? 'monthday'
        : rule.kind === 'interval' && rule.from === 'done'
          ? 'after'
          : 'interval';
  const n = rule.kind === 'interval' ? rule.n : 2;
  const unit = rule.kind === 'interval' ? rule.unit : 'week';
  const days = rule.kind === 'days' ? rule.days : rule.kind === 'weekdays' ? [1, 2, 3, 4, 5] : [];
  const monthday = rule.kind === 'monthday' ? rule.day : 1;

  const setMode = (m: Mode) => {
    if (m === 'interval') onChange(encodeRepeat({ kind: 'interval', n: Math.max(2, n), unit, from: 'due' }));
    if (m === 'after') onChange(encodeRepeat({ kind: 'interval', n, unit, from: 'done' }));
    if (m === 'days') onChange(encodeRepeat({ kind: 'days', days: days.length ? days : [1] }));
    if (m === 'monthday') onChange(encodeRepeat({ kind: 'monthday', day: monthday }));
  };

  return (
    <View style={{ gap: space.sm }}>
      <Label>Wiederholen</Label>
      <View style={ui.wrapRow}>
        {REPEAT_PRESETS.map((r) => (
          <Pill
            key={r}
            label={repeatLabel(r)}
            selected={!custom && value === r}
            onPress={() => {
              setCustom(false);
              onChange(r);
            }}
          />
        ))}
        <Pill
          label={custom && !isPreset ? repeatLabel(value) : 'Eigene …'}
          icon="options-outline"
          selected={custom}
          onPress={() => {
            setCustom(true);
            if (isPreset) onChange(encodeRepeat({ kind: 'interval', n: 2, unit: 'week', from: 'due' }));
          }}
        />
      </View>

      {custom ? (
        <View style={[styles.editor, { backgroundColor: c.background, borderColor: c.border }]}>
          <View style={ui.wrapRow} accessibilityRole="radiogroup" accessibilityLabel="Art der Wiederholung">
            <Pill label="Alle …" selected={mode === 'interval'} onPress={() => setMode('interval')} />
            <Pill label="Wochentage" selected={mode === 'days'} onPress={() => setMode('days')} />
            <Pill label="Tag im Monat" selected={mode === 'monthday'} onPress={() => setMode('monthday')} />
            <Pill label="Nach Erledigung" selected={mode === 'after'} onPress={() => setMode('after')} />
          </View>

          {mode === 'interval' || mode === 'after' ? (
            <>
              <Counter
                label={mode === 'after' ? `${n} ${unitWord(unit, n)} nach dem Abhaken` : `Alle ${n} ${unitWord(unit, n)}`}
                onMinus={() => onChange(encodeRepeat({ kind: 'interval', n: Math.max(1, n - 1), unit, from: mode === 'after' ? 'done' : 'due' }))}
                onPlus={() => onChange(encodeRepeat({ kind: 'interval', n: Math.min(999, n + 1), unit, from: mode === 'after' ? 'done' : 'due' }))}
              />
              <View style={ui.wrapRow}>
                {UNITS.map((u) => (
                  <Pill
                    key={u}
                    label={unitWord(u, 2)}
                    selected={unit === u}
                    onPress={() => onChange(encodeRepeat({ kind: 'interval', n, unit: u, from: mode === 'after' ? 'done' : 'due' }))}
                  />
                ))}
              </View>
              {mode === 'after' ? (
                <Text style={[type.meta, { color: c.textMuted }]}>
                  Gut für Dinge wie „Filter wechseln“: Der nächste Termin richtet sich danach, wann du die Aufgabe wirklich erledigt hast.
                </Text>
              ) : null}
            </>
          ) : null}

          {mode === 'days' ? (
            <View style={ui.wrapRow}>
              {WEEK_ORDER.map((d) => {
                const on = days.includes(d);
                return (
                  <Pill
                    key={d}
                    label={WD_SHORT[d]}
                    selected={on}
                    onPress={() => {
                      const next = on ? days.filter((x) => x !== d) : [...days, d];
                      if (next.length) onChange(encodeRepeat({ kind: 'days', days: next }));
                    }}
                  />
                );
              })}
            </View>
          ) : null}

          {mode === 'monthday' ? (
            <>
              <Counter
                label={monthday === -1 ? 'Am letzten Tag im Monat' : `Jeden ${monthday}. im Monat`}
                onMinus={() => onChange(encodeRepeat({ kind: 'monthday', day: monthday === -1 ? 31 : Math.max(1, monthday - 1) }))}
                onPlus={() => onChange(encodeRepeat({ kind: 'monthday', day: monthday === -1 ? -1 : monthday >= 31 ? -1 : monthday + 1 }))}
              />
              <View style={ui.wrapRow}>
                <Pill label="Am 1." selected={monthday === 1} onPress={() => onChange('monthday:1')} />
                <Pill label="Am 15." selected={monthday === 15} onPress={() => onChange('monthday:15')} />
                <Pill label="Am Monatsletzten" selected={monthday === -1} onPress={() => onChange('monthday:-1')} />
              </View>
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function Counter({ label, onMinus, onPlus }: { label: string; onMinus: () => void; onPlus: () => void }) {
  const c = useColors();
  return (
    <View style={styles.counter}>
      <IconButton icon="remove" label="Weniger" onPress={onMinus} />
      <Text style={[type.headline, { color: c.text, flex: 1, textAlign: 'center' }]} accessibilityLiveRegion="polite">
        {label}
      </Text>
      <IconButton icon="add" label="Mehr" onPress={onPlus} />
    </View>
  );
}

/** List choice as coloured chips with the list's icon. */
export function ListField({
  value,
  onChange,
  extra,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  extra?: ReactNode;
}) {
  const { lists } = useStore();
  return (
    <View style={{ gap: space.sm }}>
      <Label>Liste</Label>
      <View style={ui.wrapRow}>
        <Pill label="Keine" selected={value === null} onPress={() => onChange(null)} />
        {lists.map((l) => (
          <ListPill key={l.id} name={l.name} color={l.color} icon={l.icon} selected={value === l.id} onPress={() => onChange(l.id)} />
        ))}
        {extra}
      </View>
    </View>
  );
}

function ListPill({
  name,
  color,
  icon,
  selected,
  onPress,
}: {
  name: string;
  color: string;
  icon: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  const lc = useListColor(color);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={name}
      style={({ pressed }) => [
        ui.pill,
        { borderColor: selected ? lc.fg : c.border, backgroundColor: selected ? lc.soft : c.surface },
        selected && { borderWidth: 2 },
        pressed && ui.pressed,
      ]}>
      <Icon name={icon as IconName} size={16} color={lc.fg} />
      <Text style={[type.label, { fontSize: 14, color: c.text }]}>{name}</Text>
      {selected ? <Icon name="checkmark" size={16} color={lc.fg} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  editor: { borderRadius: radius.lg, borderWidth: 1, padding: space.md, gap: space.md },
  counter: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
