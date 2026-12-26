// The website's AuthSplitLayout (frontend/src/components/AuthSplitLayout.tsx +
// demo-login.css). On a phone the image panel sits on top instead of beside
// the form; the copy, colours and order are the same.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLanguage } from '@/i18n';
import { FONT, useTheme } from '@/theme';
import { LanguageToggle } from './form';
import { Brand, TextLink } from './ui';

const image = require('../../assets/web/auth-healthcare.jpg');

export function AuthSplitLayout({ children }: { children: ReactNode }) {
  const { colors, tone } = useTheme();
  const { language, t } = useLanguage();
  const hi = language === 'hi';
  const font = FONT[language];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['left', 'right', 'bottom']}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.imagePanel}>
          <Image source={image} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
          <LinearGradient
            colors={[tone('-061426bd'), tone('-06142670'), tone('-06142608')]}
            locations={[0, 0.58, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView edges={['top']} style={styles.imageCopy}>
            <Text style={[styles.heading, { fontFamily: font.semibold, color: '#ffffff' }]} accessibilityRole="header">
              {hi ? 'अपनी सेहत को' : t('A clearer way to')}
              {'\n'}
              <Text style={{ color: tone('-ff8999') }}>{hi ? 'बेहतर समझें।' : t('manage care.')}</Text>
            </Text>
            <View style={[styles.accent, { backgroundColor: tone('-ff8999') }]} />
            <Text style={{ fontFamily: font.regular, color: tone('-b7e6ff'), fontSize: 15, lineHeight: hi ? 26 : 23 }}>
              {hi
                ? 'पर्चे, दवाइयों और अगले कदमों को\nआसानी और भरोसे के साथ समझें।'
                : `${t('Understand prescriptions,')}\n${t('medicines and next steps')}\n${t('with confidence.')}`}
            </Text>
          </SafeAreaView>
        </View>
        <View style={styles.formSide} accessibilityLabel={hi ? 'प्रवेश फ़ॉर्म' : t('Access form')}>
          <View style={styles.headerRow}>
            <Brand />
            <LanguageToggle />
          </View>
          <TextLink title={hi ? 'मुख्य पृष्ठ' : 'Back to home'} icon="arrow-back" onPress={() => router.replace('/welcome')} />
          <View style={{ gap: 18 }}>{children}</View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  imagePanel: { height: 270, overflow: 'hidden' },
  imageCopy: { position: 'absolute', left: 24, right: 24, top: 0, bottom: 0, justifyContent: 'center' },
  heading: { fontSize: 30, lineHeight: 40 },
  accent: { width: 74, height: 3, borderRadius: 2, marginVertical: 16 },
  formSide: { padding: 25, gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
});
