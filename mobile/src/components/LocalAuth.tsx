// The website's LocalAuth form (frontend/src/components/LocalAccounts.tsx):
// same badge, headings, fields, validation order, messages and notes. Two
// mobile additions: the cold-start notice, and a cooldown after a 429 so the
// shared sign-in allowance isn't used up.
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { EMAIL_PATTERN, PASSWORD_MAX, PASSWORD_MIN } from '@/api/auth';
import { ApiError, userMessage } from '@/api/errors';
import { useRateLimitCooldown } from '@/hooks/useRateLimitCooldown';
import { translate, useLanguage } from '@/i18n';
import { useAuth } from '@/state/auth';
import { useTheme } from '@/theme';
import { AuthSplitLayout } from './AuthSplitLayout';
import { TextField } from './form';
import { AppText, Badge, Button, Notice, TextLink } from './ui';

const messages: Record<string, [string, string]> = {
  invalid_input: ['Enter a valid email and password.', 'सही ईमेल और पासवर्ड भरें।'],
  password_policy: ['Password must contain at least 6 characters.', 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'],
  name: ['Enter your full name (2–100 characters).', 'अपना पूरा नाम भरें (2–100 अक्षर)।'],
  mismatch: ['Passwords must match.', 'दोनों पासवर्ड समान होने चाहिए।'],
  email_exists: ['An account with this email already exists. Sign in instead.', 'इस ईमेल से खाता पहले से मौजूद है। साइन इन करें।'],
  invalid_credentials: ['Email or password is incorrect.', 'ईमेल या पासवर्ड गलत है।'],
  rate_limited: ['Too many attempts. Please try again later.', 'बहुत अधिक प्रयास हुए। कुछ देर बाद फिर कोशिश करें।'],
};

export function LocalAuth({ signup = false }: { signup?: boolean }) {
  const { signIn, signUp } = useAuth();
  const { colors } = useTheme();
  const { language } = useLanguage();
  const hi = language === 'hi';
  const cooldown = useRateLimitCooldown();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waking, setWaking] = useState(false);
  const lock = useRef(false);

  const message = (key: string) => (messages[key] ? messages[key][hi ? 1 : 0] : key);

  async function submit() {
    if (lock.current) return;
    const cleanEmail = email.trim();
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const pass = password;
    const matches = !signup || pass === confirm;
    // As on the website, password fields are cleared on every submit.
    setPassword('');
    setConfirm('');
    if (!EMAIL_PATTERN.test(cleanEmail) || pass.length < 1 || pass.length > PASSWORD_MAX) return setError('invalid_input');
    if (signup && pass.length < PASSWORD_MIN) return setError('password_policy');
    if (signup && (cleanName.length < 2 || cleanName.length > 100 || !/\p{L}/u.test(cleanName))) return setError('name');
    if (!matches) return setError('mismatch');
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      if (signup) await signUp(cleanName, cleanEmail, pass, () => setWaking(true));
      else await signIn(cleanEmail, pass, () => setWaking(true));
    } catch (e) {
      if (e instanceof ApiError && e.category === 'rate_limited') cooldown.start();
      // Website messages for its categories; the app's own message for
      // connection problems (the website's "check the local server" text
      // doesn't apply on a phone).
      setError(e instanceof ApiError && messages[e.category] ? e.category : translate(userMessage(e)));
    } finally {
      lock.current = false;
      setBusy(false);
      setWaking(false);
    }
  }

  const action = signup ? (hi ? 'खाता बनाएँ' : 'Create Account') : hi ? 'साइन इन' : 'Sign In';
  return (
    <AuthSplitLayout>
      <Badge tone="coral">{hi ? 'स्थानीय खाता' : 'LOCAL ACCOUNT'}</Badge>
      <AppText variant="title" style={{ fontSize: 28, lineHeight: hi ? 40 : 34 }}>
        {action}
      </AppText>
      <AppText variant="caption" muted>
        {hi ? 'आपका खाता सर्वर पर सहेजा जाता है। ईमेल का सत्यापन नहीं होता।' : 'Your account is saved on the MediSaathi server. Email ownership is not verified.'}
      </AppText>

      {signup && <TextField label={hi ? 'पूरा नाम' : 'Full Name'} value={name} onChangeText={setName} autoComplete="name" maxLength={100} editable={!busy} />}
      <TextField
        label={hi ? 'ईमेल पता' : 'Email Address'}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
        maxLength={254}
        editable={!busy}
      />
      <TextField
        label={hi ? 'पासवर्ड' : 'Password'}
        value={password}
        onChangeText={setPassword}
        password
        autoComplete={signup ? 'new-password' : 'current-password'}
        maxLength={PASSWORD_MAX}
        editable={!busy}
        onSubmitEditing={signup ? undefined : () => void submit()}
        hint={signup ? `${translate('Password must contain at least 6 characters.')} ${translate('Up to 128 characters; passphrases are welcome.')}` : undefined}
      />
      {signup && (
        <TextField
          label={hi ? 'पासवर्ड की पुष्टि करें' : 'Confirm Password'}
          value={confirm}
          onChangeText={setConfirm}
          password
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          editable={!busy}
          onSubmitEditing={() => void submit()}
        />
      )}

      <Button
        title={cooldown.coolingDown ? translate('Try again in {0}s', [cooldown.secondsLeft]) : busy ? (hi ? 'कृपया प्रतीक्षा करें…' : 'Please wait…') : action}
        onPress={() => void submit()}
        loading={busy}
        disabled={cooldown.coolingDown}
      />
      {waking && busy && <Notice title="Waking up the server…">The free server sleeps when idle. This can take up to a minute; please keep the app open.</Notice>}
      {error && (
        <AppText variant="caption" color={colors.errorText} accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {message(error)}
        </AppText>
      )}

      <View style={{ gap: 10 }}>
        <AppText variant="caption" muted>
          {hi
            ? 'पर्चे केवल अस्थायी कार्यक्षेत्र में रहते हैं। लॉग आउट, सत्र समाप्ति या सर्वर बंद होने पर हट जाते हैं। वास्तविक रोगी डेटा उपयोग न करें।'
            : 'Prescriptions remain in a temporary workspace, cleared on logout, workspace expiry or server restart. Use no real patient data.'}
        </AppText>
        <AppText variant="caption" muted>
          {hi
            ? 'पासवर्ड सुरक्षित हैश के रूप में सहेजे जाते हैं। ईमेल सत्यापन और पासवर्ड पुनर्प्राप्ति उपलब्ध नहीं हैं।'
            : 'Passwords are stored as secure hashes. Email verification and password recovery are unavailable.'}
        </AppText>
      </View>
      <TextLink
        title={signup ? (hi ? 'साइन इन' : 'Sign In') : hi ? 'साइन अप' : 'Sign Up'}
        icon="arrow-forward"
        onPress={() => router.replace(signup ? '/sign-in' : '/sign-up')}
      />
    </AuthSplitLayout>
  );
}
