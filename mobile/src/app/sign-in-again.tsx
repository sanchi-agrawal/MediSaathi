// The account is still on this phone, but the server session ended (8 hours
// passed, the cookie was lost, or the demo server restarted and forgot it).
import { router } from 'expo-router';
import { useState } from 'react';

import { ApiError, userMessage } from '@/api/errors';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/api/auth';
import { TextField } from '@/components/form';
import { AppText, Button, Card, Notice, Screen } from '@/components/ui';
import { useRateLimitCooldown } from '@/hooks/useRateLimitCooldown';
import { useSignOut } from '@/hooks/useSignOut';
import { useAuth } from '@/state/auth';

export default function SignInAgain() {
  const { user, signInAgain, recreateAccount } = useAuth();
  const { confirmSignOut, signingOut } = useSignOut();
  const cooldown = useRateLimitCooldown();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [offerRecreate, setOfferRecreate] = useState(false);
  const [busy, setBusy] = useState<'signin' | 'recreate' | null>(null);
  const [waking, setWaking] = useState(false);

  async function attempt(kind: 'signin' | 'recreate') {
    setError(null);
    if (!password) {
      setError('Enter your password.');
      return;
    }
    if (kind === 'recreate' && (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)) {
      setError(`Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`);
      return;
    }
    setBusy(kind);
    try {
      await (kind === 'signin' ? signInAgain : recreateAccount)(password, () => setWaking(true));
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e) {
      if (e instanceof ApiError && e.category === 'rate_limited') cooldown.start();
      if (kind === 'signin' && e instanceof ApiError && e.category === 'invalid_credentials') setOfferRecreate(true);
      setError(
        kind === 'recreate' && e instanceof ApiError && e.category === 'email_exists'
          ? 'The server still has this account, so the password must be wrong. Try signing in again.'
          : userMessage(e),
      );
    } finally {
      setBusy(null);
      setWaking(false);
    }
  }

  if (!user) return null;
  const blocked = cooldown.coolingDown || busy !== null;

  return (
    <Screen>
      <AppText variant="title">Sign in again</AppText>
      <AppText muted>
        Your planner and reminders are safe on this phone. Sign in again to scan prescriptions and look up medicines.
      </AppText>

      <Card>
        <AppText variant="caption" muted>Account on this phone</AppText>
        <AppText variant="subheading">{user.full_name}</AppText>
        <AppText selectable>{user.email}</AppText>
      </Card>

      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void attempt('signin')}
      />

      {error && <Notice tone="danger">{error}</Notice>}
      {waking && busy && (
        <Notice tone="info" title="Waking up the server…">
          The free server sleeps when idle. This can take up to a minute; please keep the app open.
        </Notice>
      )}

      <Button
        title={cooldown.coolingDown ? `Try again in ${cooldown.secondsLeft}s` : 'Sign in'}
        icon="log-in"
        loading={busy === 'signin'}
        disabled={blocked}
        onPress={() => void attempt('signin')}
      />

      {offerRecreate && (
        <Card>
          <Notice tone="warning" title="Did the demo server forget your account?">
            {"The demo server keeps accounts on temporary storage, so they can disappear when it restarts. If your password is right, create the account again with the same name and email. Your plans on this phone stay."}
          </Notice>
          <Button
            title="Create the account again"
            variant="secondary"
            icon="person-add"
            loading={busy === 'recreate'}
            disabled={blocked}
            onPress={() => void attempt('recreate')}
          />
        </Card>
      )}

      <Button title="Use a different account" variant="ghost" icon="log-out" loading={signingOut} onPress={confirmSignOut} />
    </Screen>
  );
}
