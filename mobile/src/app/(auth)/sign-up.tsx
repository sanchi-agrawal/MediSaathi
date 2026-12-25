import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EMAIL_PATTERN, PASSWORD_MAX, PASSWORD_MIN } from '@/api/auth';
import { ApiError, userMessage } from '@/api/errors';
import { TextField } from '@/components/form';
import { AppText, Button, Notice, Screen } from '@/components/ui';
import { useRateLimitCooldown } from '@/hooks/useRateLimitCooldown';
import { useAuth } from '@/state/auth';
import { spacing, useTheme } from '@/theme';

type Errors = Partial<Record<'name' | 'email' | 'password' | 'confirm', string>>;

function validate(name: string, email: string, password: string, confirm: string): Errors {
  const errors: Errors = {};
  const cleanName = name.trim().replace(/\s+/g, ' ');
  if (cleanName.length < 2 || cleanName.length > 100 || !/\p{L}/u.test(cleanName)) errors.name = 'Enter your name (2 to 100 characters).';
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) errors.password = `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`;
  if (confirm !== password) errors.confirm = 'Passwords do not match.';
  return errors;
}

export default function SignUp() {
  const { signUp } = useAuth();
  const { colors } = useTheme();
  const cooldown = useRateLimitCooldown();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waking, setWaking] = useState(false);

  async function submit() {
    setError(null);
    const found = validate(name, email, password, confirm);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await signUp(name, email, password, () => setWaking(true));
    } catch (e) {
      if (e instanceof ApiError && e.category === 'rate_limited') cooldown.start();
      setError(
        e instanceof ApiError && e.category === 'email_exists'
          ? 'An account with this email already exists. Sign in instead.'
          : userMessage(e),
      );
    } finally {
      setBusy(false);
      setWaking(false);
    }
  }

  return (
    <Screen>
      <View style={{ gap: spacing.xs, marginTop: spacing.xl }}>
        <AppText variant="title">Create your account</AppText>
        <AppText muted>It takes less than a minute.</AppText>
      </View>

      <TextField label="Full name" value={name} onChangeText={setName} error={errors.name} autoComplete="name" textContentType="name" />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        hint={`At least ${PASSWORD_MIN} characters`}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <TextField
        label="Confirm password"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={() => void submit()}
      />

      {error && <Notice tone="danger">{error}</Notice>}
      {waking && busy && (
        <Notice tone="info" title="Waking up the server…">
          The free server sleeps when idle. This can take up to a minute; please keep the app open.
        </Notice>
      )}

      <Button
        title={cooldown.coolingDown ? `Try again in ${cooldown.secondsLeft}s` : 'Create account'}
        onPress={() => void submit()}
        loading={busy}
        disabled={cooldown.coolingDown}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xs }}>
        <AppText muted>Already have an account?</AppText>
        <Link href="/sign-in" replace accessibilityRole="link">
          <AppText variant="label" color={colors.primary}>Sign in</AppText>
        </Link>
      </View>

      <Notice tone="info">
        Demo server: accounts can be cleared when the server restarts. Use test details only.
      </Notice>
    </Screen>
  );
}
