import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EMAIL_PATTERN } from '@/api/auth';
import { ApiError, userMessage } from '@/api/errors';
import { TextField } from '@/components/form';
import { AppText, Button, Notice, Screen } from '@/components/ui';
import { useRateLimitCooldown } from '@/hooks/useRateLimitCooldown';
import { useAuth } from '@/state/auth';
import { spacing, useTheme } from '@/theme';

export default function SignIn() {
  const { signIn } = useAuth();
  const { colors } = useTheme();
  const cooldown = useRateLimitCooldown();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waking, setWaking] = useState(false);

  async function submit() {
    setError(null);
    const emailOk = EMAIL_PATTERN.test(email.trim());
    setEmailError(emailOk ? null : 'Enter a valid email address.');
    if (!emailOk || !password) {
      if (!password) setError('Enter your password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email, password, () => setWaking(true));
    } catch (e) {
      if (e instanceof ApiError && e.category === 'rate_limited') cooldown.start();
      setError(userMessage(e));
      setPassword('');
    } finally {
      setBusy(false);
      setWaking(false);
    }
  }

  return (
    <Screen>
      <View style={{ gap: spacing.xs, marginTop: spacing.xl }}>
        <AppText variant="title">Welcome back</AppText>
        <AppText muted>Sign in to scan prescriptions and plan your medicines.</AppText>
      </View>

      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={emailError}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
      />

      {error && <Notice tone="danger">{error}</Notice>}
      {waking && busy && (
        <Notice tone="info" title="Waking up the server…">
          The free server sleeps when idle. This can take up to a minute; please keep the app open.
        </Notice>
      )}

      <Button
        title={cooldown.coolingDown ? `Try again in ${cooldown.secondsLeft}s` : 'Sign in'}
        onPress={() => void submit()}
        loading={busy}
        disabled={cooldown.coolingDown}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xs }}>
        <AppText muted>New to MediSaathi?</AppText>
        <Link href="/sign-up" replace accessibilityRole="link">
          <AppText variant="label" color={colors.primary}>Create an account</AppText>
        </Link>
      </View>

      <Notice tone="info">
        {"This is a demo server: use a test email, and don't enter real patient details."}
      </Notice>
    </Screen>
  );
}
