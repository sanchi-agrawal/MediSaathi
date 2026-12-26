// The website's Landing page (frontend/src/pages/Landing.tsx): same sections,
// order and copy, stacked for a phone. Shown before sign-in. The demo safety
// notice is a mobile addition (shown on first launch, as requested).
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnatomyExplorer } from '@/components/Anatomy';
import { LanguageToggle } from '@/components/form';
import { Icon, type IconName } from '@/components/Icon';
import { AppText, Badge, Brand, Button, DemoDisclaimer, IconBadge, Panel } from '@/components/ui';
import { useLanguage } from '@/i18n';
import { useOnboarding } from '@/state/onboarding';
import { FONT, useTheme } from '@/theme';

const features: { icon: IconName; title: string; text: string; tag: string }[] = [
  { icon: 'file-scan', title: 'Prescription analysis', text: 'A clearer view of what is written. Review extracted medicine details alongside your original image.', tag: 'START WITH A SCAN' },
  { icon: 'clipboard', title: 'Medication instructions', text: 'Keep explicit dosage, timing and duration together, with uncertain details marked for your review.', tag: 'CLARITY IN EVERY DETAIL' },
  { icon: 'pill', title: 'Medicine management', text: 'A home for reviewed medicines and your care routine. Schedule integration is coming next.', tag: 'MAKE SPACE FOR YOUR HEALTH' },
];
const steps = [
  ['01', 'Upload your image', 'Choose a clear prescription photo or take a new one.'],
  ['02', 'Review every detail', 'Check extracted text, correct errors and keep unknowns visible.'],
  ['03', 'Confirm, then understand', 'Save and explicitly confirm medicines before requesting an explanation.'],
] as const;

