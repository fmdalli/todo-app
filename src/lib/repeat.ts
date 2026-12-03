import { addDays, addMonths, fromISODate, toISODate, weekday } from './dates.ts';

/**
 * Repeat rules are stored as short strings, so they fit into one text column
 * and older app versions keep working:
 *
 *   none | daily | weekdays | weekly | monthly | yearly   (the simple presets)
 *   every:2:week        every 2 weeks (counted from the due date)
 *   after:3:day         3 days after the task was completed
 *   days:1,4            every Monday and Thursday (0 = Sunday … 6 = Saturday)
 *   monthday:15         every 15th of the month, monthday:-1 = last day of the month
 */
export type Repeat = string;

export type RepeatUnit = 'day' | 'week' | 'month' | 'year';

export type RepeatRule =
  | { kind: 'none' }
  | { kind: 'interval'; n: number; unit: RepeatUnit; from: 'due' | 'done' }
  | { kind: 'weekdays' }
  | { kind: 'days'; days: number[] }
  | { kind: 'monthday'; day: number };

const PRESET_UNIT: Record<string, RepeatUnit> = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' };
const UNIT_PRESET: Record<RepeatUnit, string> = { day: 'daily', week: 'weekly', month: 'monthly', year: 'yearly' };
const UNITS: RepeatUnit[] = ['day', 'week', 'month', 'year'];

const clampInt = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

export function parseRepeat(value: Repeat | null | undefined): RepeatRule {
  const s = (value ?? 'none').trim();
  if (s === 'weekdays') return { kind: 'weekdays' };
  if (PRESET_UNIT[s]) return { kind: 'interval', n: 1, unit: PRESET_UNIT[s], from: 'due' };
  const [head, a, b] = s.split(':');
  if ((head === 'every' || head === 'after') && UNITS.includes(b as RepeatUnit) && Number(a) >= 1) {
    return { kind: 'interval', n: clampInt(Number(a), 1, 999), unit: b as RepeatUnit, from: head === 'every' ? 'due' : 'done' };
  }
  if (head === 'days' && a) {
    const days = [...new Set(a.split(',').map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
    if (days.length > 0) return { kind: 'days', days };
  }
  if (head === 'monthday') {
    const day = Number(a);
    if (day === -1 || (Number.isInteger(day) && day >= 1 && day <= 31)) return { kind: 'monthday', day };
  }
  return { kind: 'none' };
}

export function encodeRepeat(rule: RepeatRule): Repeat {
  switch (rule.kind) {
    case 'none':
      return 'none';
    case 'weekdays':
      return 'weekdays';
    case 'interval':
      if (rule.from === 'due' && rule.n === 1) return UNIT_PRESET[rule.unit];
      return `${rule.from === 'due' ? 'every' : 'after'}:${clampInt(rule.n, 1, 999)}:${rule.unit}`;
    case 'days': {
      const days = [...new Set(rule.days)].sort();
      if (days.length === 0) return 'none';
      if (days.join(',') === '1,2,3,4,5') return 'weekdays';
      return `days:${days.join(',')}`;
    }
    case 'monthday':
      return `monthday:${rule.day}`;
  }
}

export const isRepeating = (value: Repeat | null | undefined) => parseRepeat(value).kind !== 'none';

const UNIT_WORDS: Record<RepeatUnit, [string, string]> = {
  day: ['Tag', 'Tage'],
  week: ['Woche', 'Wochen'],
  month: ['Monat', 'Monate'],
  year: ['Jahr', 'Jahre'],
};
export const unitWord = (unit: RepeatUnit, n: number) => UNIT_WORDS[unit][n === 1 ? 0 : 1];

const WD_SHORT = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
const WD_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
/** Monday first, the way calendars are read in Germany. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function repeatLabel(value: Repeat | null | undefined): string {
  const rule = parseRepeat(value);
  switch (rule.kind) {
    case 'none':
      return 'Nie';
    case 'weekdays':
      return 'Werktags';
    case 'interval':
      if (rule.from === 'done') return `${rule.n} ${unitWord(rule.unit, rule.n)} nach Erledigung`;
      if (rule.n === 1) return { day: 'Täglich', week: 'Wöchentlich', month: 'Monatlich', year: 'Jährlich' }[rule.unit];
      return `Alle ${rule.n} ${unitWord(rule.unit, rule.n)}`;
    case 'days': {
      const ordered = WEEK_ORDER.filter((d) => rule.days.includes(d));
      if (ordered.length === 1) return `Jeden ${WD_LONG[ordered[0]]}`;
      const names = ordered.map((d) => WD_SHORT[d]);
      return `Jeden ${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`;
    }
    case 'monthday':
      return rule.day === -1 ? 'Am Monatsletzten' : `Jeden ${rule.day}. im Monat`;
  }
}

function addUnits(s: string, n: number, unit: RepeatUnit): string {
  if (unit === 'day') return addDays(s, n);
  if (unit === 'week') return addDays(s, 7 * n);
  if (unit === 'month') return addMonths(s, n);
  return addMonths(s, 12 * n);
}

/** The given day of the month, clamped to the month's length (31 → 30./28.). */
function dayInMonth(year: number, month: number, day: number): string {
  const last = new Date(year, month + 1, 0).getDate();
  return toISODate(new Date(year, month, day === -1 ? last : Math.min(day, last)));
}

/** First matching date strictly after `s`. */
function step(s: string, rule: RepeatRule): string {
  switch (rule.kind) {
    case 'interval':
      return addUnits(s, rule.n, rule.unit);
    case 'weekdays':
    case 'days': {
      const days = rule.kind === 'weekdays' ? [1, 2, 3, 4, 5] : rule.days;
      let next = addDays(s, 1);
      for (let i = 0; i < 7 && !days.includes(weekday(next)); i++) next = addDays(next, 1);
      return next;
    }
    case 'monthday': {
      const d = fromISODate(s);
      const sameMonth = dayInMonth(d.getFullYear(), d.getMonth(), rule.day);
      return sameMonth > s ? sameMonth : dayInMonth(d.getFullYear(), d.getMonth() + 1, rule.day);
    }
    default:
      return s;
  }
}

/** The first date on or after `from` that fits the rule (used for a new task's first due date). */
export function firstOccurrence(repeat: Repeat, from: string): string {
  const rule = parseRepeat(repeat);
  if (rule.kind === 'days' || rule.kind === 'weekdays' || rule.kind === 'monthday') return step(addDays(from, -1), rule);
  return from;
}

/**
 * The next due date of a repeating task once it has been completed today.
 * Rules counted from the due date step forward until the result lies after
 * today, so missed occurrences are skipped instead of piling up as overdue.
 * "after:" rules count from today, the day it was completed.
 */
export function nextOccurrence(dueDate: string | null, repeat: Repeat, today: string): string | null {
  const rule = parseRepeat(repeat);
  if (rule.kind === 'none') return null;
  if (rule.kind === 'interval' && rule.from === 'done') return addUnits(today, rule.n, rule.unit);
  let next = step(dueDate ?? today, rule);
  let guard = 0;
  while (next <= today && guard++ < 5000) next = step(next, rule);
  return next;
}

/** Presets shown as quick choices; everything else is set in the "Eigene" editor. */
export const REPEAT_PRESETS: Repeat[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'];
