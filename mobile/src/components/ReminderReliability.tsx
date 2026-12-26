// Battery-saver guidance for phone makers known to delay or drop reminders.
import { useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { detectMaker } from '@/lib/oem';
import { openBatterySettings } from '@/lib/reminders';
import { spacing, TOUCH_TARGET, useTheme } from '@/theme';
import { Icon } from '@/components/Icon';
import { AppText, Button, Card } from './ui';

function phoneMaker() {
  if (Platform.OS !== 'android') return null;
  const constants = Platform.constants as { Manufacturer?: string; Brand?: string };
  return detectMaker(constants.Manufacturer, constants.Brand);
}

export function ReminderReliability() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const guide = phoneMaker();
  if (!guide) return null;

  return (
    <Card>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={t('Keep reminders on time on your {0} phone', [guide.label])}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: TOUCH_TARGET }}>
        <Icon name="battery-charging" size={22} color={colors.warning} />
        <View style={{ flex: 1 }}>
          <AppText variant="label" t>Keep reminders on time</AppText>
          <AppText variant="caption" muted>
            {t('{0} phones can delay reminders to save battery.', [guide.label])}
          </AppText>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </Pressable>
      {open && (
        <>
          {guide.steps.map((step, i) => (
            <AppText key={step} variant="caption">{`${i + 1}. ${t(step)}`}</AppText>
          ))}
          <Button title="Open MediSaathi app info" icon="settings" variant="secondary" onPress={() => void Linking.openSettings()} />
          <Button title="Battery optimisation list" icon="battery-half" variant="ghost" onPress={() => void openBatterySettings()} />
          <AppText variant="caption" muted t>
            Menu names differ between phone models and Android versions. Look for similar wording.
          </AppText>
        </>
      )}
    </Card>
  );
}
