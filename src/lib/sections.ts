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

/** Lower-case and without accents, so "uber" finds "Über". */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Search in titles, notes, subtasks and list names. Every word has to
 * match somewhere. Open tasks come first, then the finished ones.
 */
export function searchSections(all: Task[], lists: { id: string; name: string }[], query: string): TaskSection[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const listName = new Map(lists.map((l) => [l.id, l.name]));
  const hits = live(all).filter((t) => {
    const hay = normalize(
      [t.title, t.notes, ...t.subtasks.map((s) => s.title), t.listId ? listName.get(t.listId) ?? '' : ''].join(' \n '),
    );
    return words.every((w) => hay.includes(w));
  });
  return nonEmpty([
    { key: 'open', title: 'Offen', tone: 'default', tasks: hits.filter((t) => !t.completedAt).sort(byDateThenPriority) },
    { key: 'done', title: 'Erledigt', tone: 'done', tasks: hits.filter((t) => !!t.completedAt).sort(byCompletedDesc) },
  ]);
}

const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** Finished tasks grouped by when they were finished: Heute, Gestern, Letzte 7 Tage, then per month. */
export function archiveSections(all: Task[], today: string): TaskSection[] {
  const done = live(all).filter((t) => !!t.completedAt).sort(byCompletedDesc);
  const yesterday = addDays(today, -1);
  const weekAgo = addDays(today, -7);
  const groups = new Map<string, TaskSection>();
  for (const t of done) {
    const day = localDate(t.completedAt!);
    let key: string;
    let title: string;
    if (day === today) [key, title] = ['today', 'Heute'];
    else if (day === yesterday) [key, title] = ['yesterday', 'Gestern'];
    else if (day > weekAgo) [key, title] = ['week', 'Letzte 7 Tage'];
    else {
      const [y, m] = day.split('-').map(Number);
      key = `${y}-${m}`;
      title = `${MONTH_NAMES[m - 1]} ${y}`;
    }
    if (!groups.has(key)) groups.set(key, { key, title, tone: 'done', tasks: [] });
    groups.get(key)!.tasks.push(t);
  }
  return [...groups.values()];
}

export interface DayGroup {
  date: string;
  tasks: Task[];
}

/** Open tasks per day for the next `days` days, starting today (days without tasks included). */
export function upcomingDays(all: Task[], today: string, days: number): DayGroup[] {
  const open = live(all).filter((t) => !t.completedAt && t.dueDate);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i);
    return { date, tasks: open.filter((t) => t.dueDate === date).sort(byPriorityThenTime) };
  });
}

/** Number of open tasks per due date, for dots in the calendar. */
export function countsByDate(all: Task[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const t of live(all)) if (!t.completedAt && t.dueDate) counts[t.dueDate] = (counts[t.dueDate] ?? 0) + 1;
  return counts;
}
