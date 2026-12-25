// Remembers whether the welcome screen has been seen. In Phase 2 the same
// pattern gates the app on sign-in.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

const KEY = 'medisaathi.onboarded.v1';

interface OnboardingState {
  loading: boolean;
  onboarded: boolean;
  complete: () => void;
  reset: () => void;
}

const OnboardingContext = createContext<OnboardingState | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((value) => setOnboarded(value === '1'))
      .catch(() => setOnboarded(false))
      .finally(() => setLoading(false));
  }, []);

  const complete = useCallback(() => {
    setOnboarded(true);
    AsyncStorage.setItem(KEY, '1').catch(() => {});
  }, []);

  const reset = useCallback(() => {
    setOnboarded(false);
    AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);

  return <OnboardingContext.Provider value={{ loading, onboarded, complete, reset }}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding() {
  const value = useContext(OnboardingContext);
  if (!value) throw new Error('useOnboarding must be used inside OnboardingProvider');
  return value;
}
