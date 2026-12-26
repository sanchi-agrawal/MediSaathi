// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, computeSchedule, formatDose, futureDoses, localMoment, validatePlan, type Plan } from '../src/lib/planner';

function plan(overrides: Partial<Plan> = {}): Plan {
  return validatePlan({
    id: overrides.id ?? 'p1',
    name: 'Dolo 650',
    strength: '650',
    doseAmount: 1,
    doseUnit: 'tablet',
    times: ['08:00', '20:00'],
    startDate: '2027-01-10',
    days: 5,
    source: null,
    createdAt: 0,
    ...overrides,
  });
}

const at = (date: string, time: string) => localMoment(date, time);

test('date arithmetic crosses months and leap days', () => {
  assert.equal(addDays('2027-01-30', 3), '2027-02-02');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2027-12-31', 1), '2028-01-01');
});

test('validation rejects incomplete plans with clear messages', () => {
  assert.throws(() => plan({ name: '  ' }), /medicine name/);
  assert.throws(() => plan({ doseAmount: 0 }), /dose amount/);
  assert.throws(() => plan({ times: [] }), /reminder times/);
  assert.throws(() => plan({ times: ['25:00'] }), /reminder times/);
  assert.throws(() => plan({ days: 0 }), /duration/);
  assert.throws(() => plan({ startDate: '2027-02-30' }), /start date/);
  assert.deepEqual(plan({ times: ['20:00', '08:00', '20:00'] }).times, ['08:00', '20:00']);
});

test('doses run from the start date through the last day, never after', () => {
  const doses = futureDoses(plan(), at('2027-01-01', '00:00'));
  assert.equal(doses.length, 10);
  assert.equal(doses[0].at.getTime(), at('2027-01-10', '08:00').getTime());
  assert.equal(doses[9].at.getTime(), at('2027-01-14', '20:00').getTime());
});

test('past doses are skipped', () => {
  const doses = futureDoses(plan(), at('2027-01-12', '12:00'));
  assert.equal(doses.length, 5); // 12th 20:00, then 13th and 14th
  assert.equal(doses[0].at.getTime(), at('2027-01-12', '20:00').getTime());
});

test('everything fits: one reminder per dose, no renew reminder', () => {
  const s = computeSchedule([plan()], at('2027-01-01', '00:00'));
  assert.equal(s.notifications.length, 10);
  assert.ok(s.notifications.every((n) => n.kind === 'dose'));
  assert.equal(s.renewAt, null);
  assert.equal(s.perPlan.p1.complete, true);
  assert.equal(s.perPlan.p1.scheduledUntil?.getTime(), at('2027-01-14', '20:00').getTime());
});

test('over budget: fill in time order, keep one slot for "open the app"', () => {
  // 3 times a day for 366 days = 1098 doses; plus a short course.
  const long = plan({ id: 'long', times: ['08:00', '14:00', '20:00'], days: 366 });
  const short = plan({ id: 'short', times: ['09:00'], days: 3 });
  const s = computeSchedule([long, short], at('2027-01-01', '00:00'), 400);
  assert.equal(s.notifications.length, 400);
  assert.equal(s.notifications.filter((n) => n.kind === 'renew').length, 1);
  assert.equal(s.perPlan.short.complete, true, 'short course fully scheduled');
  assert.equal(s.perPlan.long.complete, false);
  const doses = s.notifications.filter((n) => n.kind === 'dose');
  const lastDose = doses[doses.length - 1].at;
  assert.equal(s.perPlan.long.scheduledUntil?.getTime(), lastDose.getTime());
  assert.equal(s.renewAt!.getTime(), lastDose.getTime() + 60_000);
  for (let i = 1; i < doses.length; i++) assert.ok(doses[i].at >= doses[i - 1].at, 'chronological');
});

test('the cut never splits doses that share the same minute', () => {
  const a = plan({ id: 'a', times: ['08:00'], days: 300 });
  const b = plan({ id: 'b', times: ['08:00'], days: 300 });
  const s = computeSchedule([a, b], at('2027-01-01', '00:00'), 400);
  const doses = s.notifications.filter((n) => n.kind === 'dose');
  assert.equal(doses.length % 2, 0, 'pairs stay together');
  assert.equal(s.perPlan.a.scheduledUntil?.getTime(), s.perPlan.b.scheduledUntil?.getTime());
  assert.ok(s.notifications.length <= 400);
});

test('a finished course schedules nothing', () => {
  const s = computeSchedule([plan()], at('2027-02-01', '00:00'));
  assert.equal(s.notifications.length, 0);
  assert.equal(s.perPlan.p1.nextDose, null);
  assert.equal(s.perPlan.p1.complete, true);
});

test('dose wording', () => {
  assert.equal(formatDose(1, 'tablet'), '1 tablet');
  assert.equal(formatDose(2, 'capsule'), '2 capsules');
  assert.equal(formatDose(0.5, 'tablet'), '0.5 tablets');
  assert.equal(formatDose(5, 'mL'), '5 mL');
});

test('eventsForMonth groups only the requested month, in time order', async () => {
  const { eventsForMonth } = await import('../src/lib/planner');
  const plan = {
    id: 'p1',
    name: 'Fictional A',
    strength: null,
    doseAmount: 1,
    doseUnit: 'tablet' as const,
    times: ['08:00', '20:00'],
    startDate: '2026-01-30',
    days: 4,
    source: null,
    createdAt: 0,
  };
  const jan = eventsForMonth([plan], '2026-01');
  const feb = eventsForMonth([plan], '2026-02');
  assert.deepEqual([...jan.keys()], ['2026-01-30', '2026-01-31']);
  assert.deepEqual([...feb.keys()], ['2026-02-01', '2026-02-02']);
  assert.deepEqual(jan.get('2026-01-30')!.map((e) => e.time), ['08:00', '20:00']);
  assert.equal(eventsForMonth([plan], '2026-03').size, 0);
});
