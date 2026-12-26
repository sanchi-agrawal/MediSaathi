import { useState } from 'react';
import { Alert } from 'react-native';

import { translate } from '@/i18n';
import { cancelAllReminders } from '@/lib/reminders';
import { useAuth } from '@/state/auth';
import { usePrescription } from '@/state/prescription';

/** Sign out with a confirmation. Cancels this phone's reminders: they can show medicine details. */
export function useSignOut() {
  const { signOut } = useAuth();
  const { clear } = usePrescription();
  const [signingOut, setSigningOut] = useState(false);

  async function run() {
    setSigningOut(true);
    clear();
    await cancelAllReminders().catch(() => {});
    await signOut();
    // Again, in case a reminder update was still finishing in the background.
    await cancelAllReminders().catch(() => {});
  }

  function confirmSignOut() {
    Alert.alert(
      translate('Sign out?'),
      translate('Medicine reminders on this phone will stop. Your plans stay on this phone and come back when you sign in with the same email.'),
      [
        { text: translate('Cancel'), style: 'cancel' },
        { text: translate('Sign out'), style: 'destructive', onPress: () => void run() },
      ],
    );
  }

  return { confirmSignOut, signingOut };
}
