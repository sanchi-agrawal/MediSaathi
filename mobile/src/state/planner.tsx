// Medicine plans, saved on the phone per account, and their reminders.
// Plans never go to the server: the server keeps prescriptions only briefly.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { getLanguage, translate, useLanguage } from '@/i18n';
import { formatDose, validatePlan, type Plan } from '@/lib/planner';
import { manualUnitHindi } from '@/web/i18n/manualPlannerHindi';
import * as reminders from '@/lib/reminders';
import type { ReminderPermissions, SyncResult } from '@/lib/reminders';
import { useAuth } from './auth';

// Keyed by the account's email (lower-cased), so plans survive the demo
// server forgetting the account and giving it a new id.
const storageKey = (accountKey: string) => `medisaathi.plans.v2:${accountKey}`;
// Phase 3 builds keyed plans by server user id.
const legacyKey = (userId: string) => `medisaathi.plans.v1:${userId}`;
/** Account deleted: remove its plans from this phone too. */
export async function deleteStoredPlans(accountKey: string, userId?: string) {
  await AsyncStorage.removeItem(storageKey(accountKey)).catch(() => {});
  if (userId) await AsyncStorage.removeItem(legacyKey(userId)).catch(() => {});
}
const RESYNC_AFTER_MS = 30 * 60 * 1000;
// A phone-wide setting, not per account: it is about who can see this phone.
const PRIVACY_KEY = 'medisaathi.privacy.v1';

function timeZoneKey() {
  let name = '';
  try {
    name = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    // Offset alone still detects most changes.
  }
  return `${new Date().getTimezoneOffset()}|${name}`;
}

interface PlannerState {
  plans: Plan[];
  loaded: boolean;
  syncing: boolean;
  syncError: string | null;
  lastSync: SyncResult | null;
  permissions: ReminderPermissions | null;
  /** Hide medicine names in reminder text (lock screen). Default on. */
  hideNames: boolean;
  setHideNames: (hide: boolean) => Promise<void>;
  savePlan: (plan: Plan) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;
  enableNotifications: () => Promise<void>;
  enableExactAlarms: () => Promise<'granted' | 'denied' | 'unavailable'>;
  resync: () => void;
}

const Ctx = createContext<PlannerState | null>(null);

/** Remounts per account. Works without the server: everything here is on the phone. */
export function PlannerProvider({ children }: { children: ReactNode }) {
  const { accountKey, user } = useAuth();
  return (
    <AccountPlannerProvider key={accountKey ?? 'signed-out'} userId={accountKey} legacyId={user?.id ?? null}>
      {children}
    </AccountPlannerProvider>
  );
}

