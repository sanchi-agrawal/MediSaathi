// The website's dashboard sidebar as bottom tabs. Overview, Prescription
// analysis and Schedule & reminders get their own tab; My medicines, Strip
// Expiry, Medicine pricing and Settings live under "More" (in the sidebar's order).
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { DashboardTopBar } from '@/components/DashboardTopBar';
import { Icon, type IconName } from '@/components/Icon';
import { useLanguage } from '@/i18n';
import { FONT, useTheme } from '@/theme';

function icon(name: IconName) {
  return function TabIcon({ color }: { color: ColorValue | null; size: number }) {
    return <Icon name={name} size={20} color={typeof color === 'string' ? color : '#888'} />;
  };
}

export default function TabLayout() {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  return (
    <Tabs
      screenOptions={{
        header: () => <DashboardTopBar />,
        tabBarActiveTintColor: colors.activeFg,
        tabBarInactiveTintColor: colors.navMuted,
        tabBarActiveBackgroundColor: colors.activeBg,
        tabBarStyle: { backgroundColor: colors.sidebar, borderTopColor: colors.border, minHeight: 60 },
        tabBarLabelStyle: { fontFamily: FONT[language].semibold, fontSize: 11 },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen name="index" options={{ title: t('Overview'), tabBarIcon: icon('dashboard') }} />
      <Tabs.Screen name="scan" options={{ title: t('Analysis'), tabBarIcon: icon('file-scan'), tabBarAccessibilityLabel: t('Prescription analysis') }} />
      <Tabs.Screen name="planner" options={{ title: t('Schedule'), tabBarIcon: icon('calendar-days'), tabBarAccessibilityLabel: t('Schedule & reminders') }} />
      <Tabs.Screen name="profile" options={{ title: t('More'), tabBarIcon: icon('menu') }} />
    </Tabs>
  );
}
