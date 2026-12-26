// The website's Overview page (frontend/src/pages/Overview.tsx): same heading,
// welcome panel, four stat cards, prescription space, next steps, review note
// and pricing link. Where the app knows a real value (this workspace's
// prescription, confirmed medicines, plans on this phone) it shows it in place
// of the website's "—" placeholder. The server status card is a mobile
// addition for the free server's cold start.
import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { ServerStatusCard } from '@/components/ServerStatusCard';
import { AppText, Badge, Button, EmptyState, IconBadge, PageHeading, Panel, Screen, TextLink } from '@/components/ui';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/state/auth';
import { usePlanner } from '@/state/planner';
import { usePrescription } from '@/state/prescription';
import { FONT, useTheme } from '@/theme';

/** The website's Greeting component. */
function greeting(name: string | null | undefined, hi: boolean) {
  const first = name?.trim().split(/\s+/)[0];
  if (first) return hi ? `वापसी पर स्वागत है, ${first}!` : `Welcome back, ${first}!`;
  return hi ? 'MediSaathi में आपका स्वागत है!' : 'Welcome to MediSaathi!';
}

export default function Overview() {
  const { colors, tone } = useTheme();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { active, medicines } = usePrescription();
  const { plans } = usePlanner();
  const hi = language === 'hi';
  const font = FONT[language];
  const confirmed = medicines?.confirmed ? (medicines.records?.length ?? 0) : 0;

  const stats: { icon: IconName; label: string; value: string; foot: string; to: Href }[] = [
    { icon: 'file-scan', label: 'Prescriptions', value: active ? '1' : '—', foot: 'Start with your first image', to: '/scan' },
    {
      icon: 'pill',
      label: 'Medicines',
      value: confirmed ? String(confirmed) : '—',
      foot: confirmed ? 'Confirmed medicines' : 'No confirmed medicines yet',
      to: '/medicines',
    },
    { icon: 'scan', label: 'Medicine Strip Expiry Scanner', value: '—', foot: 'Review visible packaging dates', to: '/expiry' },
    {
      icon: 'calendar-days',
      label: 'Upcoming reminders',
      value: plans.length ? String(plans.length) : '—',
      foot: plans.length ? 'Medicines with reminders on this phone' : 'No medicines planned yet',
      to: '/planner',
    },
  ];

  return (
    <Screen>
      <PageHeading
        eyebrow="YOUR HEALTH, UNDERSTOOD"
        title={greeting(user?.full_name, hi)}
        description="Welcome to your health space. Let’s take it one step at a time."
        action={<Button title="Add prescription" icon="add" onPress={() => router.navigate('/scan')} />}
      />

      <ServerStatusCard />

      {/* overview-welcome */}
      <Panel gradient style={{ gap: 16, padding: 22 }}>
        <Badge tone="coral" icon="sparkles">
          YOUR CARE STARTS HERE
        </Badge>
        <Text style={{ fontFamily: font.semibold, fontSize: 26, lineHeight: hi ? 38 : 33, color: colors.text, letterSpacing: hi ? 0 : -0.8 }}>
          {t('Less paperwork.')}
          {'\n'}
          <Text style={{ color: colors.primary }}>{t('More understanding.')}</Text>
        </Text>
        <AppText muted>
          {t('Turn a prescription photo into a careful review.')} {t('You stay in control of every detail.')}
        </AppText>
        <Button title="Review a prescription" iconRight="arrow-forward" onPress={() => router.navigate('/scan')} />
      </Panel>

      {/* stat-grid */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {stats.map(({ icon, label, value, foot, to }, i) => (
          <Pressable
            key={label}
            onPress={() => router.navigate(to)}
            accessibilityRole="button"
            accessibilityLabel={`${t(label)}: ${value === '—' ? t(foot) : value}`}
            style={({ pressed }) => ({
              flexGrow: 1,
              flexBasis: '45%',
              padding: 14,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
              gap: 6,
            })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <IconBadge icon={icon} tone={i % 2 ? 'blue' : 'coral'} />
              <Icon name="arrow-up-right" size={16} color={tone('-617e95')} />
            </View>
            <AppText variant="caption" color={tone('-617e95')}>
              {t(label)}
            </AppText>
            <AppText style={{ fontSize: 27, lineHeight: 34 }}>{value}</AppText>
            <AppText variant="caption" muted>
              {t(foot)}
            </AppText>
          </Pressable>
        ))}
      </View>

      {/* overview-columns: prescription space */}
      <Panel>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <AppText variant="heading">{t('Your prescription space')}</AppText>
          <Badge tone={active ? 'green' : 'muted'}>{active ? 'Connected' : 'Not connected'}</Badge>
        </View>
        {active ? (
          <View style={{ gap: 10 }}>
            <AppText variant="caption" muted>
              {t(confirmed ? 'Medicines confirmed' : 'Review and confirm your medicines')}
            </AppText>
            <TextLink title="Open prescription analysis" onPress={() => router.navigate('/scan')} />
          </View>
        ) : (
          <EmptyState
            icon="file-scan"
            title="Your first step can be a small one."
            message="Upload a prescription image to explore the review experience. Your confirmed records will belong here once the API is connected.">
            <TextLink title="Open prescription analysis" onPress={() => router.navigate('/scan')} />
          </EmptyState>
        )}
      </Panel>

      {/* next-steps */}
      <Panel>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <AppText variant="heading">{t('A considered next step')}</AppText>
          <AppText variant="micro" muted>
            {t('EXPLORE')}
          </AppText>
        </View>
        {(
          [
            { icon: 'file-scan', title: 'Understand a prescription', text: 'Upload, review, then confirm.', to: '/scan' },
            { icon: 'calendar-days', title: 'Make room for your routine', text: 'Explore the schedule integration space.', to: '/planner' },
          ] as const
        ).map(({ icon, title, text, to }) => (
          <Pressable
            key={to}
            onPress={() => router.navigate(to)}
            accessibilityRole="button"
            accessibilityLabel={t(title)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
            <IconBadge icon={icon} tone="blue" />
            <View style={{ flex: 1 }}>
              <AppText variant="label">{t(title)}</AppText>
              <AppText variant="caption" muted>
                {t(text)}
              </AppText>
            </View>
            <Icon name="arrow-up-right" size={17} color={colors.textMuted} />
          </Pressable>
        ))}
      </Panel>

      {/* overview-note */}
      <View
        style={{
          flexDirection: 'row',
          gap: 12,
          padding: 18,
          borderRadius: 13,
          borderWidth: 1,
          borderColor: colors.noticeBorder,
          backgroundColor: colors.noticeBg,
        }}>
        <Icon name="shield-checkmark" size={20} color={colors.blue} />
        <View style={{ flex: 1, gap: 6 }}>
          <AppText variant="label">{t('Your review matters.')}</AppText>
          <AppText variant="caption" muted>
            {t('MediSaathi helps organize information. It does not replace a doctor, diagnose conditions or recommend treatment.')}
          </AppText>
        </View>
      </View>

      <Panel onPress={() => router.navigate('/prices')} accessibilityLabel={t('Medicine Price Comparison')}>
        <AppText variant="heading">{t('Medicine Price Comparison')}</AppText>
        <AppText variant="caption" muted>
          {t('Compare available medicine listings across healthcare platforms.')}
        </AppText>
        <View style={{ alignSelf: 'flex-start' }}>
          <Button small variant="secondary" title="Compare Prices" onPress={() => router.navigate('/prices')} />
        </View>
      </Panel>

      <View style={{ gap: 4, paddingVertical: 8 }}>
        <AppText variant="caption" muted>
          {t('MediSaathi · Your health, understood.')}
        </AppText>
        <AppText variant="caption" muted>
          {t('Information tool. Always verify with a healthcare professional.')}
        </AppText>
      </View>
    </Screen>
  );
}
