import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { ServerStatusCard } from '@/components/ServerStatusCard';
import { AppText, Card, IconBadge, Notice, Screen } from '@/components/ui';
import { useAuth } from '@/state/auth';
import { spacing, useTheme } from '@/theme';

export default function Home() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const firstName = user?.full_name.split(' ')[0];
  const actions = [
    {
      icon: 'scan',
      title: 'Scan a prescription',
      text: 'Upload a photo and let AI read the medicines.',
      go: () => router.navigate('/scan'),
    },
    {
      icon: 'calendar',
      title: 'Medicine planner',
      text: 'See your schedule and reminders.',
      go: () => router.navigate('/planner'),
    },
  ] as const;

  return (
    <Screen>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="title">{firstName ? `Namaste, ${firstName}` : 'Namaste'}</AppText>
        <AppText muted>What would you like to do today?</AppText>
      </View>

      <ServerStatusCard />

      {actions.map((action) => (
        <Card key={action.title} onPress={action.go} accessibilityLabel={action.title}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <IconBadge icon={action.icon} />
            <View style={{ flex: 1 }}>
              <AppText variant="subheading">{action.title}</AppText>
              <AppText variant="caption" muted>{action.text}</AppText>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
        </Card>
      ))}

      <Notice tone="info">
        AI can misread handwriting. MediSaathi always asks you to review medicines before they are scheduled.
      </Notice>
    </Screen>
  );
}
