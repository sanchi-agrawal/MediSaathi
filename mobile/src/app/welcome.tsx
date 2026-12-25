import { View } from 'react-native';

import { AppText, Button, IconBadge, Notice, Screen } from '@/components/ui';
import { useOnboarding } from '@/state/onboarding';
import { spacing } from '@/theme';

const POINTS = [
  { icon: 'scan', title: 'Scan a prescription', text: 'AI reads the medicines, strengths and instructions.' },
  { icon: 'create', title: 'Check every detail', text: 'You review and correct anything uncertain before it is used.' },
  { icon: 'alarm', title: 'Get reminded on time', text: 'Turn the confirmed medicines into a schedule with reminders.' },
] as const;

export default function Welcome() {
  const { complete } = useOnboarding();
  return (
    <Screen>
      <View style={{ gap: spacing.sm, marginTop: spacing.xl }}>
        <AppText variant="title">MediSaathi</AppText>
        <AppText variant="subheading" muted>
          Understand your prescription. Take the right medicine at the right time.
        </AppText>
      </View>

      <View style={{ gap: spacing.lg }}>
        {POINTS.map((point) => (
          <View key={point.title} style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }}>
            <IconBadge icon={point.icon} />
            <View style={{ flex: 1 }}>
              <AppText variant="label">{point.title}</AppText>
              <AppText variant="caption" muted>{point.text}</AppText>
            </View>
          </View>
        ))}
      </View>

      <Notice tone="warning" title="Not medical advice">
        {"MediSaathi is a reminder and information tool. Always follow your doctor's and pharmacist's instructions."}
      </Notice>

      <View style={{ flex: 1 }} />
      <Button title="Get started" icon="arrow-forward" onPress={complete} />
    </Screen>
  );
}
