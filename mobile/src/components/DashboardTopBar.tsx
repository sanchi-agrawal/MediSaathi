// The website's dashboard-topbar (DashboardLayout.tsx): brand, language toggle
// and the profile avatar. The sidebar becomes the bottom tabs; page search is
// left out because the four tabs plus "More" already show every page.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLanguage } from '@/i18n';
import { useAuth } from '@/state/auth';
import { FONT, useTheme } from '@/theme';
import { LanguageToggle } from './form';
import { Brand } from './ui';

/** Same rule as the website's initials(): first letters of up to two words, else "MS". */
export function initials(name: string | null | undefined) {
  return (
    name
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => Array.from(s)[0])
      .join('')
      .toLocaleUpperCase() || 'MS'
  );
}

export function DashboardTopBar() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { t } = useLanguage();
  return (
    <SafeAreaView edges={['top']} style={{ backgroundColor: colors.sidebar, borderBottomWidth: 1, borderColor: colors.border }}>
      <View style={styles.bar}>
        <Brand compact />
        <View style={{ flex: 1 }} />
        <LanguageToggle />
        <Pressable
          onPress={() => router.navigate('/profile')}
          accessibilityRole="button"
          accessibilityLabel={`${user?.full_name ?? ''} · ${t('Settings')}`}
          style={styles.avatarHit}>
          <View style={[styles.avatar, { backgroundColor: colors.avatarBg }]}>
            <Text style={{ fontFamily: FONT.en.semibold, color: colors.text, fontSize: 13 }}>{initials(user?.full_name)}</Text>
          </View>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
  avatarHit: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
