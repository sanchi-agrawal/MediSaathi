// Form controls styled like the website's label / input / checkbox rules in
// styles.css. Labels are interface copy and are translated; typed values never are.
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View, type TextInputProps } from 'react-native';

import { Icon } from '@/components/Icon';
import { useLanguage } from '@/i18n';
import { FONT, radius, spacing, TOUCH_TARGET, useTheme } from '@/theme';
import { AppText } from './ui';

export function TextField({
  label,
  error,
  hint,
  password,
  ...props
}: TextInputProps & { label: string; error?: string | null; hint?: string; password?: boolean }) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const [show, setShow] = useState(false);
  const name = t(label);
  return (
    <View style={{ gap: 9 }}>
      <AppText variant="label" color={colors.label}>
        {name}
      </AppText>
      <View>
        <TextInput
          accessibilityLabel={name}
          accessibilityHint={hint ? t(hint) : undefined}
          placeholderTextColor={colors.textMuted}
          {...props}
          secureTextEntry={password ? !show : props.secureTextEntry}
          style={[
            styles.input,
            {
              fontFamily: FONT[language].regular,
              color: colors.text,
              backgroundColor: colors.surfaceMuted,
              borderColor: error ? colors.errorBorder : colors.inputBorder,
            },
            password && { paddingRight: TOUCH_TARGET + 4 },
            props.style,
          ]}
        />
        {password && (
          <Pressable
            onPress={() => setShow(!show)}
            accessibilityRole="button"
            accessibilityLabel={t(show ? 'Hide password' : 'Show password')}
            style={styles.eye}>
            <Icon name={show ? 'eye-off' : 'eye'} size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.errorText}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" muted>
          {t(hint)}
        </AppText>
      ) : null}
    </View>
  );
}

/** .checkbox-label: coral accent box + text. */
export function Checkbox({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const text = t(label);
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      accessibilityLabel={text}
      style={[styles.checkRow, disabled && { opacity: 0.55 }]}>
      <Icon name={checked ? 'square-check' : 'square'} size={22} color={checked ? colors.primary : colors.textMuted} />
      <AppText variant="caption" style={{ flex: 1 }}>
        {text}
      </AppText>
    </Pressable>
  );
}

/** An on/off setting. The whole row is one control for screen readers. */
export function SwitchRow({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={t(label)}
      accessibilityHint={description ? t(description) : undefined}
      style={styles.checkRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label">{t(label)}</AppText>
        {description && (
          <AppText variant="caption" muted>
            {t(description)}
          </AppText>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.inputBorder }}
        thumbColor="#ffffff"
        importantForAccessibility="no-hide-descendants"
      />
    </Pressable>
  );
}

/**
 * Selectable options, styled like the website's option buttons
 * (selected = coral tint, as .sidebar-link.active).
 */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  translateOptions = true,
  groupLabel,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  translateOptions?: boolean;
  /** Screen-reader name when several groups share one visible label (already translated); read before each option. */
  groupLabel?: string;
}) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={{ gap: 9 }}>
      {label ? (
        <AppText variant="label" color={colors.label}>
          {t(label)}
        </AppText>
      ) : null}
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={groupLabel ?? (label ? t(label) : undefined)}>
        {options.map((option) => {
          const selected = option.value === value;
          const text = translateOptions ? t(option.label) : option.label;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityLabel={groupLabel ? `${groupLabel}: ${text}` : undefined}
              accessibilityState={{ selected }}
              style={[
                styles.chip,
                {
                  borderColor: selected ? colors.activeBorder : colors.inputBorder,
                  backgroundColor: selected ? colors.activeBg : colors.surfaceMuted,
                },
              ]}>
              <AppText variant="label" color={selected ? colors.activeFg : colors.secondaryText}>
                {text}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The website's LanguageToggle: "English" / "हिंदी". */
export function LanguageToggle() {
  const { colors } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  return (
    <View
      style={[styles.toggle, { borderColor: colors.inputBorder, backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('English / हिंदी')}>
      {(['en', 'hi'] as const).map((lang) => {
        const on = language === lang;
        return (
          <Pressable
            key={lang}
            onPress={() => setLanguage(lang)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[styles.toggleButton, on && { backgroundColor: colors.primary }]}>
            <AppText
              variant="label"
              color={on ? colors.onPrimary : colors.secondaryText}
              style={{ fontFamily: lang === 'hi' ? FONT.hi.semibold : FONT.en.semibold, fontSize: 12 }}>
              {lang === 'en' ? 'English' : 'हिंदी'}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: TOUCH_TARGET, borderWidth: 1, borderRadius: radius.input, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15 },
  eye: { position: 'absolute', right: 0, top: 0, bottom: 0, width: TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: TOUCH_TARGET },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: TOUCH_TARGET, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.input, borderWidth: 1 },
  toggle: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.input, padding: 3, gap: 3, alignSelf: 'flex-start' },
  toggleButton: { minHeight: 42, minWidth: 64, paddingHorizontal: 10, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
});
