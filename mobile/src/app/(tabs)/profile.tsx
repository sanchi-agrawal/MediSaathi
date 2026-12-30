// "More": the website's sidebar pages that don't have their own tab (My
// medicines, Strip Expiry, Medicine pricing) followed by the website's
// Settings page (frontend/src/pages/Settings.tsx): Profile, Appearance,
// Language, Account & Security, Privacy & Data, Danger Zone. Mobile-only
// sections: Reminders, Connection, and the demo safety notice.
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import * as authApi from '@/api/auth';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/api/auth';
import { ApiError, userMessage } from '@/api/errors';
import { checkWriteAccess } from '@/api/health';
import { initials } from '@/components/DashboardTopBar';
import { Checkbox, SwitchRow, TextField } from '@/components/form';
import { Icon, type IconName } from '@/components/Icon';
import { ReminderReliability } from '@/components/ReminderReliability';
import { ServerStatusCard } from '@/components/ServerStatusCard';
import { AppText, Button, DemoDisclaimer, IconBadge, Notice, PageHeading, Panel, Screen, TextLink } from '@/components/ui';
import { API_BASE_URL } from '@/config';
import { useSignOut } from '@/hooks/useSignOut';
import { translate, translateError, useLanguage } from '@/i18n';
import { formatMoment } from '@/lib/format';
import { cancelAllReminders } from '@/lib/reminders';
import { useAuth } from '@/state/auth';
import { deleteStoredPlans, usePlanner } from '@/state/planner';
import { usePrescription } from '@/state/prescription';
import { FONT, useTheme } from '@/theme';

const LINKS: { to: Href; label: string; icon: IconName }[] = [
  { to: '/medicines', label: 'My medicines', icon: 'pill' },
  { to: '/expiry', label: 'Strip Expiry', icon: 'scan' },
  { to: '/prices', label: 'Medicine pricing', icon: 'indian-rupee' },
];

const FORM_ERRORS: Record<string, string> = {
  invalid_name: 'Enter your full name (2–100 characters).',
  password_policy: 'Password must contain at least 6 characters.',
  password_mismatch: 'Passwords must match.',
  current_password_incorrect: 'Current password is incorrect.',
  deletion_confirmation_required: 'Enter your current password and explicitly confirm deletion.',
  demo_account_protected: 'The shared demo account cannot be renamed, changed or deleted. Create your own fictional account to try these settings.',
};

function SectionTitle({ icon, title, danger }: { icon: IconName; title: string; danger?: boolean }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon name={icon} size={20} color={danger ? colors.errorText : colors.primary} />
      <AppText variant="heading">{t(title)}</AppText>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const { t } = useLanguage();
  return (
    <View style={{ gap: 2 }}>
      <AppText variant="caption" muted>
        {t(label)}
      </AppText>
      <AppText variant="caption" selectable>
        {value}
      </AppText>
    </View>
  );
}

