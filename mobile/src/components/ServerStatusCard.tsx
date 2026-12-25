import { ActivityIndicator, View } from 'react-native';

import { useServerStatus } from '@/hooks/useServerStatus';
import { spacing, useTheme } from '@/theme';
import { AppText, Button, Card, Notice } from './ui';

export function ServerStatusCard() {
  const { phase, health, error, retry } = useServerStatus();
  const { colors } = useTheme();

  if (phase === 'ready' && health) {
    return health.gemini_configured ? (
      <Notice tone="success" title="Connected to MediSaathi">
        Prescription reading is available.
      </Notice>
    ) : (
      <Notice tone="warning" title="Connected, but AI reading is off">
        The server is up, but prescription reading is not configured on it.
      </Notice>
    );
  }

  if (phase === 'offline') {
    return (
      <Card>
        <Notice tone="danger" title="Can't reach the server">
          {error ?? undefined}
        </Notice>
        <Button title="Try again" variant="secondary" icon="refresh" onPress={() => void retry()} />
      </Card>
    );
  }

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.primary} />
        <View style={{ flex: 1 }}>
          <AppText variant="label">{phase === 'waking' ? 'Waking up the server…' : 'Connecting…'}</AppText>
          {phase === 'waking' && (
            <AppText variant="caption" muted>
              The free server sleeps when idle. The first start can take up to a minute.
            </AppText>
          )}
        </View>
      </View>
    </Card>
  );
}
