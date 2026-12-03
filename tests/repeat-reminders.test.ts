/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseQuickAdd } from '../src/lib/quick-add.ts';
import { planReminders, reminderDate, taskIdOf } from '../src/lib/reminders.ts';
import { encodeRepeat, firstOccurrence, nextOccurrence, parseRepeat, repeatLabel } from '../src/lib/repeat.ts';
import type { Task } from '../src/lib/types.ts';

const TODAY = '2026-11-29'; // a Sunday
const NOW = new Date(2026, 10, 29, 20, 0);

describe('repeat rules', () => {
  it('round-trips encodings and keeps the old presets', () => {
    for (const s of ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly', 'every:2:week', 'after:3:day', 'days:1,4', 'monthday:15', 'monthday:-1']) {
      assert.equal(encodeRepeat(parseRepeat(s)), s);
    }
    assert.equal(encodeRepeat({ kind: 'interval', n: 1, unit: 'week', from: 'due' }), 'weekly');
    assert.equal(encodeRepeat({ kind: 'days', days: [5, 1, 2, 3, 4] }), 'weekdays');
    assert.deepEqual(parseRepeat('quatsch'), { kind: 'none' });
  });

  it('has readable German labels', () => {
    assert.equal(repeatLabel('every:2:week'), 'Alle 2 Wochen');
    assert.equal(repeatLabel('after:1:month'), '1 Monat nach Erledigung');
    assert.equal(repeatLabel('days:1,4'), 'Jeden Mo. und Do.');
    assert.equal(repeatLabel('days:0,6'), 'Jeden Sa. und So.');
    assert.equal(repeatLabel('days:3'), 'Jeden Mittwoch');
    assert.equal(repeatLabel('monthday:1'), 'Jeden 1. im Monat');
    assert.equal(repeatLabel('monthday:-1'), 'Am Monatsletzten');
  });

  it('finds the next occurrence after today and skips missed ones', () => {
    assert.equal(nextOccurrence('2026-11-29', 'daily', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-11-20', 'daily', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-11-27', 'weekly', TODAY), '2026-12-04');
    assert.equal(nextOccurrence('2026-11-27', 'weekdays', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-10-31', 'monthly', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-11-29', 'none', TODAY), null);
    assert.equal(nextOccurrence('2026-11-29', 'every:2:week', TODAY), '2026-12-13');
    assert.equal(nextOccurrence('2026-11-01', 'after:3:day', TODAY), '2026-12-02');
    assert.equal(nextOccurrence('2026-11-26', 'days:1,4', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-11-30', 'days:1,4', TODAY), '2026-12-03');
    assert.equal(nextOccurrence('2026-11-15', 'monthday:15', TODAY), '2026-12-15');
    assert.equal(nextOccurrence('2026-11-30', 'monthday:-1', TODAY), '2026-12-31');
    assert.equal(nextOccurrence('2027-01-31', 'monthday:31', '2027-01-31'), '2027-02-28');
    assert.equal(nextOccurrence('2027-02-28', 'monthday:31', '2027-02-28'), '2027-03-31');
  });

  it('finds the first matching date for a new task', () => {
    assert.equal(firstOccurrence('monthday:1', TODAY), '2026-12-01');
    assert.equal(firstOccurrence('monthday:29', TODAY), '2026-11-29');
    assert.equal(firstOccurrence('days:1,4', TODAY), '2026-11-30');
    assert.equal(firstOccurrence('weekdays', TODAY), '2026-11-30');
    assert.equal(firstOccurrence('daily', TODAY), TODAY);
  });
});

describe('quick add with flexible repeats', () => {
  const parse = (s: string) => parseQuickAdd(s, NOW, []);
  it('understands "alle 2 Wochen" and "nach Erledigung"', () => {
    const a = parse('Bettwäsche wechseln alle 2 Wochen');
    assert.equal(a.title, 'Bettwäsche wechseln');
    assert.equal(a.repeat, 'every:2:week');
    assert.equal(a.dueDate, TODAY);
    assert.equal(parse('Gießen alle drei Tage').repeat, 'every:3:day');
    const b = parse('Filter tauschen 3 Monate nach Erledigung');
    assert.equal(b.repeat, 'after:3:month');
    assert.equal(b.title, 'Filter tauschen');
  });

  it('understands several weekdays and days of the month', () => {
    const a = parse('Sport jeden Montag und Donnerstag 18 Uhr');
    assert.equal(a.title, 'Sport');
    assert.equal(a.repeat, 'days:1,4');
    assert.equal(a.dueDate, '2026-11-30');
    assert.equal(a.dueTime, '18:00');
    const b = parse('Miete überweisen jeden 1.');
    assert.equal(b.repeat, 'monthday:1');
    assert.equal(b.dueDate, '2026-12-01');
    assert.equal(b.title, 'Miete überweisen');
    assert.equal(parse('Abrechnung am Monatsletzten').repeat, 'monthday:-1');
    assert.equal(parse('Stand-up werktags').dueDate, '2026-11-30');
  });

  it('does not treat a single date as a repeat', () => {
    const r = parse('Party am 5.12.');
    assert.equal(r.repeat, null);
    assert.equal(r.dueDate, '2026-12-05');
  });
});

let n = 0;
function task(partial: Partial<Task>): Task {
  n += 1;
  return {
    id: `t${n}`, ownerId: null, createdAt: '', updatedAt: '', deletedAt: null, dirty: false,
    title: `Task ${n}`, notes: '', listId: null, dueDate: null, dueTime: null, priority: 'medium',
    repeat: 'none', reminder: null, completedAt: null, subtasks: [], position: n, ...partial,
  };
}

describe('reminders', () => {
  it('fires at the due time minus the offset, or in the morning without a time', () => {
    assert.equal(reminderDate(task({ dueDate: '2026-11-30', dueTime: '10:00', reminder: 0 }))?.getTime(), new Date(2026, 10, 30, 10).getTime());
    assert.equal(reminderDate(task({ dueDate: '2026-11-30', dueTime: '10:00', reminder: 60 }))?.getTime(), new Date(2026, 10, 30, 9).getTime());
    assert.equal(reminderDate(task({ dueDate: '2026-11-30', reminder: 0 }), '08:30')?.getTime(), new Date(2026, 10, 30, 8, 30).getTime());
    assert.equal(reminderDate(task({ dueDate: '2026-11-30', reminder: null })), null);
    assert.equal(reminderDate(task({ reminder: 0 })), null);
    assert.equal(reminderDate(task({ dueDate: '2026-11-30', reminder: 0, completedAt: 'x' })), null);
  });

  it('plans only future reminders, soonest first, with a limit', () => {
    const tasks = [
      task({ id: 'late', dueDate: '2026-12-10', dueTime: '10:00', reminder: 0 }),
      task({ id: 'past', dueDate: '2026-11-29', dueTime: '08:00', reminder: 0 }),
      task({ id: 'soon', dueDate: '2026-11-30', dueTime: '07:00', reminder: 0, listId: 'l1' }),
    ];
    const lists = [{ id: 'l1', name: 'Privat', position: 0, color: 'blue', icon: 'home', ownerId: null, createdAt: '', updatedAt: '', deletedAt: null, dirty: false }];
    const plan = planReminders(tasks, lists, NOW);
    assert.deepEqual(plan.map((p) => p.taskId), ['soon', 'late']);
    assert.equal(plan[0].body, 'Heute, 07:00 · Privat');
    assert.equal(taskIdOf(plan[0].id), 'soon');
    assert.equal(planReminders(tasks, lists, NOW, '09:00', 1).length, 1);
  });
});
