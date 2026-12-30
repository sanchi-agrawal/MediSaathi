// The cold-start screen, matching the website's ServerWaking panel: the free
// Render server sleeps when idle and the first request can take 30-60 seconds.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { spacing, useTheme } from '@/theme';
import { Icon } from './Icon';
import { AppText, Button, Panel } from './ui';

type Mode = 'connecting' | 'waking' | 'offline';

export function ServerWaking({ mode, error, onRetry }: { mode: Mode; error?: string | null; onRetry?: () => void }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const offline = mode === 'offline';
  const seconds = useElapsedSeconds(!offline);
  const pulse = usePulse(!offline);
  const coral = colors.iconCoral;

  return (
    <Panel style={styles.panel}>
      <View style={styles.markWrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {!offline && (
          <Animated.View
            style={[
              styles.ring,
              { borderColor: coral.border, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
              { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.25] }) }] },
            ]}
          />
        )}
        <View style={[styles.mark, { backgroundColor: coral.bg, borderColor: coral.border }]}>
          <Icon name="activity" size={30} strokeWidth={2.4} color={colors.primary} />
        </View>
      </View>
      <View accessibilityLiveRegion="polite" accessibilityRole={offline ? 'alert' : undefined} style={styles.copy}>
        <AppText variant="eyebrow" color={colors.primary} style={styles.center}>
          {t(offline ? 'SERVER NOT ANSWERING' : 'STARTING UP')}
        </AppText>
        <AppText variant="title" style={styles.center}>
          {t(offline ? 'The server is not answering' : mode === 'waking' ? 'Waking up MediSaathi' : 'Connecting to MediSaathi')}
        </AppText>
        <AppText muted style={styles.center}>
          {offline
            ? error ?? t('Check your internet connection, then try again.')
            : t('The free demo server sleeps when nobody is using it. The first visit can take up to a minute. Your planner and reminders work meanwhile.')}
        </AppText>
        {!offline && (
          <AppText muted variant="caption" style={[styles.center, { fontVariant: ['tabular-nums'] }]}>
            {t('{0} s', [seconds])}
          </AppText>
        )}
      </View>
      {offline && onRetry && <Button title="Check again" variant="secondary" icon="refresh" onPress={onRetry} />}
    </Panel>
  );
}

function useElapsedSeconds(running: boolean) {
  const [started] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return Math.max(0, Math.floor((now - started) / 1000));
}

/** A soft ring around the mark; skipped when the phone asks for reduced motion. */
function usePulse(running: boolean) {
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!running) return;
    let loop: Animated.CompositeAnimation | undefined;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled || reduce) return;
      loop = Animated.loop(Animated.timing(value, { toValue: 1, duration: 1800, easing: Easing.out(Easing.ease), useNativeDriver: true }));
      loop.start();
    }, () => {});
    return () => {
      cancelled = true;
      loop?.stop();
      value.setValue(0);
    };
  }, [running, value]);
  return value;
}

const styles = StyleSheet.create({
  panel: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  markWrap: { width: 90, height: 90, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 90, height: 90, borderRadius: 45, borderWidth: 2 },
  mark: { width: 72, height: 72, borderRadius: 36, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  copy: { alignItems: 'center', gap: spacing.sm },
  center: { textAlign: 'center' },
});
