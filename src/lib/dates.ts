import type { Repeat } from './types.ts';

/** All dates here are local calendar dates in the form `YYYY-MM-DD`. */

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

export function addDays(s: string, days: number): string {
  const d = fromISODate(s);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Adds months and clamps to the last day of the target month (31.1. + 1 → 28./29.2.). */
export function addMonths(s: string, months: number): string {
  const d = fromISODate(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return toISODate(d);
}

export function weekday(s: string): number {
  return fromISODate(s).getDay();
}

export function diffDays(a: string, b: string): number {
  return Math.round((fromISODate(a).getTime() - fromISODate(b).getTime()) / 86_400_000);
}

/** Next Monday strictly after `s`. */
export function nextMonday(s: string): string {
  const wd = weekday(s);
  return addDays(s, ((8 - wd) % 7) || 7);
}

function step(s: string, repeat: Repeat): string {
  switch (repeat) {
    case 'daily':
      return addDays(s, 1);
    case 'weekdays': {
      let next = addDays(s, 1);
      while (weekday(next) === 0 || weekday(next) === 6) next = addDays(next, 1);
      return next;
    }
    case 'weekly':
      return addDays(s, 7);
    case 'monthly':
      return addMonths(s, 1);
    case 'yearly':
      return addMonths(s, 12);
    default:
      return s;
  }
}

/**
 * The next due date of a repeating task once it has been completed.
 * Steps forward from the old due date until the result lies after today,
 * so missed occurrences are skipped instead of piling up as overdue.
 */
export function nextOccurrence(dueDate: string | null, repeat: Repeat, today: string): string | null {
  if (repeat === 'none') return null;
  let next = step(dueDate ?? today, repeat);
  let guard = 0;
  while (next <= today && guard++ < 1000) next = step(next, repeat);
  return next;
}

const WEEKDAYS_SHORT = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
export const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONTHS_SHORT = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
const MONTHS_LONG = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];

/** "Sonntag, 29. November" */
export function formatLongDate(s: string): string {
  const d = fromISODate(s);
  return `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()}. ${MONTHS_LONG[d.getMonth()]}`;
}

/** Short, relative label: "Heute", "Morgen", "Gestern", "Fr.", "Fr., 4. Dez." */
export function formatDueDate(s: string, today: string): string {
  const diff = diffDays(s, today);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Morgen';
  if (diff === 2) return 'Übermorgen';
  if (diff === -1) return 'Gestern';
  const d = fromISODate(s);
  if (diff > 0 && diff < 7) return WEEKDAYS_LONG[d.getDay()];
  const sameYear = d.getFullYear() === fromISODate(today).getFullYear();
  const base = `${WEEKDAYS_SHORT[d.getDay()]}, ${d.getDate()}. ${MONTHS_SHORT[d.getMonth()]}`;
  return sameYear ? base : `${base} ${d.getFullYear()}`;
}

export function formatDue(dueDate: string | null, dueTime: string | null, today: string): string {
  if (!dueDate) return dueTime ? `${dueTime} Uhr` : 'Ohne Datum';
  const label = formatDueDate(dueDate, today);
  return dueTime ? `${label}, ${dueTime}` : label;
}
