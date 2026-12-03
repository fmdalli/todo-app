import { addDays, addMonths, fromISODate, nextMonday, toISODate, todayISO, weekday } from './dates.ts';
import { encodeRepeat, firstOccurrence, type Repeat, type RepeatUnit } from './repeat.ts';
import type { Priority } from './types.ts';

/**
 * Quick-add parser for German input such as
 *   "Zahnarzt morgen 10 Uhr !hoch #Privat"
 * It recognises a due date, a time, a priority, a list and a repeat rule,
 * removes them from the text and returns the rest as the title.
 */
export interface QuickAddResult {
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  priority: Priority | null;
  listName: string | null;
  repeat: Repeat | null;
  /** The recognised pieces of text, for highlighting in the UI. */
  tokens: string[];
}

const END = '(?=$|[\\s,;!?])';
const START = '(?:^|\\s)';

const WEEKDAY_NAMES = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
const WEEKDAY_RE = WEEKDAY_NAMES.join('|');

const NUMBER_WORDS: Record<string, number> = {
  einem: 1, einer: 1, einen: 1, ein: 1, eine: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, fuenf: 5, sechs: 6, sieben: 7,
  acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, zwoelf: 12,
};
const NUMBER_RE = `\\d{1,3}|${Object.keys(NUMBER_WORDS).join('|')}`;
const toNumber = (s: string) => (/^\d+$/.test(s) ? Number(s) : NUMBER_WORDS[s.toLowerCase()]);

function unitOf(word: string): RepeatUnit {
  const w = word.toLowerCase();
  if (w.startsWith('tag')) return 'day';
  if (w.startsWith('woche')) return 'week';
  if (w.startsWith('monat')) return 'month';
  return 'year';
}
const UNIT_RE = '(tag|tage|tagen|woche|wochen|monat|monate|monaten|jahr|jahre|jahren)';

const PRIORITY_WORDS: Record<string, Priority> = {
  hoch: 'high', h: 'high', '1': 'high',
  mittel: 'medium', m: 'medium', '2': 'medium',
  niedrig: 'low', n: 'low', '3': 'low',
};

/** Next date with the given weekday, today included unless `strictlyAfter`. */
export function nextWeekday(today: string, wd: number, strictlyAfter = false): string {
  let diff = (wd - weekday(today) + 7) % 7;
  if (diff === 0 && strictlyAfter) diff = 7;
  return addDays(today, diff);
}

function validDate(y: number, m: number, d: number): string | null {
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return toISODate(date);
}

function parseDayMonth(dayStr: string, monthStr: string, yearStr: string | undefined, today: string): string | null {
  const day = Number(dayStr);
  const month = Number(monthStr);
  const thisYear = fromISODate(today).getFullYear();
  if (yearStr) {
    const y = Number(yearStr);
    return validDate(yearStr.length === 2 ? 2000 + y : y, month, day);
  }
  const candidate = validDate(thisYear, month, day);
  if (candidate && candidate < today) return validDate(thisYear + 1, month, day);
  return candidate;
}

type Rule<T> = { re: RegExp; map: (m: RegExpMatchArray) => T | null };

function dateRules(today: string): Rule<string>[] {
  return [
    {
      re: new RegExp(`${START}(?:am\\s+)?(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4}|\\d{2})?${END}`, 'i'),
      map: (m) => parseDayMonth(m[1], m[2], m[3], today),
    },
    { re: new RegExp(`${START}(?:übermorgen|uebermorgen)${END}`, 'i'), map: () => addDays(today, 2) },
    { re: new RegExp(`${START}heute${END}`, 'i'), map: () => today },
    { re: new RegExp(`${START}morgen${END}`, 'i'), map: () => addDays(today, 1) },
    {
      re: new RegExp(`${START}in\\s+(\\d{1,3}|${Object.keys(NUMBER_WORDS).join('|')})\\s+(tag|tagen|woche|wochen|monat|monaten)${END}`, 'i'),
      map: (m) => {
        const n = toNumber(m[1]);
        const unit = m[2].toLowerCase();
        if (unit.startsWith('tag')) return addDays(today, n);
        if (unit.startsWith('woche')) return addDays(today, 7 * n);
        return addMonths(today, n);
      },
    },
    { re: new RegExp(`${START}(?:nächste|naechste)\\s+woche${END}`, 'i'), map: () => nextMonday(today) },
    {
      re: new RegExp(`${START}(?:am\\s+)?(nächsten\\s+|naechsten\\s+|kommenden\\s+)?(${WEEKDAY_RE})${END}`, 'i'),
      map: (m) => nextWeekday(today, WEEKDAY_NAMES.indexOf(m[2].toLowerCase()), Boolean(m[1])),
    },
  ];
}

