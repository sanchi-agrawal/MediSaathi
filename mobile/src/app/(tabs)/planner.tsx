// The website's Schedule & reminders page (ManualSchedule.tsx = Manual
// Medicine Planner + PrescriptionPlannerPrefill): heading, demo notice,
// prescription prefill, "Add a medicine", schedule summaries with Start date /
// Last scheduled date / Total scheduled dose events, and the month calendar or
// daily list. Mobile differences: real reminders on this phone (the website
// sends none), plans stored on the phone per account, and the prefill never
// turns written patterns like "1-0-1" into times (shown verbatim instead).
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, View } from 'react-native';

import { ReminderReliability } from '@/components/ReminderReliability';
import { AppText, Badge, Button, EmptyState, LoadingRow, Notice, PageHeading, Panel, Screen, TextLink } from '@/components/ui';
import { translate, useLanguage } from '@/i18n';
import { formatMoment, formatTime } from '@/lib/format';
import { addDays, dosesBetween, eventsForMonth, lastDate, toDateString, type CalendarEvent, type Plan, type PlanStatus } from '@/lib/planner';
import { sendTestReminder } from '@/lib/reminders';
import { usePlanner } from '@/state/planner';
import { usePrescription } from '@/state/prescription';
import { useTheme } from '@/theme';
import { manualUnitHindi } from '@/web/i18n/manualPlannerHindi';

