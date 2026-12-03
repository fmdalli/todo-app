import type { Repeat } from './repeat.ts';

export type { Repeat };

export type Priority = 'high' | 'medium' | 'low';

/** Fields every synced record carries. Timestamps are ISO strings. */
export interface SyncMeta {
  id: string;
  /** Supabase user id. `null` while the data only lives on this device. */
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Soft delete, so deletions can be synced and undone. */
  deletedAt: string | null;
  /** Changed locally and not yet uploaded. */
  dirty: boolean;
}

export interface TaskList extends SyncMeta {
  name: string;
  position: number;
  /** Key of LIST_COLORS in theme/tokens. */
  color: string;
  /** Ionicons name, one of LIST_ICONS. */
  icon: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task extends SyncMeta {
  title: string;
  notes: string;
  listId: string | null;
  /** Local calendar date, `YYYY-MM-DD`. */
  dueDate: string | null;
  /** Local time, `HH:MM`. */
  dueTime: string | null;
  priority: Priority;
  repeat: Repeat;
  /**
   * Reminder in minutes before the due time (0 = at the due time).
   * Tasks without a time use the morning time from the settings.
   * `null` = no reminder.
   */
  reminder: number | null;
  completedAt: string | null;
  subtasks: Subtask[];
  position: number;
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  high: 'Hoch',
  medium: 'Mittel',
  low: 'Niedrig',
};

export const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export const REMINDER_CHOICES: { value: number | null; label: string }[] = [
  { value: null, label: 'Keine' },
  { value: 0, label: 'Zur Fälligkeit' },
  { value: 10, label: '10 Min. vorher' },
  { value: 60, label: '1 Std. vorher' },
  { value: 1440, label: '1 Tag vorher' },
];

export function reminderLabel(minutes: number | null): string {
  if (minutes === null) return 'Keine Erinnerung';
  const known = REMINDER_CHOICES.find((c) => c.value === minutes);
  if (known) return known.label;
  if (minutes % 1440 === 0) return `${minutes / 1440} Tage vorher`;
  if (minutes % 60 === 0) return `${minutes / 60} Std. vorher`;
  return `${minutes} Min. vorher`;
}
