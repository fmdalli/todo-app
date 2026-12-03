/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { addMonths, formatDue } from '../src/lib/dates.ts';
import { nextOccurrence } from '../src/lib/repeat.ts';
import { allSections, archiveSections, countsByDate, searchSections, todaySections, upcomingDays } from '../src/lib/sections.ts';
import type { Task } from '../src/lib/types.ts';

const TODAY = '2026-11-29'; // a Sunday

describe('dates', () => {
  it('clamps month ends', () => {
    assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
    assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
  });

  it('finds the next occurrence after today and skips missed ones', () => {
    assert.equal(nextOccurrence('2026-11-29', 'daily', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-11-20', 'daily', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-11-27', 'weekly', TODAY), '2026-12-04');
    assert.equal(nextOccurrence('2026-11-27', 'weekdays', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-10-31', 'monthly', TODAY), '2026-11-30');
    assert.equal(nextOccurrence('2026-11-29', 'none', TODAY), null);
  });

  it('formats due labels relative to today', () => {
    assert.equal(formatDue('2026-11-29', '18:00', TODAY), 'Heute, 18:00');
    assert.equal(formatDue('2026-11-30', null, TODAY), 'Morgen');
    assert.equal(formatDue('2026-11-28', null, TODAY), 'Gestern');
    assert.equal(formatDue('2026-12-04', null, TODAY), 'Freitag');
    assert.equal(formatDue('2026-12-24', null, TODAY), 'Do., 24. Dez.');
    assert.equal(formatDue('2027-01-05', null, TODAY), 'Di., 5. Jan. 2027');
    assert.equal(formatDue(null, null, TODAY), 'Ohne Datum');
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

describe('sections', () => {
  const tasks = [
    task({ title: 'overdue', dueDate: '2026-11-27' }),
    task({ title: 'today low', dueDate: TODAY, priority: 'low' }),
    task({ title: 'today high', dueDate: TODAY, priority: 'high' }),
    task({ title: 'tomorrow', dueDate: '2026-11-30' }),
    task({ title: 'later', dueDate: '2027-02-01' }),
    task({ title: 'none' }),
    task({ title: 'deleted', dueDate: TODAY, deletedAt: '2026-11-29T10:00:00Z' }),
    task({ title: 'done today', dueDate: TODAY, completedAt: new Date(2026, 10, 29, 9).toISOString() }),
  ];

  it('puts overdue at the top of "Heute" and sorts by priority', () => {
    const s = todaySections(tasks, TODAY);
    assert.deepEqual(s.map((x) => x.key), ['overdue', 'today', 'done']);
    assert.deepEqual(s[1].tasks.map((t) => t.title), ['today high', 'today low']);
    assert.deepEqual(s[2].tasks.map((t) => t.title), ['done today']);
  });

  it('groups "Alle" by due date and hides deleted and done tasks', () => {
    const s = allSections(tasks, TODAY);
    assert.deepEqual(s.map((x) => x.key), ['overdue', 'today', 'tomorrow', 'later', 'none']);
    assert.ok(!s.some((x) => x.tasks.some((t) => t.title === 'deleted' || t.title === 'done today')));
  });
});

describe('search, archive and upcoming', () => {
  const tasks = [
    task({ title: 'Über-Weisung Miete', notes: 'Konto prüfen', dueDate: '2026-12-01' }),
    task({ title: 'Brot', subtasks: [{ id: 's', title: 'Vollkorn', done: false }], listId: 'l1' }),
    task({ title: 'Alte Steuer', completedAt: new Date(2026, 9, 3, 12).toISOString() }),
    task({ title: 'Gestern fertig', completedAt: new Date(2026, 10, 28, 12).toISOString() }),
    task({ title: 'Heute fertig', completedAt: new Date(2026, 10, 29, 9).toISOString() }),
    task({ title: 'Vor 3 Tagen', completedAt: new Date(2026, 10, 26, 9).toISOString() }),
  ];
  const lists = [{ id: 'l1', name: 'Einkauf' }];

  it('finds words in title, notes, subtasks and list name, ignoring accents', () => {
    const titles = (q: string) => searchSections(tasks, lists, q).flatMap((s) => s.tasks.map((t) => t.title));
    assert.deepEqual(titles('uber miete'), ['Über-Weisung Miete']);
    assert.deepEqual(titles('konto'), ['Über-Weisung Miete']);
    assert.deepEqual(titles('vollkorn'), ['Brot']);
    assert.deepEqual(titles('einkauf'), ['Brot']);
    assert.deepEqual(titles('steuer'), ['Alte Steuer']);
    assert.deepEqual(titles('   '), []);
  });

  it('groups finished tasks by when they were finished', () => {
    const s = archiveSections(tasks, TODAY);
    assert.deepEqual(s.map((x) => x.title), ['Heute', 'Gestern', 'Letzte 7 Tage', 'Oktober 2026']);
  });

  it('lists the next days including free ones', () => {
    const days = upcomingDays(tasks, TODAY, 3);
    assert.deepEqual(days.map((d) => [d.date, d.tasks.length]), [['2026-11-29', 0], ['2026-11-30', 0], ['2026-12-01', 1]]);
    assert.deepEqual(countsByDate(tasks), { '2026-12-01': 1 });
  });
});
