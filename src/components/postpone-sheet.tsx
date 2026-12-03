import { useState, useSyncExternalStore } from 'react';

import { addDays, addMonths, formatShortDate, nextMonday } from '@/lib/dates';
import { nextWeekday } from '@/lib/quick-add';
import { useStore } from '@/store/task-store';

import { DateTimeSheet, Sheet, SheetOption } from './date-time-sheet';
import type { IconName } from './ui';

/** "Später": move a task to another day in one tap, or pick any date. */
export function PostponeSheet({ taskId, onClose }: { taskId: string | null; onClose: () => void }) {
  const { tasks, today, postpone, updateTask } = useStore();
  const [picker, setPicker] = useState(false);
  const task = tasks.find((t) => t.id === taskId);

  const options: { icon: IconName; label: string; date: string | null }[] = [
    { icon: 'today-outline', label: 'Heute', date: today },
    { icon: 'sunny-outline', label: 'Morgen', date: addDays(today, 1) },
    { icon: 'arrow-forward-outline', label: 'Übermorgen', date: addDays(today, 2) },
    { icon: 'cafe-outline', label: 'Am Wochenende', date: nextWeekday(today, 6, true) },
    { icon: 'calendar-outline', label: 'Nächste Woche', date: nextMonday(today) },
    { icon: 'calendar-number-outline', label: 'In einem Monat', date: addMonths(today, 1) },
  ].filter((o) => o.date !== task?.dueDate) as { icon: IconName; label: string; date: string | null }[];

  const choose = (date: string | null) => {
    if (taskId) postpone(taskId, date);
    onClose();
  };

  return (
    <>
      <Sheet visible={!!task && !picker} onClose={onClose} title="Verschieben auf …">
        {options.map((o) => (
          <SheetOption
            key={o.label}
            icon={o.icon}
            label={o.label}
            detail={o.date ? formatShortDate(o.date, today) : undefined}
            onPress={() => choose(o.date)}
          />
        ))}
        <SheetOption icon="create-outline" label="Datum und Uhrzeit wählen …" onPress={() => setPicker(true)} />
        {task?.dueDate ? <SheetOption icon="remove-circle-outline" label="Ohne Datum" onPress={() => choose(null)} /> : null}
      </Sheet>
      {task ? (
        <DateTimeSheet
          visible={picker}
          date={task.dueDate}
          time={task.dueTime}
          title="Neues Datum"
          onClose={() => {
            setPicker(false);
            onClose();
          }}
          onApply={(date, time) => updateTask(task.id, { dueDate: date, dueTime: time })}
        />
      ) : null}
    </>
  );
}

// One shared sheet for all task rows, opened with `openPostpone(id)`.
let current: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function openPostpone(taskId: string) {
  current = taskId;
  emit();
}

export function PostponeHost() {
  const taskId = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
  return (
    <PostponeSheet
      taskId={taskId}
      onClose={() => {
        current = null;
        emit();
      }}
    />
  );
}
