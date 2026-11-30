export type Priority = 'high' | 'medium' | 'low';

export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly';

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
  completedAt: string | null;
  subtasks: Subtask[];
  position: number;
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  high: 'Hoch',
  medium: 'Mittel',
  low: 'Niedrig',
};

export const REPEAT_LABEL: Record<Repeat, string> = {
  none: 'Nie',
  daily: 'Täglich',
  weekdays: 'Werktags',
  weekly: 'Wöchentlich',
  monthly: 'Monatlich',
  yearly: 'Jährlich',
};

export const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