export default function More() {
  const { colors, tone, appearance, setAppearance } = useTheme();
  const { t, language, setLanguage } = useLanguage();
  const { user, accountKey, session, restoredOnLaunch, updateUser, forgetSession } = useAuth();
  const { confirmSignOut, signingOut } = useSignOut();
  const { clear } = usePrescription();
  const { plans, permissions, lastSync, hideNames, setHideNames } = usePlanner();

  // The field shows the saved name until the user edits it.
  const [edited, setName] = useState<string | null>(null);
  const name = edited ?? user?.full_name ?? '';
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [clearAck, setClearAck] = useState(false);
  const [open, setOpen] = useState(false);
  const [deleteAck, setDeleteAck] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [check, setCheck] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const lock = useRef(false);
  const online = session === 'active';

  async function run(kind: string, action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(kind);
    setError(null);
    setMessage('');
    try {
      await action();
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy('');
    }
  }
  const fail = (key: string) => setError(new ApiError(key, key));

  /** Password changed or account deleted: the server already signed this session out. */
  async function signedOut(deleted: boolean) {
    clear();
    await cancelAllReminders().catch(() => {});
    if (deleted && accountKey) await deleteStoredPlans(accountKey, user?.id);
    await forgetSession();
  }

  async function saveProfile() {
    const fullName = name.trim().replace(/\s+/g, ' ');
    if (fullName.length < 2 || fullName.length > 100 || !/\p{L}/u.test(fullName)) return fail('invalid_name');
    await run('profile', async () => {
      updateUser(await authApi.updateName(fullName));
      setName(null);
      setMessage('Profile updated.');
    });
  }
  async function changePassword() {
    const [a, b, same] = [current, next, next === confirm];
    setCurrent('');
    setNext('');
    setConfirm('');
    if (!a || b.length < PASSWORD_MIN || b.length > PASSWORD_MAX) return fail('password_policy');
    if (!same) return fail('password_mismatch');
    await run('password', async () => {
      await authApi.changePassword(a, b);
      await signedOut(false);
    });
  }
  async function remove() {
    const password = deletePassword;
    setDeletePassword('');
    if (!password || !deleteAck) return fail('deletion_confirmation_required');
    await run('delete', async () => {
      await authApi.deleteAccount(password);
      setOpen(false);
      await signedOut(true);
    });
  }
  async function runCheck() {
    setCheck(null);
    try {
      const outcome = await checkWriteAccess();
      setCheck(
        outcome === 'accepted'
          ? { tone: 'success', text: translate('The server accepts requests from this app.') }
          : { tone: 'danger', text: translate(userMessage(new ApiError('origin_rejected', ''))) },
      );
    } catch (e) {
      setCheck({ tone: 'danger', text: translate(userMessage(e)) });
    }
  }

  if (!user) return null;
  const date = (seconds: number) =>
    new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(seconds * 1000));
  const errorLabel =
    error instanceof ApiError && FORM_ERRORS[error.category]
      ? t(FORM_ERRORS[error.category])
      : error instanceof ApiError && !['network_error', 'timeout', 'server_waking', 'rate_limited', 'session_expired'].includes(error.category)
        ? translateError(error.category, error.message)
        : error
          ? translate(userMessage(error))
          : '';

  return (
    <Screen>
      <PageHeading eyebrow="YOUR PREFERENCES" title="Settings" description="Manage your profile, appearance, language and local account." />

      {/* Sidebar pages without their own tab, in the sidebar's order. */}
      <Panel>
        <AppText variant="micro" muted>
          {t('YOUR HEALTH SPACE')}
        </AppText>
        {LINKS.map(({ to, label, icon }) => (
          <Pressable
            key={label}
            onPress={() => router.push(to)}
            accessibilityRole="button"
            accessibilityLabel={t(label)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              minHeight: 52,
              paddingHorizontal: 12,
              borderRadius: 10,
              backgroundColor: pressed ? colors.activeBg : 'transparent',
            })}>
            <Icon name={icon} size={19} color={colors.navMuted} />
            <AppText variant="label" style={{ flex: 1 }}>
              {t(label)}
            </AppText>
            <Icon name="chevron-forward" size={14} color={colors.navMuted} />
          </Pressable>
        ))}
        {/* sidebar-care */}
        <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 14, gap: 8 }}>
          <IconBadge icon="shield-checkmark" />
          <AppText variant="label">{t('A little help, a clearer path.')}</AppText>
          <AppText variant="caption" muted>
            {t('Check every detail with your healthcare professional.')}
          </AppText>
          <TextLink title="Review a prescription" onPress={() => router.navigate('/scan')} />
        </View>
      </Panel>

      {message ? <Notice>{message}</Notice> : null}
      {error && !open ? <Notice tone="danger">{errorLabel}</Notice> : null}

      {/* Profile */}
      <Panel>
        <SectionTitle icon="person" title="Profile" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <LinearGradient colors={[colors.primary, colors.blue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: FONT.en.semibold, fontSize: 23, color: colors.onPrimary }}>{initials(user.full_name)}</Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <AppText variant="subheading">{user.full_name}</AppText>
            <AppText variant="caption" muted selectable>
              {user.email}
            </AppText>
          </View>
        </View>
        <TextField label="Full Name" value={name} onChangeText={setName} maxLength={100} editable={!busy && online} autoComplete="name" />
        <AppText variant="caption" muted>
          {t('Your email and account ownership cannot be changed here. Email ownership is not verified.')}
        </AppText>
        <Button title={busy === 'profile' ? 'Saving…' : 'Save profile'} disabled={!!busy || !online} onPress={() => void saveProfile()} />
      </Panel>

      {/* Appearance */}
      <Panel>
        <SectionTitle icon="palette" title="Appearance" />
        <AppText variant="caption" muted>
          {t('Choose a look for the entire app. Your preference is saved on this phone.')}
        </AppText>
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }} accessibilityRole="radiogroup" accessibilityLabel={t('Website theme')}>
          {(
            [
              ['dark', 'moon', 'Dark mode', 'Midnight navy and coral'],
              ['light', 'sun', 'Light mode', 'White and purple'],
            ] as const
          ).map(([value, icon, title, sub]) => {
            const on = appearance === value;
            return (
              <Pressable
                key={value}
                onPress={() => setAppearance(value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${t(title)}, ${t(sub)}`}
                style={{
                  flex: 1,
                  minWidth: 135,
                  gap: 10,
                  padding: 18,
                  borderRadius: 14,
                  borderWidth: on ? 2 : 1,
                  borderColor: on ? colors.primary : colors.border,
                  backgroundColor: colors.surfaceMuted,
                }}>
                <Icon name={icon} size={22} color={colors.primary} />
                <AppText variant="label">{t(title)}</AppText>
                <AppText variant="caption" muted>
                  {t(sub)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Panel>

      {/* Language */}
      <Panel>
        <SectionTitle icon="languages" title="Language" />
        <AppText variant="caption" muted>
          {t('Update interface language without reloading. Medical source text stays unchanged.')}
        </AppText>
        <View style={{ flexDirection: 'row', gap: 10 }} accessibilityRole="radiogroup" accessibilityLabel={t('Interface language')}>
          {(['en', 'hi'] as const).map((lang) => {
            const on = language === lang;
            return (
              <Pressable
                key={lang}
                onPress={() => setLanguage(lang)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={{
                  flex: 1,
                  minHeight: 48,
                  borderRadius: 9,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: on ? 2 : 1,
                  borderColor: on ? colors.primary : colors.secondaryBorder,
                }}>
                <Text style={{ fontFamily: lang === 'hi' ? FONT.hi.semibold : FONT.en.semibold, fontSize: 14, color: colors.secondaryText }}>{lang === 'en' ? 'English' : 'हिंदी'}</Text>
              </Pressable>
            );
          })}
        </View>
      </Panel>

      {/* Reminders (mobile only) */}
      <Panel>
        <SectionTitle icon="notifications" title="Reminders" />
        <SwitchRow
          label="Hide medicine names on the lock screen"
          description={
            hideNames
              ? 'Reminders say "Time for your medicine". Open the app to see which one.'
              : 'Reminders show the medicine name and dose, even on the lock screen.'
          }
          value={hideNames}
          onChange={(value) => void setHideNames(value)}
        />
        <Fact label="Notifications" value={t(permissions ? (permissions.notifications === 'granted' ? 'On' : 'Off (turn on in Schedule)') : 'Checking…')} />
        <Fact
          label="Exact timing (Alarms & reminders)"
          value={t(permissions ? (permissions.exactAlarms ? 'On' : 'Off: reminders may be a few minutes late') : 'Checking…')}
        />
        <Fact label="Medicines in planner" value={String(plans.length)} />
        <Fact
          label="Scheduled reminders"
          value={
            !lastSync
              ? t('Updating…')
              : lastSync.scheduledCount === 0
                ? t('None')
                : lastSync.schedule.renewAt
                  ? t('{0}, until {1}', [lastSync.scheduledCount, formatMoment(lastSync.schedule.renewAt)])
                  : t('{0} (all remaining doses)', [lastSync.scheduledCount])
          }
        />
        <ReminderReliability />
      </Panel>

      {/* Account & Security */}
      <Panel>
        <SectionTitle icon="shield-checkmark" title="Account & Security" />
        <AppText variant="caption" muted>
          {t('Changing your password signs out all sessions. Sign in again with the new password.')}
        </AppText>
        <Fact
          label="This session"
          value={t(
            session === 'active'
              ? restoredOnLaunch
                ? 'Restored automatically when the app opened (saved sign-in)'
                : 'Signed in on this launch'
              : session === 'expired'
                ? 'Ended. Sign in again to scan (planner still works).'
                : session === 'unreachable'
                  ? "Server can't be reached (planner still works)."
                  : 'Checking with the server…',
          )}
        />
        {online && user.expires_at > 0 && <Fact label="Current session expires" value={date(user.expires_at)} />}
        {user.created_at !== undefined && <Fact label="Account created" value={date(user.created_at)} />}
        <TextField label="Current password" value={current} onChangeText={setCurrent} password autoComplete="current-password" maxLength={128} editable={!busy && online} />
        <TextField label="New password" value={next} onChangeText={setNext} password autoComplete="new-password" maxLength={PASSWORD_MAX} editable={!busy && online} hint="Password must contain at least 6 characters." />
        <TextField label="Confirm Password" value={confirm} onChangeText={setConfirm} password autoComplete="new-password" maxLength={128} editable={!busy && online} />
        <Button title="Change password" disabled={!!busy || !online} loading={busy === 'password'} onPress={() => void changePassword()} />
        <Button title="Sign out of this session" variant="secondary" icon="log-out" loading={signingOut} disabled={!!busy} onPress={confirmSignOut} />
      </Panel>

      {/* Privacy & Data */}
      <Panel>
        <SectionTitle icon="database" title="Privacy & Data" />
        <AppText variant="caption" muted>
          {t('The server stores your name, email, password hash and hashed session tokens. Passwords are never stored as plaintext.')}
        </AppText>
        <AppText variant="caption" muted>
          {t('Prescriptions, images, confirmations and schedules are temporary server-memory workspaces, not durable account archives. Logout, workspace expiry or server restart removes them.')}
        </AppText>
        <AppText variant="caption" muted>
          {t('Medicine plans and reminders are saved only on this phone, for your account.')}
        </AppText>
        <Checkbox
          checked={clearAck}
          disabled={!!busy || !online}
          onChange={setClearAck}
          label="Clear my current temporary prescription and strip workspace, including confirmations and schedules. Keep my account."
        />
        <Button
          variant="secondary"
          title="Clear temporary workspace"
          disabled={!!busy || !clearAck || !online}
          loading={busy === 'clear'}
          onPress={() =>
            void run('clear', async () => {
              await authApi.clearWorkspace();
              clear();
              setClearAck(false);
              setMessage('Temporary workspace cleared. Your account is unchanged.');
            })
          }
        />
      </Panel>

      {/* Danger Zone */}
      <Panel style={{ borderColor: colors.errorBorder }}>
        <SectionTitle icon="trash" title="Danger Zone" danger />
        <AppText variant="caption" muted>
          {t('Account deletion cannot be undone in this app. All local sign-in sessions will be revoked.')}
        </AppText>
        <DangerButton
          title="Delete Account"
          disabled={!!busy || !online}
          onPress={() => {
            setDeleteAck(false);
            setError(null);
            setOpen(true);
          }}
        />
      </Panel>

      {/* Connection (mobile only) */}
      <Panel>
        <SectionTitle icon="activity" title="Connection" />
        <ServerStatusCard />
        <Fact label="Server" value={API_BASE_URL} />
        <Fact label="App version" value={Constants.expoConfig?.version ?? 'unknown'} />
        <Button title="Check connection security" variant="secondary" icon="shield-checkmark" onPress={() => void runCheck()} />
        {check && <Notice tone={check.tone}>{check.text}</Notice>}
      </Panel>

      <DemoDisclaimer />
      <AppText variant="caption" color={tone('-7891a9')}>
        {language === 'hi' ? 'स्थानीय खाता · पर्चे अस्थायी' : t('Local account · temporary prescriptions')}
      </AppText>

      <Modal visible={open} animationType="fade" transparent onRequestClose={() => {
          if (!busy) setOpen(false);
        }}>
        <View style={{ flex: 1, backgroundColor: '#000000aa', justifyContent: 'center', padding: 16 }}>
          <SafeAreaView style={{ maxHeight: '100%' }}>
            <ScrollView contentContainerStyle={{ gap: 14, padding: 22, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }} keyboardShouldPersistTaps="handled">
              <AppText variant="heading">{t('Permanently delete this local account?')}</AppText>
              <AppText variant="caption" muted>
                {t(
                  'This deletes your local profile, password hash, all sign-in sessions and their temporary workspaces. It does not erase external archives, backups or system logs. This local mode has no durable medical archive.',
                )}
              </AppText>
              <AppText variant="caption" muted>
                {t('Your medicine plans on this phone are removed too, and their reminders are cancelled.')}
              </AppText>
              <AppText variant="label">{user.email}</AppText>
              <TextField label="Current password" value={deletePassword} onChangeText={setDeletePassword} password autoComplete="current-password" maxLength={128} editable={!busy} autoFocus />
              <Checkbox checked={deleteAck} disabled={!!busy} onChange={setDeleteAck} label="I understand and explicitly confirm permanent deletion of my local account." />
              {error ? <Notice tone="danger">{errorLabel}</Notice> : null}
              <Button variant="secondary" title="Cancel" disabled={!!busy} onPress={() => setOpen(false)} />
              <DangerButton title={busy === 'delete' ? 'Deleting…' : 'Permanently delete account'} disabled={!!busy || !deleteAck} onPress={() => void remove()} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </Screen>
  );
}

/** .danger-button */
function DangerButton({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => ({
        minHeight: 48,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        backgroundColor: colors.danger,
        opacity: disabled ? 0.55 : pressed ? 0.85 : 1,
      })}>
      <Text style={{ fontFamily: FONT[language].semibold, fontSize: 13, color: colors.onPrimary }}>{t(title)}</Text>
    </Pressable>
  );
}
