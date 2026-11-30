/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseQuickAdd } from '../src/lib/quick-add.ts';

// Sunday, 29 November 2026, 20:00 local time.
const NOW = new Date(2026, 10, 29, 20, 0);
const LISTS = ['Privat', 'Arbeit', 'Einkauf'];
const parse = (s: string) => parseQuickAdd(s, NOW, LISTS);

describe('parseQuickAdd', () => {
  it('reads date, time and priority from the example in the plan', () => {
    const r = parse('Zahnarzt morgen 10 Uhr !hoch');
    assert.equal(r.title, 'Zahnarzt');
    assert.equal(r.dueDate, '2026-11-30');
    assert.equal(r.dueTime, '10:00');
    assert.equal(r.priority, 'high');
    assert.equal(r.repeat, null);
  });

  it('leaves plain text alone', () => {
    const r = parse('Milch kaufen');
    assert.deepEqual(
      { title: r.title, dueDate: r.dueDate, dueTime: r.dueTime, priority: r.priority, listName: r.listName },
      { title: 'Milch kaufen', dueDate: null, dueTime: null, priority: null, listName: null },
    );
  });

  it('matches a list case-insensitively and keeps unknown list names', () => {
    assert.equal(parse('Bericht #arbeit').listName, 'Arbeit');
    assert.equal(parse('Bericht #Urlaub').listName, 'Urlaub');
  });

  it('understands relative days', () => {
    assert.equal(parse('A heute').dueDate, '2026-11-29');
    assert.equal(parse('A übermorgen').dueDate, '2026-12-01');
    assert.equal(parse('A in 3 Tagen').dueDate, '2026-12-02');
    assert.equal(parse('A in zwei Wochen').dueDate, '2026-12-13');
    assert.equal(parse('A in einem Monat').dueDate, '2026-12-29');
    assert.equal(parse('A nächste Woche').dueDate, '2026-11-30');
  });

  it('understands weekdays', () => {
    assert.equal(parse('A am Freitag').dueDate, '2026-12-04');
    assert.equal(parse('A sonntag').dueDate, '2026-11-29');
    assert.equal(parse('A nächsten Sonntag').dueDate, '2026-12-06');
  });

  it('understands dates with and without a year', () => {
    assert.equal(parse('A am 5.12.').dueDate, '2026-12-05');
    assert.equal(parse('A 3.1.').dueDate, '2027-01-03');
    assert.equal(parse('A 24.12.2027').dueDate, '2027-12-24');
    assert.equal(parse('A 31.2.').dueDate, null);
  });

  it('understands times and sets today when no date is given', () => {
    const r = parse('Anruf um 14:30');
    assert.equal(r.title, 'Anruf');
    assert.equal(r.dueTime, '14:30');
    assert.equal(r.dueDate, '2026-11-29');
    assert.equal(parse('A 9.15 Uhr').dueTime, '09:15');
    assert.equal(parse('A um 25').dueTime, null);
  });

  it('understands repeat rules', () => {
    assert.equal(parse('Pflanzen gießen täglich').repeat, 'daily');
    assert.equal(parse('Müll jede Woche').repeat, 'weekly');
    assert.equal(parse('Miete jeden Monat').repeat, 'monthly');
    assert.equal(parse('Stand-up werktags').repeat, 'weekdays');
    const r = parse('Sport jeden Mittwoch 18 Uhr');
    assert.equal(r.title, 'Sport');
    assert.equal(r.repeat, 'weekly');
    assert.equal(r.dueDate, '2026-12-02');
    assert.equal(r.dueTime, '18:00');
  });

  it('handles priority shortcuts', () => {
    assert.equal(parse('A !1').priority, 'high');
    assert.equal(parse('A !m').priority, 'medium');
    assert.equal(parse('A !niedrig').priority, 'low');
    assert.equal(parse('A !!!').priority, 'high');
    assert.equal(parse('Super!').priority, null);
  });

  it('does not eat words that only contain a keyword', () => {
    const r = parse('Morgenroutine planen');
    assert.equal(r.title, 'Morgenroutine planen');
    assert.equal(r.dueDate, null);
  });

  it('drops dangling connector words', () => {
    assert.equal(parse('Bericht abgeben bis Freitag').title, 'Bericht abgeben');
  });

  it('parses everything at once and reports the tokens', () => {
    const r = parse('Steuer abgeben 15.12. um 9 !hoch #Privat jeden Monat');
    assert.equal(r.title, 'Steuer abgeben');
    assert.equal(r.dueDate, '2026-12-15');
    assert.equal(r.dueTime, '09:00');
    assert.equal(r.priority, 'high');
    assert.equal(r.listName, 'Privat');
    assert.equal(r.repeat, 'monthly');
    assert.equal(r.tokens.length, 5);
  });
});
