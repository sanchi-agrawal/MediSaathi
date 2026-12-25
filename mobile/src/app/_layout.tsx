import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { OnboardingProvider, useOnboarding } from '@/state/onboarding';
import { useTheme } from '@/theme';

function RootStack() {
  const { loading, onboarded } = useOnboarding();
  const { colors, isDark } = useTheme();

  // Wait for the stored flag so the welcome screen doesn't flash.
  if (loading) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        {/* Protected screens are reachable only while their guard is true. */}
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="welcome" />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <OnboardingProvider>
      <RootStack />
    </OnboardingProvider>
  );
}
