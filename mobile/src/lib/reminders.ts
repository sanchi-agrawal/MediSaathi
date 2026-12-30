// Local reminders on the phone (no server, no push). One dated notification
// per dose, chosen by computeSchedule() within the ~400-alarm budget.
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { computeSchedule, doseNotificationText, formatDose, untranslated, type Plan, type Schedule, type Translator, type Unit } from './planner';

const CHANNEL_ID = 'medicine-reminders';

// Show reminders even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Android 13+ shows the permission prompt only after a channel exists. */
/**
 * Creates the reminder channel. Returns the channel id to use, or undefined to
 * use the notifications library's default channel: in Expo Go on recent Android
 * versions, creating a channel is rejected (seen on an Android 16 emulator), and
 * that must not stop reminders being scheduled.
 */
async function ensureChannel(): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Medicine reminders',
      description: 'Reminders for the medicines in your planner',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 300, 200, 300],
      // Extra layer on phones set to hide sensitive lock-screen content. Android
      // ignores this if the channel already exists (e.g. from an earlier install).
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    });
    return CHANNEL_ID;
  } catch (e) {
    if (__DEV__) console.warn('Reminder channel unavailable; using the default channel', e);
    return undefined;
  }
}

export interface ReminderPermissions {
  notifications: 'granted' | 'denied' | 'undetermined';
  canAskAgain: boolean;
  /** Android 12+: without this, Android may deliver reminders minutes late. */
  exactAlarms: boolean;
}

export async function getReminderPermissions(): Promise<ReminderPermissions> {
  const status = await Notifications.getPermissionsAsync();
  let exactAlarms = true;
  if (Platform.OS === 'android') {
    try {
      exactAlarms = (await Notifications.getExactAlarmPermissionsAsync()).granted;
    } catch {
      exactAlarms = false;
    }
  }
  return {
    notifications: status.granted ? 'granted' : status.status === 'undetermined' ? 'undetermined' : 'denied',
    canAskAgain: status.canAskAgain,
    exactAlarms,
  };
}

export async function requestNotificationPermission(): Promise<ReminderPermissions> {
  await ensureChannel();
  await Notifications.requestPermissionsAsync();
  return getReminderPermissions();
}

/**
 * Opens Android's "Alarms & reminders" setting. Returns 'unavailable' when the
 * app doesn't declare SCHEDULE_EXACT_ALARM (e.g. inside Expo Go).
 */
export async function requestExactAlarms(): Promise<'granted' | 'denied' | 'unavailable'> {
  try {
    const result = await Notifications.requestExactAlarmPermissionsAsync();
    return result.granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function cancelAllReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export interface SyncResult {
  schedule: Schedule;
  scheduledCount: number;
  permissions: ReminderPermissions;
}

/**
 * Replaces all scheduled reminders with the current plans' reminders.
 * With hideNames, dose reminders use generic text (see doseNotificationText).
 */
export async function syncReminders(
  plans: Plan[],
  options: { hideNames: boolean; t?: Translator; doseLabel?: (amount: number, unit: Unit) => string },
  now = new Date(),
): Promise<SyncResult> {
  const t = options.t ?? untranslated;
  const channelId = await ensureChannel();
  const permissions = await getReminderPermissions();
  const schedule = computeSchedule(plans, now);
  // Remove the reminders we own (doses and the renew notice); leave a pending test reminder alone.
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    pending
      .filter((n) => n.content.data?.kind !== 'test')
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  if (permissions.notifications !== 'granted') return { schedule, scheduledCount: 0, permissions };

  const byId = new Map(plans.map((p) => [p.id, p]));
  let scheduledCount = 0;
  for (const item of schedule.notifications) {
    const plan = item.planId ? byId.get(item.planId) : undefined;
    const content: Notifications.NotificationContentInput =
      item.kind === 'dose' && plan
        ? { ...doseNotificationText(plan, options.hideNames, t, options.doseLabel ?? formatDose), data: { planId: plan.id, kind: 'dose' } }
        : {
            title: t('Keep your medicine reminders going'),
            body: t('Open MediSaathi so it can schedule your next reminders.'),
            data: { kind: 'renew' },
          };
    await Notifications.scheduleNotificationAsync({
      content,
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.at, channelId },
    });
    scheduledCount++;
  }
  return { schedule, scheduledCount, permissions };
}

/** A one-off reminder 10 seconds from now, to check notifications work on this phone. */
export async function sendTestReminder(t: Translator = untranslated) {
  const channelId = await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: t('MediSaathi test reminder'), body: t('Reminders are working on this phone.'), data: { kind: 'test' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + 10_000), channelId },
  });
}

/**
 * Android's list of apps exempt from battery optimisation. Falls back to this
 * app's settings page, which on most phones also has battery and autostart options.
 */
export async function openBatterySettings() {
  try {
    await Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
  } catch {
    await Linking.openSettings();
  }
}
