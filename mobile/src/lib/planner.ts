// Medicine plans and reminder scheduling. Pure TypeScript (no React Native
// imports) so it can be unit-tested in Node: see tests/planner.test.ts.
//
// Every value in a plan was entered or explicitly confirmed by the user. The
// app never derives doses or times from prescription notation like "1-0-1".

export const UNITS = ['tablet', 'capsule', 'mL', 'drop', 'dose'] as const;
export type Unit = (typeof UNITS)[number];

/** Android allows ~500 pending alarms per app; stay well below that. */
export const REMINDER_BUDGET = 400;

/** Where a plan came from. The written text is kept verbatim, never interpreted. */
export interface PlanSource {
  analysisId: string;
  recordIndex: number;
  writtenLine: string | null;
  writtenPattern: string | null;
  writtenTiming: string | null;
}

export interface Plan {
  id: string;
  name: string;
  strength: string | null;
  doseAmount: number;
  doseUnit: Unit;
  /** Local wall-clock times, "HH:MM", sorted and distinct. */
  times: string[];
  /** Local calendar date, "YYYY-MM-DD". */
  startDate: string;
  days: number;
  source: PlanSource | null;
  createdAt: number;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseDate(value: string) {
  const m = DATE_RE.exec(value);
  if (!m) throw new Error('Choose a valid start date.');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) throw new Error('Choose a valid start date.');
  return { y, mo, d };
}

/** Calendar arithmetic on dates only (no time-zone effects). */
export function addDays(date: string, days: number): string {
  const { y, mo, d } = parseDate(date);
  return new Date(Date.UTC(y, mo - 1, d + days)).toISOString().slice(0, 10);
}

export function toDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A local date + "HH:MM" as an absolute moment in the phone's current time zone. */
export function localMoment(date: string, time: string): Date {
  const { y, mo, d } = parseDate(date);
  const t = TIME_RE.exec(time);
  if (!t) throw new Error('Invalid time.');
  return new Date(y, mo - 1, d, Number(t[1]), Number(t[2]), 0, 0);
}

export const lastDate = (plan: Pick<Plan, 'startDate' | 'days'>) => addDays(plan.startDate, plan.days - 1);

export function formatDose(amount: number, unit: Unit): string {
  const plural = amount !== 1 && unit !== 'mL';
  return `${amount} ${unit}${plural ? 's' : ''}`;
}

/** Validates user input into a Plan; throws an Error with a user-facing message. */
export function validatePlan(input: Omit<Plan, 'times'> & { times: string[] }): Plan {
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 100) throw new Error('Enter the medicine name (up to 100 characters).');
  if (!Number.isFinite(input.doseAmount) || input.doseAmount <= 0 || input.doseAmount > 1000) throw new Error('Enter a dose amount between 0 and 1000.');
  if (!UNITS.includes(input.doseUnit)) throw new Error('Choose a unit.');
  const times = [...new Set(input.times)].sort();
  if (times.length === 0 || times.length > 12 || !times.every((t) => TIME_RE.test(t))) throw new Error('Choose 1 to 12 reminder times.');
  if (!Number.isInteger(input.days) || input.days < 1 || input.days > 366) throw new Error('Enter a duration from 1 to 366 days.');
  parseDate(input.startDate);
  const strength = input.strength?.trim() || null;
  return { ...input, name, strength, times };
}

export interface DoseEvent {
  planId: string;
  at: Date;
}

/** Dose moments with from < at <= to, e.g. for "due now". */
export function dosesBetween(plan: Plan, from: Date, to: Date): DoseEvent[] {
  return futureDoses(plan, from).filter((event) => event.at.getTime() <= to.getTime());
}

/**
 * Notification text for one dose. With names hidden, nothing identifies the
 * medicine: Android lock screens show notification text as-is.
 */
/** Translates interface copy. The default only fills "{0}" slots (English, and tests). */
export type Translator = (text: string, values?: readonly unknown[]) => string;
export const untranslated: Translator = (text, values = []) => text.replace(/\{(\d+)\}/g, (_m, i) => String(values[Number(i)] ?? ''));

