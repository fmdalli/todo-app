import { addDays } from './dates.ts';
import { PRIORITY_RANK, type Task } from './types.ts';

export type SectionTone = 'default' | 'overdue' | 'done';

export interface TaskSection {
  key: string;
  title: string;
  tone: SectionTone;
  tasks: Task[];
}

/** Open tasks: priority first, then time, then manual order. */
export function byPriorityThenTime(a: Task, b: Task): number {
  return (
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    (a.dueTime ?? '99:99').localeCompare(b.dueTime ?? '99:99') ||
    a.position - b.position
  );
}

/** Overdue and later tasks: by date, then priority. */
export function byDateThenPriority(a: Task, b: Task): number {
  return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || byPriorityThenTime(a, b);
}

const byCompletedDesc = (a: Task, b: Task) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '');

const live = (tasks: Task[]) => tasks.filter((t) => !t.deletedAt);

export const isOverdue = (t: Task, today: string) => !t.completedAt && !!t.dueDate && t.dueDate < today;

function nonEmpty(sections: TaskSection[]): TaskSection[] {
  return sections.filter((s) => s.tasks.length > 0);
}

/** Local date of an ISO timestamp. */
function localDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "Heute" view: overdue first, then today's open tasks, then what was finished today. */
export function todaySections(all: Task[], today: string): TaskSection[] {
  const tasks = live(all);
  const open = tasks.filter((t) => !t.completedAt);
  return nonEmpty([
    { key: 'overdue', title: 'Überfällig', tone: 'overdue', tasks: open.filter((t) => isOverdue(t, today)).sort(byDateThenPriority) },
    { key: 'today', title: 'Heute', tone: 'default', tasks: open.filter((t) => t.dueDate === today).sort(byPriorityThenTime) },
    {
      key: 'done',
      title: 'Heute erledigt',
      tone: 'done',
      tasks: tasks.filter((t) => t.completedAt && localDate(t.completedAt) === today).sort(byCompletedDesc),
    },
  ]);
}

/** "Alle" view: every open task, grouped by when it is due. */
export function allSections(all: Task[], today: string): TaskSection[] {
  const open = live(all).filter((t) => !t.completedAt);
  const tomorrow = addDays(today, 1);
  const inAWeek = addDays(today, 7);
  return nonEmpty([
    { key: 'overdue', title: 'Überfällig', tone: 'overdue', tasks: open.filter((t) => isOverdue(t, today)).sort(byDateThenPriority) },
    { key: 'today', title: 'Heute', tone: 'default', tasks: open.filter((t) => t.dueDate === today).sort(byPriorityThenTime) },
    { key: 'tomorrow', title: 'Morgen', tone: 'default', tasks: open.filter((t) => t.dueDate === tomorrow).sort(byPriorityThenTime) },
    {
      key: 'week',
      title: 'Nächste 7 Tage',
      tone: 'default',
      tasks: open.filter((t) => !!t.dueDate && t.dueDate > tomorrow && t.dueDate <= inAWeek).sort(byDateThenPriority),
    },
    { key: 'later', title: 'Später', tone: 'default', tasks: open.filter((t) => !!t.dueDate && t.dueDate > inAWeek).sort(byDateThenPriority) },
    { key: 'none', title: 'Ohne Datum', tone: 'default', tasks: open.filter((t) => !t.dueDate).sort(byPriorityThenTime) },
  ]);
}

/** A single list: open tasks (overdue first), then the finished ones. */
export function listSections(all: Task[], listId: string, today: string): TaskSection[] {
  const tasks = live(all).filter((t) => t.listId === listId);
  return nonEmpty([
    { key: 'open', title: 'Offen', tone: 'default', tasks: tasks.filter((t) => !t.completedAt).sort(byDateThenPriority) },
    { key: 'done', title: 'Erledigt', tone: 'done', tasks: tasks.filter((t) => !!t.completedAt).sort(byCompletedDesc) },
  ]);
}

export function openCount(all: Task[], listId: string): number {
  return live(all).filter((t) => t.listId === listId && !t.completedAt).length;
}
