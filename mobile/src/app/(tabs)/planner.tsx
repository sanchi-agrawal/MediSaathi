import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, View } from 'react-native';

import { ReminderReliability } from '@/components/ReminderReliability';
import { AppText, Button, Card, EmptyState, Notice, Screen } from '@/components/ui';
import { formatDate, formatMoment, formatTime } from '@/lib/format';
import { dosesBetween, formatDose, lastDate, type Plan, type PlanStatus } from '@/lib/planner';
import { sendTestReminder } from '@/lib/reminders';
import { usePlanner } from '@/state/planner';
import { usePrescription } from '@/state/prescription';
import { spacing, useTheme } from '@/theme';

function ReminderSetup() {
  const { permissions, enableNotifications, enableExactAlarms } = usePlanner();
  const [exactNote, setExactNote] = useState<string | null>(null);
  const [testSent, setTestSent] = useState(false);
  if (!permissions) return null;

  if (permissions.notifications !== 'granted') {
    const blocked = permissions.notifications === 'denied' && !permissions.canAskAgain;
    return (
      <Card>
        <AppText variant="subheading">Turn on reminders</AppText>
        <AppText variant="caption" muted>MediSaathi needs permission to show a notification when each dose is due.</AppText>
        {blocked ? (
          <Button title="Open settings" icon="settings" onPress={() => void Linking.openSettings()} />
        ) : (
          <Button title="Allow notifications" icon="notifications" onPress={() => void enableNotifications()} />
        )}
      </Card>
    );
  }

  return (
    <>
      {!permissions.exactAlarms && (
        <Notice tone="warning" title="Reminders may arrive a few minutes late">
          <AppText variant="caption">{'Android needs the "Alarms & reminders" permission to deliver reminders exactly on time.'}</AppText>
          <Button
            title="Allow exact timing"
            variant="ghost"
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
          {exactNote && <AppText variant="caption">{exactNote}</AppText>}
        </Notice>
      )}
      <Button
        title={testSent ? 'Test reminder coming in 10 seconds…' : 'Send a test reminder'}
        icon="notifications-outline"
        variant="ghost"
        disabled={testSent}
        onPress={async () => {
          await sendTestReminder();
          setTestSent(true);
          setTimeout(() => setTestSent(false), 12_000);
        }}
      />
    </>
  );
}

/** The current time, refreshed every minute. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const DUE_WINDOW_MS = 2 * 60 * 60 * 1000;

/** Doses from the last 2 hours: the detail behind a "Time for your medicine" reminder. */
function DueNow({ plans }: { plans: Plan[] }) {
  const now = useNow();
  const { colors } = useTheme();
  const due = plans
    .flatMap((plan) => dosesBetween(plan, new Date(now.getTime() - DUE_WINDOW_MS), now).map((d) => ({ plan, at: d.at })))
    .sort((a, b) => b.at.getTime() - a.at.getTime());
  if (due.length === 0) return null;
  return (
    <Card>
      <AppText variant="subheading">Due in the last 2 hours</AppText>
      {due.map(({ plan, at }) => (
        <View key={`${plan.id}-${at.getTime()}`} style={{ gap: 2 }}>
          <AppText variant="label">
            {`${at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · ${plan.name}${plan.strength ? ` ${plan.strength}` : ''}`}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>{formatDose(plan.doseAmount, plan.doseUnit)}</AppText>
        </View>
      ))}
    </Card>
  );
}

function reminderLine(plan: Plan, status: PlanStatus | undefined, notificationsOn: boolean) {
  if (!status) return 'Updating reminders…';
  if (status.remainingDoses === 0) return 'Course finished.';
  if (!notificationsOn) return 'Reminders are off.';
  if (status.complete) return `All reminders scheduled, until the course ends on ${formatDate(lastDate(plan))}.`;
  if (!status.scheduledUntil) return 'Open MediSaathi again soon so it can schedule these reminders.';
  return `Reminders scheduled until ${formatMoment(status.scheduledUntil)}. Open the app before then to schedule more.`;
}