function useUnitLabel() {
  const { language } = useLanguage();
  return (unit: string) => (language === 'hi' ? (manualUnitHindi[unit] ?? unit) : unit);
}
function useDateFormat() {
  const { language } = useLanguage();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  return (date: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

function ReminderSetup() {
  const { permissions, enableNotifications, enableExactAlarms } = usePlanner();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [exactNote, setExactNote] = useState<string | null>(null);
  const [testSent, setTestSent] = useState(false);
  if (!permissions) return null;

  if (permissions.notifications !== 'granted') {
    const blocked = permissions.notifications === 'denied' && !permissions.canAskAgain;
    return (
      <Panel>
        <AppText variant="subheading">{t('Turn on reminders')}</AppText>
        <AppText variant="caption" muted>
          {t('MediSaathi needs permission to show a notification when each dose is due.')}
        </AppText>
        {blocked ? (
          <Button title="Open settings" icon="settings" onPress={() => void Linking.openSettings()} />
        ) : (
          <Button title="Allow notifications" icon="notifications" onPress={() => void enableNotifications()} />
        )}
      </Panel>
    );
  }
  return (
    <>
      {!permissions.exactAlarms && (
        <Notice tone="warning" title="Reminders may arrive a few minutes late">
          <View style={{ gap: 6 }}>
            <AppText variant="caption" color={colors.warning}>
              {t('Android needs the "Alarms & reminders" permission to deliver reminders exactly on time.')}
            </AppText>
            <TextLink
              title="Allow exact timing"
              icon="arrow-forward"
              onPress={async () => {
                const result = await enableExactAlarms();
                setExactNote(
                  result === 'unavailable'
                    ? 'Exact timing can be turned on in the installed app (APK), not inside Expo Go.'
                    : result === 'denied'
                      ? 'Exact timing is still off. Reminders will still arrive, possibly a little late.'
                      : null,
                );
              }}
            />
            {exactNote && (
              <AppText variant="caption" color={colors.warning}>
                {t(exactNote)}
              </AppText>
            )}
          </View>
        </Notice>
      )}
      <Button
        small
        variant="secondary"
        icon="notifications-outline"
        title={testSent ? 'Test reminder coming in 10 seconds…' : 'Send a test reminder'}
        disabled={testSent}
        onPress={async () => {
          await sendTestReminder(translate);
          setTestSent(true);
          setTimeout(() => setTestSent(false), 12_000);
        }}
      />
    </>
  );
}

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Doses from the last 2 hours: the detail behind a "Time for your medicine" reminder. */
function DueNow({ plans }: { plans: Plan[] }) {
  const now = useNow();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const unit = useUnitLabel();
  const due = plans
    .flatMap((plan) => dosesBetween(plan, new Date(now.getTime() - 2 * 60 * 60 * 1000), now).map((d) => ({ plan, at: d.at })))
    .sort((a, b) => b.at.getTime() - a.at.getTime());
  if (due.length === 0) return null;
  return (
    <Panel style={{ borderColor: colors.activeBorder }}>
      <AppText variant="subheading">{t('Due in the last 2 hours')}</AppText>
      {due.map(({ plan, at }) => (
        <View key={`${plan.id}-${at.getTime()}`} style={{ gap: 2 }}>
          <AppText variant="label">{`${formatTime(toTime(at))} · ${plan.name}${plan.strength ? ` ${plan.strength}` : ''}`}</AppText>
          <AppText variant="caption" muted>{`${plan.doseAmount} ${unit(plan.doseUnit)}`}</AppText>
        </View>
      ))}
    </Panel>
  );
}
const toTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

function reminderLine(plan: Plan, status: PlanStatus | undefined, notificationsOn: boolean, formatDate: (d: string) => string) {
  if (!status) return translate('Updating reminders…');
  if (status.remainingDoses === 0) return translate('Course finished.');
  if (!notificationsOn) return translate('Reminders are off.');
  if (status.complete) return translate('All reminders scheduled, until the course ends on {0}.', [formatDate(lastDate(plan))]);
  if (!status.scheduledUntil) return translate('Open MediSaathi again soon so it can schedule these reminders.');
  return translate('Reminders scheduled until {0}. Open the app before then to schedule more.', [formatMoment(status.scheduledUntil)]);
}

/** .manual-summary article */
function PlanCard({ plan, status, notificationsOn }: { plan: Plan; status?: PlanStatus; notificationsOn: boolean }) {
  const { deletePlan } = usePlanner();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const unit = useUnitLabel();
  const formatDate = useDateFormat();
  return (
    <Panel>
      <AppText variant="heading">{`${plan.name}${plan.strength ? ` ${plan.strength}` : ''}`}</AppText>
      {plan.source && <Badge tone="blue">From your prescription</Badge>}
      <AppText>{`${plan.doseAmount} ${unit(plan.doseUnit)} · ${plan.times.map(formatTime).join(', ')}`}</AppText>
      {(
        [
          ['Start date', formatDate(plan.startDate)],
          ['Last scheduled date', formatDate(lastDate(plan))],
          ['Total scheduled dose events', String(plan.days * plan.times.length)],
        ] as const
      ).map(([label, value]) => (
        <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <AppText variant="caption" muted>
            {t(label)}
          </AppText>
          <AppText variant="caption">{value}</AppText>
        </View>
      ))}
      {status?.nextDose && <AppText variant="caption">{translate('Next dose: {0}', [formatMoment(status.nextDose)])}</AppText>}
      <AppText variant="caption" color={status && !status.complete ? colors.warning : colors.textMuted}>
        {reminderLine(plan, status, notificationsOn, formatDate)}
      </AppText>
      <Button small variant="secondary" icon="create" title={translate('Edit {0}', [plan.name])} onPress={() => router.push({ pathname: '/plan-editor', params: { id: plan.id } })} />
      <Button
        small
        variant="secondary"
        icon="trash"
        title={translate('Delete {0}', [plan.name])}
        onPress={() =>
          Alert.alert(translate('Delete {0}', [plan.name]), translate('{0} and its reminders will be removed.', [plan.name]), [
            { text: translate('Cancel'), style: 'cancel' },
            { text: translate('Delete'), style: 'destructive', onPress: () => void deletePlan(plan.id) },
          ])
        }
      />
    </Panel>
  );
}

/** .manual-calendar: month toolbar, Calendar view / Daily list. */
function Calendar({ plans }: { plans: Plan[] }) {
  const { colors, tone } = useTheme();
  const { t, language } = useLanguage();
  const unit = useUnitLabel();
  const formatDate = useDateFormat();
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const [month, setMonth] = useState(() => (plans[0]?.startDate ?? toDateString(new Date())).slice(0, 7));
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const grouped = useMemo(() => eventsForMonth(plans, month), [plans, month]);

  const first = new Date(`${month}-01T00:00:00Z`);
  const offset = (first.getUTCDay() + 6) % 7; // Monday first, as on the website
  const dayCount = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
  const move = (delta: number) => setMonth(addDays(`${month}-01`, delta > 0 ? dayCount : -1).slice(0, 7));
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(`${addDays('2026-11-02', i)}T00:00:00Z`)),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const today = toDateString(new Date());

  const dose = (e: CalendarEvent) => (
    <View key={e.planId + e.time} style={{ flexDirection: 'row', gap: 8, paddingVertical: 3 }}>
      <AppText variant="label" style={{ minWidth: 48 }}>
        {e.time}
      </AppText>
      <AppText variant="caption" style={{ flex: 1 }}>{`${e.name} · ${e.amount} ${unit(e.unit)}`}</AppText>
    </View>
  );

  return (
    <Panel accessibilityLabel={t('Your manual schedules')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Button small variant="secondary" title="‹" onPress={() => move(-1)} accessibilityLabel="Previous month" />
        <AppText variant="heading" accessibilityLiveRegion="polite">
          {monthLabel}
        </AppText>
        <Button small variant="secondary" title="›" onPress={() => move(1)} accessibilityLabel="Next month" />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(
          [
            ['calendar', 'Calendar view'],
            ['list', 'Daily list'],
          ] as const
        ).map(([value, label]) => (
          <Pressable
            key={value}
            onPress={() => setView(value)}
            accessibilityRole="button"
            accessibilityState={{ selected: view === value }}
            style={{
              flex: 1,
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 9,
              borderWidth: view === value ? 2 : 1,
              borderColor: view === value ? colors.primary : colors.secondaryBorder,
            }}>
            <AppText variant="label" color={colors.secondaryText}>
              {t(label)}
            </AppText>
          </Pressable>
        ))}
      </View>

      {view === 'calendar' ? (
        <View>
          <View style={{ flexDirection: 'row' }}>
            {weekdays.map((d, i) => (
              <AppText key={i} variant="caption" muted style={{ flex: 1, textAlign: 'center' }}>
                {d}
              </AppText>
            ))}
          </View>
          {Array.from({ length: Math.ceil((offset + dayCount) / 7) }, (_, week) => (
            <View key={week} style={{ flexDirection: 'row' }}>
              {Array.from({ length: 7 }, (_, wd) => {
                const day = week * 7 + wd - offset + 1;
                const date = day >= 1 && day <= dayCount ? `${month}-${String(day).padStart(2, '0')}` : null;
                const count = date ? (grouped.get(date)?.length ?? 0) : 0;
                const on = date !== null && date === selected;
                return (
                  <Pressable
                    key={wd}
                    disabled={!date}
                    onPress={() => setSelected(on ? null : date)}
                    accessibilityRole="button"
                    accessibilityLabel={date ? `${formatDate(date)}: ${count}` : undefined}
                    style={{
                      flex: 1,
                      aspectRatio: 1,
                      margin: 2,
                      borderRadius: 8,
                      borderWidth: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderColor: on ? colors.primary : date === today ? colors.activeBorder : date ? colors.border : 'transparent',
                      backgroundColor: on ? colors.activeBg : 'transparent',
                    }}>
                    {date && (
                      <>
                        <AppText variant="caption">{day}</AppText>
                        {count > 0 && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tone('-278dda') }} />}
                      </>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
          {selected && (
            <View style={{ marginTop: 10, gap: 4 }}>
              <AppText variant="label">{formatDate(selected)}</AppText>
              {(grouped.get(selected) ?? []).map(dose)}
            </View>
          )}
        </View>
      ) : (
        [...grouped].map(([date, events]) => (
          <View key={date} style={{ gap: 2, paddingTop: 8, borderTopWidth: 1, borderColor: colors.border }}>
            <AppText variant="label">{formatDate(date)}</AppText>
            {events.map(dose)}
          </View>
        ))
      )}
      {grouped.size === 0 && (
        <AppText variant="caption" muted>
          {t('No events this month.')}
        </AppText>
      )}
    </Panel>
  );
}

export default function Planner() {
  const { plans, loaded, syncing, syncError, lastSync, permissions, resync } = usePlanner();
  const { medicines } = usePrescription();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const notificationsOn = permissions?.notifications === 'granted';

  const pending =
    medicines?.confirmed && medicines.records
      ? medicines.records
          .map((record, index) => ({ record, index }))
          .filter(({ index }) => !plans.some((p) => p.source?.analysisId === medicines.analysis_id && p.source.recordIndex === index))
      : [];

  if (!loaded) {
    return (
      <Screen>
        <LoadingRow text="Loading your planner…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeading
        eyebrow="Schedule & reminders"
        title="Manual Medicine Planner"
        description="Your entries create a calendar and reminders on this phone. You choose every dose and time."
      />
      <Notice>{"Demo planner — follow your clinician's instructions"}</Notice>
      <AppText variant="caption" muted>
        {t('Plans are saved only on this phone for your account. This is not a secure medical record. Use fictional data. Reminders are sent as notifications on this phone.')}
      </AppText>

      <DueNow plans={plans} />
      <ReminderSetup />
      {notificationsOn && plans.length > 0 && <ReminderReliability />}
      {syncing && <LoadingRow text="Updating reminders…" />}
      {syncError && (
        <Notice tone="danger">
          <View style={{ gap: 6 }}>
            <AppText variant="caption">{syncError}</AppText>
            <TextLink title="Try again" icon="refresh" onPress={resync} />
          </View>
        </Notice>
      )}
      {lastSync?.schedule.renewAt && notificationsOn && (
        <Notice>
          {translate(
            'Android limits how many reminders an app can set, so reminders are scheduled until {0}. You will get a reminder then to open MediSaathi and schedule more.',
            [formatMoment(lastSync.schedule.renewAt)],
          )}
        </Notice>
      )}

      {/* PrescriptionPlannerPrefill */}
      {pending.length > 0 && (
        <Panel>
          <AppText variant="heading">{t('From your confirmed prescription')}</AppText>
          <AppText variant="caption" muted>
            {t('Name, strength and duration are filled in from your prescription, and the dose too when it is written in the direction you linked. You check each one and choose the start date and times; the written pattern is shown as written and never turned into times.')}
          </AppText>
          {pending.map(({ record, index }) => (
            <View key={index} style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderColor: colors.border }}>
              <AppText variant="label">{`${record.name ?? t('Unknown medicine')}${record.strength ? ` ${record.strength}` : ''}`}</AppText>
              {record.frequency_pattern && <AppText variant="caption" muted>{`${t('As written:')} ${record.frequency_pattern}`}</AppText>}
              <Button small variant="secondary" icon="add" title="Add a medicine" onPress={() => router.push({ pathname: '/plan-editor', params: { record: String(index) } })} />
            </View>
          ))}
        </Panel>
      )}

      <Panel>
        <AppText variant="heading">{t('Add a medicine')}</AppText>
        <AppText variant="caption" muted>
          {t('One event is created for each time you enter, on every day of the course. These are your entries, not prescribed recommendations.')}
        </AppText>
        <Button icon="add-circle" title="Add a medicine" onPress={() => router.push('/plan-editor')} />
      </Panel>

      {plans.length === 0 ? (
        <EmptyState icon="calendar-days" title="No medicines planned yet" message="Add medicines from a confirmed prescription, or add one yourself. You choose the dose and the reminder times." />
      ) : (
        <>
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} status={lastSync?.schedule.perPlan[plan.id]} notificationsOn={notificationsOn} />
          ))}
          <Calendar plans={plans} />
        </>
      )}
    </Screen>
  );
}