function AccountPlannerProvider({
  userId,
  legacyId,
  children,
}: {
  userId: string | null;
  legacyId: string | null;
  children: ReactNode;
}) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<SyncResult | null>(null);
  const [permissions, setPermissionsState] = useState<ReminderPermissions | null>(null);
  const permissionsRef = useRef<ReminderPermissions | null>(null);
  const setPermissions = useCallback((next: ReminderPermissions) => {
    permissionsRef.current = next;
    setPermissionsState(next);
  }, []);
  const plansRef = useRef<Plan[]>([]);
  const [hideNames, setHideNamesState] = useState(true);
  const hideNamesRef = useRef(true);
  const legacyIdRef = useRef(legacyId);
  // Syncs run one after another so cancel/schedule never interleave.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const synced = useRef<{ at: number; zone: string } | null>(null);

  const runSync = useCallback((list: Plan[]) => {
    queue.current = queue.current.then(async () => {
      setSyncing(true);
      try {
        const hi = getLanguage() === 'hi';
        const result = await reminders.syncReminders(list, {
          hideNames: hideNamesRef.current,
          t: translate,
          doseLabel: hi ? (amount, unit) => `${amount} ${manualUnitHindi[unit] ?? unit}` : formatDose,
        });
        setLastSync(result);
        setPermissions(result.permissions);
        setSyncError(null);
        synced.current = { at: Date.now(), zone: timeZoneKey() };
      } catch (e) {
        if (__DEV__) console.warn('Reminder sync failed', e);
        setSyncError('Reminders could not be updated. Open the planner to try again.');
      } finally {
        setSyncing(false);
      }
    });
  }, [setPermissions]);

  const persist = useCallback(
    async (next: Plan[]) => {
      plansRef.current = next;
      setPlans(next);
      if (userId) await AsyncStorage.setItem(storageKey(userId), JSON.stringify(next));
      runSync(next);
    },
    [userId, runSync],
  );

  // Load this account's plans, then schedule their reminders.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    // Read once at mount; a later id change (account re-created) must not reload.
    const oldKey = legacyIdRef.current ? legacyKey(legacyIdRef.current) : null;
    const privacy = AsyncStorage.getItem(PRIVACY_KEY).catch(() => null);
    AsyncStorage.getItem(storageKey(userId))
      .then((raw) => (raw === null && oldKey ? AsyncStorage.getItem(oldKey) : raw))
      .catch(() => null)
      .then(async (raw) => {
        const hide = (await privacy) !== 'show';
        if (cancelled) return;
        hideNamesRef.current = hide;
        setHideNamesState(hide);
        const list: Plan[] = [];
        try {
          for (const item of raw ? (JSON.parse(raw) as Plan[]) : []) {
            try {
              list.push(validatePlan(item));
            } catch {
              // Skip a corrupted entry rather than losing every plan.
            }
          }
        } catch {
          // Unreadable storage: start empty.
        }
        plansRef.current = list;
        setPlans(list);
        setLoaded(true);
        runSync(list);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, runSync]);

  // Back in the app: re-check permissions; re-sync after a time-zone change,
  // after a while (extends the window), or when notification access changed.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !userId) return;
      reminders
        .getReminderPermissions()
        .then((next) => {
          const prev = permissionsRef.current;
          const last = synced.current;
          const stale = !last || Date.now() - last.at > RESYNC_AFTER_MS || last.zone !== timeZoneKey();
          const changed = prev?.notifications !== next.notifications || prev?.exactAlarms !== next.exactAlarms;
          setPermissions(next);
          if (stale || changed) runSync(plansRef.current);
        })
        .catch(() => {});
    });
    return () => sub.remove();
  }, [userId, runSync, setPermissions]);

  // Reminder text follows the app language: reschedule when it changes.
  const { language } = useLanguage();
  const lastLanguage = useRef(language);
  useEffect(() => {
    if (lastLanguage.current === language) return;
    lastLanguage.current = language;
    if (userId && loaded) runSync(plansRef.current);
  }, [language, userId, loaded, runSync]);

  // Tapping a reminder opens the planner.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(() => router.navigate('/planner'));
    return () => sub.remove();
  }, []);

  const savePlan = useCallback(
    async (plan: Plan) => {
      const valid = validatePlan(plan);
      const exists = plansRef.current.some((p) => p.id === valid.id);
      await persist(exists ? plansRef.current.map((p) => (p.id === valid.id ? valid : p)) : [...plansRef.current, valid]);
    },
    [persist],
  );

  const deletePlan = useCallback(async (id: string) => persist(plansRef.current.filter((p) => p.id !== id)), [persist]);

  const enableNotifications = useCallback(async () => {
    const next = await reminders.requestNotificationPermission();
    setPermissions(next);
    runSync(plansRef.current);
  }, [runSync, setPermissions]);

  const enableExactAlarms = useCallback(async () => {
    const result = await reminders.requestExactAlarms();
    setPermissions(await reminders.getReminderPermissions());
    if (result === 'granted') runSync(plansRef.current);
    return result;
  }, [runSync, setPermissions]);

  const resync = useCallback(() => runSync(plansRef.current), [runSync]);

  const setHideNames = useCallback(
    async (hide: boolean) => {
      hideNamesRef.current = hide;
      setHideNamesState(hide);
      await AsyncStorage.setItem(PRIVACY_KEY, hide ? 'hide' : 'show').catch(() => {});
      runSync(plansRef.current);
    },
    [runSync],
  );

  return (
    <Ctx.Provider
      value={{ plans, loaded, syncing, syncError, lastSync, permissions, hideNames, setHideNames, savePlan, deletePlan, enableNotifications, enableExactAlarms, resync }}>
      {children}
    </Ctx.Provider>
  );
}

export function usePlanner() {
  const value = useContext(Ctx);
  if (!value) throw new Error('usePlanner must be used inside PlannerProvider');
  return value;
}