export default function Landing() {
  const { colors, tone } = useTheme();
  const { language, t } = useLanguage();
  const { onboarded, complete } = useOnboarding();
  const next = useRef<'/sign-in' | '/sign-up' | null>(null);
  const font = FONT[language];
  const hi = language === 'hi';
  // The website's phone layout uses clamp(560px, 78svh, 740px); a little shorter here so the
  // organ card stays close to the model on small screens.
  const { height: windowHeight } = useWindowDimensions();
  const anatomyHeight = Math.round(Math.min(560, Math.max(380, windowHeight * 0.62)));

  // Sign-in screens become reachable once the welcome has been seen.
  useEffect(() => {
    if (onboarded && next.current) {
      router.push(next.current);
      next.current = null;
    }
  }, [onboarded]);
  const go = (target: '/sign-in' | '/sign-up') => {
    if (onboarded) return router.push(target);
    next.current = target;
    complete();
  };

  const h2 = { fontFamily: font.semibold, color: colors.text, fontSize: 26, lineHeight: hi ? 38 : 33, letterSpacing: hi ? 0 : -0.8 };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 34, paddingBottom: 40 }}>
        {/* landing-nav */}
        <View style={{ gap: 14 }}>
          <View style={styles.row}>
            <Brand />
            <LanguageToggle />
          </View>
          <View style={styles.row}>
            <Pressable onPress={() => go('/sign-in')} accessibilityRole="link" style={styles.navLink}>
              <AppText variant="label" color={colors.secondaryText}>
                {t('Sign in')}
              </AppText>
            </Pressable>
            <Button small title="Get started" iconRight="arrow-forward" onPress={() => go('/sign-up')} />
          </View>
        </View>

        {/* hero */}
        <View style={{ gap: 18 }}>
          <Badge tone="coral">{t('A LITTLE CLARITY. A LITTLE MORE CARE.')}</Badge>
          <Text style={{ fontFamily: font.semibold, color: colors.text, fontSize: 36, lineHeight: hi ? 52 : 43, letterSpacing: hi ? 0 : -1.4 }} accessibilityRole="header">
            {hi ? (
              <>
                {t('Hindi hero first')}
                {'\n'}
                <Text style={{ color: colors.primary }}>{t('Hindi hero second')}</Text>
              </>
            ) : (
              <>
                {t('Understand Your')}
                {'\n'}
                {t('Prescriptions.')}
                {'\n'}
                <Text style={{ color: colors.primary }}>{t('Take Control')}</Text>
                {'\n'}
                {t('of Your Health.')}
              </>
            )}
          </Text>
          <AppText muted>{t('Your health deserves to make sense. Meet a calmer way to review prescriptions, understand instructions, and keep your next steps in view.')}</AppText>
          <View style={{ gap: 10 }}>
            <Button title="Start with your prescription" iconRight="arrow-up-right" onPress={() => go('/sign-in')} />
            <Button title="Explore dashboard" variant="secondary" onPress={() => go('/sign-in')} />
          </View>
          <View style={[styles.row, { justifyContent: 'flex-start', gap: 20 }]}>
            {(
              [
                ['shield-checkmark', 'Review before you confirm'],
                ['checkmark', 'Built with India in mind'],
              ] as const
            ).map(([icon, text]) => (
              <View key={text} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name={icon} size={16} color={tone('-56a9d7')} />
                <AppText variant="caption" color={tone('-8fa5bb')}>
                  {t(text)}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        {/* hero-visual */}
        <Panel>
          <View style={styles.row}>
            <AppText variant="micro" muted>
              {t('A BETTER CONNECTION TO YOUR HEALTH')}
            </AppText>
            <AppText variant="micro" color={tone('-77adcc')}>
              {t('INTERACTIVE')}
            </AppText>
          </View>
          <AnatomyExplorer height={anatomyHeight} />
          <View style={[styles.floating, { borderColor: tone('-8aafc728'), backgroundColor: colors.surfaceMuted }]}>
            <Icon name="sparkles" size={17} color={colors.primary} />
            <AppText variant="caption" color={tone('-859cb3')}>
              {t('A clearer picture.')}
              {'\n'}
              <Text style={{ color: tone('-ccddec') }}>{t('A more informed you.')}</Text>
            </AppText>
          </View>
        </Panel>

        {/* principles */}
        <View style={[styles.principles, { borderColor: colors.border }]} accessibilityLabel={t('Our approach')}>
          <AppText variant="caption" muted>
            {t('THOUGHTFULLY BUILT')}
            {'\n'}
            <Text style={{ color: tone('-bdd0e2') }}>{t('Around your everyday care.')}</Text>
          </AppText>
          {(
            [
              ['file-scan', 'Your prescription,', 'in focus'],
              ['shield-checkmark', 'Your review,', 'always first'],
              ['pill', 'Your next steps,', 'together'],
            ] as const
          ).map(([icon, a, b]) => (
            <View key={a} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name={icon} size={22} color={colors.blue} />
              <AppText variant="caption" muted>
                {t(a)} <Text style={{ color: tone('-bdd0e2') }}>{t(b)}</Text>
              </AppText>
            </View>
          ))}
        </View>

        {/* features */}
        <View style={{ gap: 16 }}>
          <AppText variant="eyebrow" color={colors.primary}>
            {t('LESS OVERWHELM. MORE UNDERSTANDING.')}
          </AppText>
          <Text style={h2} accessibilityRole="header">
            {t('Care starts with clarity.')}
          </Text>
          <AppText variant="caption" muted>
            {t('From the first scan to the details that matter.')} {t('One considered space for your healthcare.')}
          </AppText>
          {features.map(({ icon, title, text, tag }, i) => (
            <Panel key={title} gradient>
              <View style={styles.row}>
                <IconBadge icon={icon} tone={i % 2 ? 'blue' : 'coral'} />
                <Icon name="arrow-up-right" size={20} color={colors.textMuted} />
              </View>
              <AppText variant="micro" color={tone('-6a89a3')}>
                {t(tag)}
              </AppText>
              <AppText variant="heading">{t(title)}</AppText>
              <AppText variant="caption" muted>
                {t(text)}
              </AppText>
            </Panel>
          ))}
        </View>

        {/* how it works */}
        <View style={{ gap: 16 }}>
          <AppText variant="eyebrow" color={colors.primary}>
            {t('A SMALL STEP TOWARD UNDERSTANDING')}
          </AppText>
          <Text style={h2} accessibilityRole="header">
            {t('Your prescription. Made clearer.')}
          </Text>
          <Badge>{t('Medicines OCR · Python API required')}</Badge>
          {steps.map(([n, title, text]) => (
            <View key={n} style={{ gap: 6 }}>
              <AppText variant="label" color={colors.primary}>
                {n}
              </AppText>
              <AppText variant="heading">{t(title)}</AppText>
              <AppText variant="caption" muted>
                {t(text)}
              </AppText>
            </View>
          ))}
        </View>

        {/* closing */}
        <Panel style={{ padding: 24, gap: 14 }}>
          <AppText variant="eyebrow" color={colors.primary}>
            {t('YOUR HEALTH. YOUR PACE.')}
          </AppText>
          <Text style={h2}>
            {t('A little less confusion.')}
            {'\n'}
            <Text style={{ color: tone('-f98893') }}>{t('A little more confidence.')}</Text>
          </Text>
          <AppText variant="caption" muted>
            {t('Start with a prescription. Stay in control of every detail.')}
          </AppText>
          <Button title="Explore MediSaathi" iconRight="arrow-forward" onPress={() => go('/sign-in')} />
          <View style={{ alignItems: 'center', gap: 8, marginTop: 10 }} accessibilityLabel={t('Language explanation options planned')}>
            <AppText color={tone('-6c8da8')} style={{ fontFamily: FONT.hi.regular }}>
              समझें।
            </AppText>
            <AppText style={{ fontSize: 30, lineHeight: 38, color: tone('-c5dbea') }}>{t('Understand.')}</AppText>
            <AppText variant="caption" color={tone('-6c8da8')}>
              {t('Apni sehat, samjhein.')}
            </AppText>
            <AppText variant="caption" color={tone('-6c8da8')} style={{ textAlign: 'center' }}>
              {t('English · Hindi · Hinglish explanations')}
              {'\n'}
              {t('Available once the AI backend is connected.')}
            </AppText>
          </View>
        </Panel>

        <DemoDisclaimer />

        {/* footer */}
        <View style={[styles.footer, { borderColor: colors.border }]}>
          <Brand />
          <AppText variant="caption" muted>
            {t('Your health, understood.')}
          </AppText>
          <AppText variant="caption" muted>
            {t('An educational and information tool, not medical advice.')} {t('Always verify prescription details with your healthcare professional.')}{' '}
            {t('Handwriting extraction is experimental.')}
          </AppText>
          <AppText variant="micro" muted>
            {t('MADE WITH CARE, FOR INDIA')} · © {new Date().getFullYear()} MediSaathi
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  navLink: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 4 },
  floating: { flexDirection: 'row', gap: 12, borderWidth: 1, borderRadius: 12, padding: 14, alignItems: 'center' },
  principles: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 24, gap: 18 },
  footer: { borderTopWidth: 1, paddingTop: 28, gap: 12 },
});
