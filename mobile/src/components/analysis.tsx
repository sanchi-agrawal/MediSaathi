// Pieces of the website's Prescription analysis page (PrescriptionFlow.tsx +
// styles.css): workflow steps, section options and the care panel.
import { Pressable, Text, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { FONT, useTheme } from '@/theme';
import { Icon } from './Icon';
import { AppText, Notice, Panel } from './ui';

/** .workflow-steps: 1 Upload & analyze · 2 Review all ten fields · 3 Confirm & explain */
export function WorkflowSteps({ current }: { current: 1 | 2 | 3 }) {
  const { colors, tone } = useTheme();
  const { t } = useLanguage();
  const steps = [' Upload & analyze', ' Review all ten fields', ' Confirm & explain'];
  return (
    <View style={{ gap: 10, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border }}>
      {steps.map((label, i) => {
        const on = i + 1 === current;
        return (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }} accessibilityState={{ selected: on }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                borderWidth: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: on ? tone('-ff596747') : tone('-5a799640'),
                backgroundColor: on ? tone('-ff59671b') : 'transparent',
              }}>
              <AppText variant="caption" color={on ? tone('-ff9ba4') : tone('-52718a')}>
                {i + 1}
              </AppText>
            </View>
            <AppText variant="caption" color={on ? tone('-ff9ba4') : colors.textMuted}>
              {t(label)}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

/** .section-option: checkbox card with a title and small description. */
export function SectionOption({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { tone } = useTheme();
  const { t } = useLanguage();
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      accessibilityLabel={t(label)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingVertical: 12,
        paddingHorizontal: 13,
        borderWidth: 1,
        borderRadius: 8,
        borderColor: checked ? tone('-278dda47') : tone('-638aa421'),
        backgroundColor: checked ? tone('-278dda08') : 'transparent',
        opacity: disabled ? 0.6 : 1,
      }}>
      <View style={{ flex: 1, gap: 3 }}>
        <AppText variant="label">{t(label)}</AppText>
        <AppText variant="caption" color={tone('-69859e')}>
          {t('Independent extraction, review and confirmation')}
        </AppText>
      </View>
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 4,
          borderWidth: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: checked ? tone('-278dda') : tone('-193047'),
          borderColor: checked ? tone('-278dda') : tone('-42647f'),
        }}>
        {checked && <Icon name="checkmark" size={13} color="#ffffff" />}
      </View>
    </Pressable>
  );
}

/** .care-panel + .handwriting-note + workspace notice. */
export function CarePanel() {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const font = FONT[language];
  return (
    <>
      <Panel gradient style={{ padding: 24, gap: 14 }}>
        <AppText variant="eyebrow" color={colors.primary}>
          {t('A MOMENT OF CARE')}
        </AppText>
        <Text style={{ fontFamily: font.semibold, color: colors.text, fontSize: 22, lineHeight: language === 'hi' ? 34 : 30 }}>
          {t('Keep the source.')}
          {'\n'}
          {t('Check every detail.')}
        </Text>
        {[' Use a sharp, well-lit image.', ' Missing information stays unknown.', ' Confirming does not resolve uncertainty.', ' Edits remove prior confirmation.'].map((line) => (
          <View key={line} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Icon name="checkmark" size={16} color={colors.success} />
            <AppText variant="caption" muted style={{ flex: 1 }}>
              {t(line)}
            </AppText>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 10, paddingTop: 16, borderTopWidth: 1, borderColor: colors.border }}>
          <Icon name="alert-triangle" size={18} color={colors.handwriting} />
          <AppText variant="caption" color={colors.handwriting} style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.semibold }}>{t('Handwriting is experimental.')}</Text>
            {t(' Check all extracted text against the original. This is not medical advice.')}
          </AppText>
        </View>
      </Panel>
      <Notice>Prescription workspaces expire after 30 minutes and are held only in server memory. Images are sent only when you choose Analyze.</Notice>
    </>
  );
}
