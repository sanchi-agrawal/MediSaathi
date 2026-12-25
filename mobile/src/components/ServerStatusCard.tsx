// Server status for a signed-in account, and a gate for screens that need it.
// The planner never uses these: it works without the server.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/state/auth';
import { spacing, useTheme } from '@/theme';
import { AppText, Button, Card, Notice } from './ui';

export function ServerStatusCard({ compact = false }: { compact?: boolean }) {
  const { session, sessionError, health, reconnect } = useAuth();
  const { colors } = useTheme();

  if (session === 'active') {
    if (compact) return null;
    return health && !health.gemini_configured ? (
      <Notice tone="warning" title="Connected, but AI reading is off">
        The server is up, but prescription reading is not configured on it.
      </Notice>
    ) : (
      <Notice tone="success" title="Connected to MediSaathi">
        Scanning and medicine information are available.
      </Notice>
    );
  }

  if (session === 'expired') {
    return (
      <Card>
        <Notice tone="warning" title="Sign in again to use the server">
          Your planner and reminders still work. Scanning and medicine information need you to sign in again.
        </Notice>
        <Button title="Sign in again" icon="log-in" onPress={() => router.push('/sign-in-again')} />
      </Card>
    );
  }

  if (session === 'unreachable') {
    return (
      <Card>
        <Notice tone="danger" title="Can't reach the server">
          {`${sessionError ?? 'Check your internet connection.'} Your planner and reminders still work.`}
        </Notice>
        <Button title="Try again" variant="secondary" icon="refresh" onPress={reconnect} />
      </Card>
    );
  }

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.primary} accessibilityLabel="Connecting" />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label">{session === 'waking' ? 'Waking up the server…' : 'Connecting to the server…'}</AppText>
          <AppText variant="caption" muted>
            {session === 'waking'
              ? 'The free server sleeps when idle, so the first start can take up to a minute. Your planner works meanwhile.'
              : 'Your planner works meanwhile.'}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

/** Shows `children` only while the server session is usable; otherwise the status card. */
export function NeedsServer({ title, children }: { title?: string; children: ReactNode }) {
  const { session } = useAuth();
  if (session === 'active') return <>{children}</>;
  return (
    <View style={{ gap: spacing.lg }}>
      {title && <AppText variant="title">{title}</AppText>}
      <ServerStatusCard />
    </View>
  );
}