function time(h: string, min: string | undefined): string | null {
  const hours = Number(h);
  const minutes = min ? Number(min) : 0;
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

const TIME_RULES: Rule<string>[] = [
  { re: new RegExp(`${START}(?:um\\s+)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*uhr${END}`, 'i'), map: (m) => time(m[1], m[2]) },
  { re: new RegExp(`${START}um\\s+(\\d{1,2})(?:[:.](\\d{2}))?${END}`, 'i'), map: (m) => time(m[1], m[2]) },
  { re: new RegExp(`${START}(\\d{1,2}):(\\d{2})${END}`), map: (m) => time(m[1], m[2]) },
];

const REPEAT_RULES: Rule<Repeat>[] = [
  {
    re: new RegExp(`${START}(${NUMBER_RE})\\s+${UNIT_RE}\\s+nach\\s+(?:erledigung|abschluss)${END}`, 'i'),
    map: (m) => encodeRepeat({ kind: 'interval', n: toNumber(m[1]), unit: unitOf(m[2]), from: 'done' }),
  },
  {
    re: new RegExp(`${START}alle\\s+(${NUMBER_RE})\\s+${UNIT_RE}${END}`, 'i'),
    map: (m) => encodeRepeat({ kind: 'interval', n: toNumber(m[1]), unit: unitOf(m[2]), from: 'due' }),
  },
  {
    re: new RegExp(`${START}(?:jeden\\s+)?(?:monatsletzten|letzten\\s+(?:tag\\s+)?(?:im|des)\\s+monats?)${END}`, 'i'),
    map: () => 'monthday:-1',
  },
  {
    re: new RegExp(`${START}(?:jeden|monatlich\\s+am|monatlich\\s+zum)\\s+(\\d{1,2})\\.(?:\\s+(?:im|des|jeden)\\s+monats?)?${END}`, 'i'),
    map: (m) => (Number(m[1]) >= 1 && Number(m[1]) <= 31 ? `monthday:${Number(m[1])}` : null),
  },
  { re: new RegExp(`${START}(?:jeden\\s+werktag|werktags)${END}`, 'i'), map: () => 'weekdays' },
  { re: new RegExp(`${START}(?:jeden\\s+tag|täglich|taeglich)${END}`, 'i'), map: () => 'daily' },
  { re: new RegExp(`${START}(?:jede\\s+woche|wöchentlich|woechentlich)${END}`, 'i'), map: () => 'weekly' },
  { re: new RegExp(`${START}(?:jeden\\s+monat|monatlich)${END}`, 'i'), map: () => 'monthly' },
  { re: new RegExp(`${START}(?:jedes\\s+jahr|jährlich|jaehrlich)${END}`, 'i'), map: () => 'yearly' },
];

const TRAILING_CONNECTORS = /\s+(am|um|bis|ab|für|fuer|zum|zur|an)$/i;

export function parseQuickAdd(input: string, now: Date = new Date(), listNames: string[] = []): QuickAddResult {
  const today = todayISO(now);
  let rest = ` ${input} `;
  const tokens: string[] = [];

  function take<T>(rules: Rule<T>[]): T | null {
    for (const rule of rules) {
      const m = rest.match(rule.re);
      if (!m || m.index === undefined) continue;
      const value = rule.map(m);
      if (value === null) continue;
      tokens.push(m[0].trim());
      rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`;
      return value;
    }
    return null;
  }

  const priority = take<Priority>([
    { re: new RegExp(`${START}!(hoch|h|mittel|m|niedrig|n|1|2|3)${END}`, 'i'), map: (m) => PRIORITY_WORDS[m[1].toLowerCase()] },
    { re: new RegExp(`${START}!!!${END}`), map: () => 'high' },
    { re: new RegExp(`${START}!!${END}`), map: () => 'medium' },
  ]);

  const rawList = take<string>([{ re: new RegExp(`${START}#([^\\s#!]+)${END}`), map: (m) => m[1] }]);
  const listName = rawList
    ? listNames.find((n) => n.toLowerCase() === rawList.toLowerCase()) ?? rawList
    : null;

  // "jeden Montag" = weekly, first due on the next Monday.
  // "jeden Montag und Donnerstag" = on those weekdays.
  let dueDate: string | null = null;
  let repeat: Repeat | null = take<Repeat>([
    {
      re: new RegExp(`${START}jeden\\s+((?:${WEEKDAY_RE})(?:\\s*(?:,|und|&)\\s*(?:${WEEKDAY_RE}))*)${END}`, 'i'),
      map: (m) => {
        const days = [...new Set(m[1].toLowerCase().match(new RegExp(WEEKDAY_RE, 'g'))!.map((d) => WEEKDAY_NAMES.indexOf(d)))];
        return days.length === 1 ? `weekly:${days[0]}` : encodeRepeat({ kind: 'days', days });
      },
    },
  ]);
  if (repeat?.startsWith('weekly:')) {
    dueDate = nextWeekday(today, Number(repeat.slice(7)));
    repeat = 'weekly';
  } else if (repeat) {
    dueDate = firstOccurrence(repeat, today);
  } else {
    repeat = take(REPEAT_RULES);
    if (repeat && (repeat === 'weekdays' || repeat.startsWith('monthday:'))) dueDate = firstOccurrence(repeat, today);
  }

  const dueTime = take(TIME_RULES);
  dueDate = dueDate ?? take(dateRules(today));

  if (!dueDate && (dueTime || repeat)) dueDate = today;

  let title = rest.replace(/\s+/g, ' ').trim();
  while (TRAILING_CONNECTORS.test(title)) title = title.replace(TRAILING_CONNECTORS, '').trim();
  title = title.replace(/^[,;:\s-]+|[,;:\s-]+$/g, '');

  return { title, dueDate, dueTime, priority, listName, repeat: repeat ?? null, tokens };
}
