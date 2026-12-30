import { Inter_400Regular, Inter_600SemiBold } from "@expo-google-fonts/inter";
import {
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_600SemiBold,
} from "@expo-google-fonts/noto-sans-devanagari";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { ServerWaking } from "@/components/ServerWaking";
import { Screen } from "@/components/ui";
import { useLanguage } from "@/i18n";
import { AuthProvider, useAuth } from "@/state/auth";
import { OnboardingProvider, useOnboarding } from "@/state/onboarding";
import { PlannerProvider } from "@/state/planner";
import { PrescriptionProvider } from "@/state/prescription";
import { AppearanceProvider, FONT, spacing, useTheme } from "@/theme";

/** Only when no account is saved on this phone: wake the server before sign-in. */
function Startup() {
  const { status, startupError, retryStartup } = useAuth();
  const mode = status === "offline" ? "offline" : status === "waking" ? "waking" : "connecting";
  return (
    <Screen edges={["top", "left", "right"]}>
      <View style={{ flex: 1, justifyContent: "center", gap: spacing.lg }}>
        <ServerWaking mode={mode} error={startupError} onRetry={retryStartup} />
      </View>
    </Screen>
  );
}

function RootStack() {
  const { loading, onboarded } = useOnboarding();
  const { status } = useAuth();
  const { colors, isDark } = useTheme();
  const { t, language } = useLanguage();

  // Wait for the stored flag so the welcome screen doesn't flash.
  if (loading || status === "loading")
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  const starting =
    status === "starting" || status === "waking" || status === "offline";
  const header = {
    headerShown: true,
    headerStyle: { backgroundColor: colors.sidebar },
    headerTintColor: colors.text,
    headerTitleStyle: { fontFamily: FONT[language].semibold, fontSize: 16 },
    headerShadowVisible: false,
  };

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      {onboarded && starting ? (
        <Startup />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          {/* Each group is reachable only while its guard is true. */}
          {/* The landing page is shown before sign-in, as on the website. */}
          <Stack.Protected guard={!onboarded || status === 'signedOut'}>
            <Stack.Screen name="welcome" />
          </Stack.Protected>
          <Stack.Protected guard={onboarded && status === "signedOut"}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
          <Stack.Protected guard={onboarded && status === "signedIn"}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="medicines" options={{ ...header, title: t("My medicines") }} />
            <Stack.Screen
              name="review"
              options={{ ...header, title: t("Review medicines") }}
            />
            <Stack.Screen
              name="plan-editor"
              options={{ ...header, title: t("Medicine") }}
            />
            <Stack.Screen
              name="sign-in-again"
              options={{ ...header, title: t("Sign in again") }}
            />
            <Stack.Screen
              name="medicine-info"
              options={{ ...header, title: t("Medicine information") }}
            />
            <Stack.Screen
              name="expiry"
              options={{ ...header, title: t("Strip Expiry") }}
            />
            <Stack.Screen
              name="prices"
              options={{ ...header, title: t("Medicine pricing") }}
            />
          </Stack.Protected>
        </Stack>
      )}
    </>
  );
}

export default function RootLayout() {
  // Inter (website body font) and Noto Sans Devanagari (website Hindi font).
  // If loading fails the app still renders with the system font.
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_600SemiBold,
  });
  if (!fontsLoaded && !fontError)
    return <View style={{ flex: 1, backgroundColor: "#061426" }} />;
  return (
    <AppearanceProvider>
      <OnboardingProvider>
        <AuthProvider>
          <PrescriptionProvider>
            <PlannerProvider>
              <RootStack />
            </PlannerProvider>
          </PrescriptionProvider>
        </AuthProvider>
      </OnboardingProvider>
    </AppearanceProvider>
  );
}
