import { formatDue, fromISODate, toISODate } from './dates.ts';
import type { Task, TaskList } from './types.ts';

export interface PlannedReminder {
  /** Stable id: changes whenever the time changes, so stale ones can be cancelled. */
  id: string;
  taskId: string;
  fireAt: Date;
  title: string;
  body: string;
}

export const DEFAULT_MORNING_TIME = '09:00';

/** iOS keeps at most 64 scheduled notifications per app, leave room for snoozes. */
export const MAX_SCHEDULED = 50;

export function reminderDate(task: Task, morningTime: string = DEFAULT_MORNING_TIME): Date | null {
  if (task.reminder === null || task.reminder === undefined || !task.dueDate || task.completedAt || task.deletedAt) return null;
  const [h, m] = (task.dueTime ?? morningTime).split(':').map(Number);
  const d = fromISODate(task.dueDate);
  d.setHours(h, m, 0, 0);
  d.setMinutes(d.getMinutes() - task.reminder);
  return d;
}

/** Text of the notification: "Heute, 10:00 · Privat" */
export function reminderBody(task: Task, lists: TaskList[], now: Date): string {
  const list = lists.find((l) => l.id === task.listId && !l.deletedAt)?.name;
  return [formatDue(task.dueDate, task.dueTime, toISODate(now)), list].filter(Boolean).join(' · ');
}

/** All reminders that still lie in the future, soonest first. */
export function planReminders(
  tasks: Task[],
  lists: TaskList[],
  now: Date,
  morningTime: string = DEFAULT_MORNING_TIME,
  limit: number = MAX_SCHEDULED,
): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  for (const task of tasks) {
    const fireAt = reminderDate(task, morningTime);
    if (!fireAt || fireAt.getTime() <= now.getTime()) continue;
    planned.push({
      id: `task:${task.id}:${fireAt.getTime()}`,
      taskId: task.id,
      fireAt,
      title: task.title,
      body: reminderBody(task, lists, fireAt),
    });
  }
  return planned.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime()).slice(0, limit);
}

/** Task id of a notification id created by this app (`task:<id>:<ms>` or `snooze:<id>:<ms>`). */
export function taskIdOf(notificationId: string): string | null {
  const m = /^(?:task|snooze):(.+):\d+$/.exec(notificationId);
  return m ? m[1] : null;
}