/** Notification text for one dose. Medicine names and strengths are never translated. */
export function doseNotificationText(
  plan: Plan,
  hideNames: boolean,
  t: Translator = untranslated,
  doseLabel: (amount: number, unit: Unit) => string = formatDose,
): { title: string; body: string } {
  if (hideNames) return { title: t('Time for your medicine'), body: t('Open MediSaathi to see which medicine and how much.') };
  return {
    title: t('Time for {0}', [plan.name]),
    body: `${doseLabel(plan.doseAmount, plan.doseUnit)}${plan.strength ? ` · ${plan.strength}` : ''}`,
  };
}

/** Dose moments still in the future, from start date to the course's last day. */
export function futureDoses(plan: Plan, now: Date): DoseEvent[] {
  const events: DoseEvent[] = [];
  for (let day = 0; day < plan.days; day++) {
    const date = addDays(plan.startDate, day);
    for (const time of plan.times) {
      const at = localMoment(date, time);
      if (at.getTime() > now.getTime()) events.push({ planId: plan.id, at });
    }
  }
  return events;
}

export interface ScheduledNotification {
  kind: 'dose' | 'renew';
  at: Date;
  planId: string | null;
}

export interface PlanStatus {
  /** Last dose with a scheduled reminder, or null if none. */
  scheduledUntil: Date | null;
  /** Every remaining dose of this course has a reminder. */
  complete: boolean;
  nextDose: Date | null;
  remainingDoses: number;
}

export interface Schedule {
  notifications: ScheduledNotification[];
  perPlan: Record<string, PlanStatus>;
  /** When the "open the app" reminder fires, if not everything fit. */
  renewAt: Date | null;
}

/**
 * Picks which reminders to schedule: doses in time order across all plans,
 * as many as fit in `budget`. If not everything fits, one slot is kept for a
 * final "open the app to schedule more" reminder right after the window.
 * No reminder is ever later than a course's last dose.
 */
export function computeSchedule(plans: Plan[], now: Date, budget = REMINDER_BUDGET): Schedule {
  const events = plans
    .flatMap((plan) => futureDoses(plan, now))
    .sort((a, b) => a.at.getTime() - b.at.getTime() || a.planId.localeCompare(b.planId));

  let count = events.length;
  if (events.length > budget) {
    count = Math.max(0, budget - 1); // keep one slot for the renew reminder
    // Don't split doses that share the same minute: either all or none.
    while (count > 0 && events[count].at.getTime() === events[count - 1].at.getTime()) count--;
  }
  const chosen = events.slice(0, count);
  const truncated = count < events.length;

  const perPlan: Record<string, PlanStatus> = {};
  for (const plan of plans) {
    perPlan[plan.id] = { scheduledUntil: null, complete: true, nextDose: null, remainingDoses: 0 };
  }
  events.forEach((event, index) => {
    const status = perPlan[event.planId];
    status.remainingDoses++;
    if (!status.nextDose) status.nextDose = event.at;
    if (index < count) status.scheduledUntil = event.at;
    else status.complete = false;
  });

  const notifications: ScheduledNotification[] = chosen.map((e) => ({ kind: 'dose', at: e.at, planId: e.planId }));
  let renewAt: Date | null = null;
  if (truncated) {
    const last = chosen.length ? chosen[chosen.length - 1].at : now;
    renewAt = new Date(last.getTime() + 60_000);
    notifications.push({ kind: 'renew', at: renewAt, planId: null });
  }
  return { notifications, perPlan, renewAt };
}

export interface CalendarEvent {
  date: string;
  time: string;
  planId: string;
  name: string;
  amount: number;
  unit: Unit;
}

/**
 * Every planned dose in a month ("YYYY-MM"), grouped by date, for the
 * website-style calendar and daily list. Uses only the user's entries.
 */
export function eventsForMonth(plans: Plan[], month: string): Map<string, CalendarEvent[]> {
  const grouped = new Map<string, CalendarEvent[]>();
  for (const plan of plans) {
    for (let i = 0; i < plan.days; i++) {
      const date = addDays(plan.startDate, i);
      if (date.slice(0, 7) < month) continue;
      if (date.slice(0, 7) > month) break;
      for (const time of plan.times) {
        const list = grouped.get(date) ?? [];
        list.push({ date, time, planId: plan.id, name: plan.name, amount: plan.doseAmount, unit: plan.doseUnit });
        grouped.set(date, list);
      }
    }
  }
  for (const list of grouped.values()) list.sort((a, b) => a.time.localeCompare(b.time) || a.name.localeCompare(b.name));
  return new Map([...grouped].sort(([a], [b]) => a.localeCompare(b)));
}
