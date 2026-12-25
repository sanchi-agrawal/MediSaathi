import Constants from 'expo-constants';
import { useState } from 'react';
import { View } from 'react-native';

import { ApiError, userMessage } from '@/api/errors';
import { checkWriteAccess } from '@/api/health';
import { ServerStatusCard } from '@/components/ServerStatusCard';
import { AppText, Button, Card, Notice, Screen } from '@/components/ui';
import { API_BASE_URL, API_ORIGIN } from '@/config';
import { useAuth } from '@/state/auth';
import { useOnboarding } from '@/state/onboarding';
import { useSignOut } from '@/hooks/useSignOut';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <AppText variant="caption" muted>{label}</AppText>
      <AppText variant="caption" selectable>{value}</AppText>
    </View>
  );
}

const SESSION_TEXT = {
  checking: 'Checking with the server…',
  waking: 'Waking up the server…',
  expired: 'Ended. Sign in again to scan (planner still works).',
  unreachable: "Server can't be reached (planner still works).",
} as const;

const time = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toLocaleString(undefined, { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' });

export default function Profile() {
  const { user, restoredOnLaunch, session } = useAuth();
  const { confirmSignOut, signingOut } = useSignOut();
  const { reset } = useOnboarding();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  async function runCheck() {
    setChecking(true);
    setResult(null);
    try {
      const outcome = await checkWriteAccess();
      setResult(
        outcome === 'accepted'
          ? { tone: 'success', text: 'The server accepts requests from this app.' }
          : { tone: 'danger', text: userMessage(new ApiError('origin_rejected', '')) },
      );
    } catch (error) {
      setResult({ tone: 'danger', text: userMessage(error) });
    } finally {
      setChecking(false);
    }
  }

  return (
    <Screen>
      <AppText variant="title">Profile</AppText>

      {user && (
        <Card>
          <AppText variant="heading">{user.full_name}</AppText>
          <AppText muted>{user.email}</AppText>
          <Row
            label="This session"
            value={
              session !== 'active'
                ? SESSION_TEXT[session]
                : restoredOnLaunch
                  ? 'Restored automatically when the app opened (saved sign-in)'
                  : 'Signed in on this launch'
            }
          />
          {session === 'active' && user.expires_at > 0 && <Row label="Session ends" value={time(user.expires_at)} />}
          <Button title="Sign out" variant="secondary" icon="log-out" loading={signingOut} onPress={confirmSignOut} />
        </Card>
      )}

      <AppText variant="heading">Connection</AppText>
      <ServerStatusCard />
      <Card>
        <Row label="Server" value={API_BASE_URL} />
        <Row label="App origin" value={API_ORIGIN} />
        <Row label="App version" value={Constants.expoConfig?.version ?? 'unknown'} />
        <Button title="Check connection security" variant="secondary" icon="shield-checkmark" loading={checking} onPress={() => void runCheck()} />
        {result && <Notice tone={result.tone}>{result.text}</Notice>}
      </Card>

      <Button title="Show welcome screen again" variant="ghost" onPress={reset} />
    </Screen>
  );
}
