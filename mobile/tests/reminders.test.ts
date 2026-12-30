// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { detectMaker } from '../src/lib/oem';
import { doseNotificationText, dosesBetween, localMoment, validatePlan } from '../src/lib/planner';

const plan = validatePlan({
  id: 'p1',
  name: 'Dolo 650',
  strength: '650 mg',
  doseAmount: 1,
  doseUnit: 'tablet',
  times: ['08:00', '20:00'],
  startDate: '2027-01-10',
  days: 3,
  source: null,
  createdAt: 0,
});

test('hidden reminder text never names the medicine, dose or strength', () => {
  const hidden = doseNotificationText(plan, true);
  const text = `${hidden.title} ${hidden.body}`;
  for (const secret of ['Dolo', '650', 'tablet']) assert.ok(!text.includes(secret), `leaked ${secret}`);
  assert.equal(hidden.title, 'Time for your medicine');
});

test('visible reminder text shows name, dose and strength', () => {
  assert.deepEqual(doseNotificationText(plan, false), { title: 'Time for Dolo 650', body: '1 tablet · 650 mg' });
});

test('Hindi reminder text translates the copy and unit but keeps the medicine name and strength as written', () => {
  const hindi: Record<string, string> = { 'Time for {0}': '{0} लेने का समय', 'Time for your medicine': 'दवा का समय' };
  const t = (text: string, values: readonly unknown[] = []) =>
    (hindi[text] ?? text).replace(/\{(\d+)\}/g, (_m, i) => String(values[Number(i)] ?? ''));
  const unit = (amount: number) => `${amount} गोली`;
  assert.deepEqual(doseNotificationText(plan, false, t, unit), { title: 'Dolo 650 लेने का समय', body: '1 गोली · 650 mg' });
  assert.equal(doseNotificationText(plan, true, t, unit).title, 'दवा का समय');
});

test('doses due between two moments include the end and exclude the start', () => {
  const from = localMoment('2027-01-10', '08:00');
  const to = localMoment('2027-01-10', '20:00');
  assert.deepEqual(dosesBetween(plan, from, to).map((d) => d.at), [to]);
});

test('phone makers are detected from manufacturer or brand', () => {
  assert.equal(detectMaker('Xiaomi', 'Redmi')?.maker, 'xiaomi');
  assert.equal(detectMaker('Xiaomi', 'POCO')?.maker, 'xiaomi');
  assert.equal(detectMaker('samsung', 'samsung')?.maker, 'samsung');
  assert.equal(detectMaker('OnePlus', 'OnePlus')?.maker, 'oneplus');
  assert.equal(detectMaker('realme', 'realme')?.maker, 'realme');
  assert.equal(detectMaker('OPPO', 'OPPO')?.maker, 'oppo');
  assert.equal(detectMaker('vivo', 'iQOO')?.maker, 'vivo');
  assert.equal(detectMaker('Google', 'google'), null);
  assert.equal(detectMaker(undefined, null), null);
});