function PlanCard({ plan, status, notificationsOn }: { plan: Plan; status?: PlanStatus; notificationsOn: boolean }) {
  const { deletePlan } = usePlanner();
  const { colors } = useTheme();
  return (
    <Card>
      <AppText variant="heading">{plan.name}{plan.strength ? ` ${plan.strength}` : ''}</AppText>
      {plan.source && <AppText variant="caption" color={colors.info}>From your prescription</AppText>}
      <AppText>{formatDose(plan.doseAmount, plan.doseUnit)} at {plan.times.map(formatTime).join(', ')}</AppText>
      <AppText variant="caption" muted>
        {formatDate(plan.startDate)} to {formatDate(lastDate(plan))} ({plan.days} days)
      </AppText>
      {status?.nextDose && <AppText variant="caption">Next dose: {formatMoment(status.nextDose)}</AppText>}
      <AppText variant="caption" color={status && !status.complete ? colors.warning : colors.textMuted}>
        {reminderLine(plan, status, notificationsOn)}
      </AppText>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button title="Edit" icon="create" variant="secondary" onPress={() => router.push({ pathname: '/plan-editor', params: { id: plan.id } })} />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Delete"
            icon="trash"
            variant="ghost"
            onPress={() =>
              Alert.alert('Delete this medicine?', `${plan.name} and its reminders will be removed.`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => void deletePlan(plan.id) },
              ])
            }
          />
        </View>
      </View>
    </Card>
  );
}

export default function Planner() {
  const { plans, loaded, syncing, syncError, lastSync, permissions, resync } = usePlanner();
  const { medicines } = usePrescription();
  const { colors } = useTheme();
  const notificationsOn = permissions?.notifications === 'granted';

  // Confirmed prescription medicines that are not in the planner yet.
  const pending =
    medicines?.confirmed && medicines.records
      ? medicines.records
          .map((record, index) => ({ record, index }))
          .filter(({ index }) => !plans.some((p) => p.source?.analysisId === medicines.analysis_id && p.source.recordIndex === index))
      : [];

  if (!loaded) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppText variant="title">Planner</AppText>
      <DueNow plans={plans} />
      <ReminderSetup />
      {notificationsOn && plans.length > 0 && <ReminderReliability />}

      {syncing && <AppText variant="caption" muted>Updating reminders…</AppText>}
      {syncError && (
        <Notice tone="danger">
          <AppText variant="caption">{syncError}</AppText>
          <Button title="Try again" variant="ghost" onPress={resync} />
        </Notice>
      )}
      {lastSync?.schedule.renewAt && notificationsOn && (
        <Notice tone="info">
          {`Android limits how many reminders an app can set, so reminders are scheduled until ${formatMoment(lastSync.schedule.renewAt)}. You will get a reminder then to open MediSaathi and schedule more.`}
        </Notice>
      )}

      {pending.length > 0 && (
        <Card>
          <AppText variant="subheading">From your confirmed prescription</AppText>
          {pending.map(({ record, index }) => (
            <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <AppText variant="label">{record.name ?? 'Unnamed medicine'}{record.strength ? ` ${record.strength}` : ''}</AppText>
                {record.frequency_pattern && <AppText variant="caption" muted>As written: {record.frequency_pattern}</AppText>}
              </View>
              <Button title="Add" icon="add" variant="secondary" onPress={() => router.push({ pathname: '/plan-editor', params: { record: String(index) } })} />
            </View>
          ))}
        </Card>
      )}

      {plans.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="No medicines in your planner"
          message="Add medicines from a confirmed prescription, or add one yourself. You choose the dose and the reminder times."
        />
      ) : (
        plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} status={lastSync?.schedule.perPlan[plan.id]} notificationsOn={notificationsOn} />
        ))
      )}

      <Button title="Add a medicine yourself" icon="add-circle" variant="secondary" onPress={() => router.push('/plan-editor')} />
      <Notice tone="info">{"Reminders are a memory aid. Always follow your doctor's or pharmacist's instructions."}</Notice>
    </Screen>
  );
}
