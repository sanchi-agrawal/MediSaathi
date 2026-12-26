// React Native versions of the website's shared pieces (frontend/src/components/ui.tsx
// and the matching rules in styles.css): Brand, Badge, Notice, PageHeading,
// EmptyState, panels, buttons. Interface copy passed as a string is translated
// with the website's dictionaries. Medical source text (OCR, medicine names,
// server facts) goes through AppText without `t`, so it is never translated.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLanguage } from '@/i18n';
import { FONT, radius, spacing, TOUCH_TARGET, type, useTheme, type TypeVariant } from '@/theme';
import { Icon, type IconName } from './Icon';

export type { IconName };

export function Screen({
  children,
  scroll = true,
  edges = ['left', 'right'],
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'left' | 'right' | 'bottom')[];
}) {
  const { colors } = useTheme();
  const content = <View style={styles.screenContent}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

/** Font family for the current language (Noto Sans Devanagari in Hindi, as bilingual.css). */
export function useFont() {
  const { language } = useLanguage();
  return FONT[language];
}

export function AppText({
  variant = 'body',
  muted,
  color,
  style,
  t: shouldTranslate,
  children,
  ...props
}: TextProps & { variant?: TypeVariant; muted?: boolean; color?: string; t?: boolean }) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const v = type[variant];
  const body = shouldTranslate && typeof children === 'string' ? t(children) : children;
  const upper = variant === 'eyebrow' || variant === 'micro';
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: FONT[language][v.weight],
          fontSize: v.fontSize,
          // Devanagari needs taller lines so vowel marks aren't clipped.
          lineHeight: language === 'hi' ? Math.round(v.lineHeight * 1.15) : v.lineHeight,
          letterSpacing: language === 'hi' ? 0 : v.letterSpacing,
          color: color ?? (muted ? colors.textMuted : colors.text),
          textTransform: upper && language === 'en' ? 'uppercase' : 'none',
        },
        style,
      ]}
      accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : props.accessibilityRole}>
      {body}
    </Text>
  );
}

/** .brand: coral icon box, "Medi" + coral "Saathi", "YOUR HEALTH COMPANION". */
export function Brand({ compact = false }: { compact?: boolean }) {
  const { colors, tone } = useTheme();
  const { t } = useLanguage();
  const font = useFont();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityLabel={t('MediSaathi home')}>
      <View style={[styles.brandIcon, { backgroundColor: tone('-ff596715'), borderColor: tone('-ff596731') }]}>
        <Icon name="activity" size={23} strokeWidth={2.5} color={colors.primary} />
      </View>
      {!compact && (
        <View>
          <Text style={{ fontFamily: FONT.en.semibold, fontSize: 23, lineHeight: 28, letterSpacing: -1, color: colors.text }}>
            Medi<Text style={{ color: colors.primary }}>Saathi</Text>
          </Text>
          <Text style={{ fontFamily: font.semibold, fontSize: 8, letterSpacing: 1.5, color: tone('-a3b4c7') }}>{t('YOUR HEALTH COMPANION')}</Text>
        </View>
      )}
    </View>
  );
}

export type BadgeTone = 'blue' | 'coral' | 'green' | 'muted';
/** .badge / .badge-coral / .badge-green / .badge-muted */
export function Badge({ children, tone = 'blue', icon }: { children: ReactNode; tone?: BadgeTone; icon?: IconName }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const font = useFont();
  const c = colors.badge[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]}>
      {icon && <Icon name={icon} size={12} color={c.fg} />}
      <Text style={{ fontFamily: font.semibold, fontSize: 11, lineHeight: 15, letterSpacing: 0.4, color: c.fg, flexShrink: 1 }}>
        {typeof children === 'string' ? t(children) : children}
      </Text>
    </View>
  );
}

type NoticeTone = 'info' | 'success' | 'warning' | 'danger';
/**
 * .notice (ShieldCheck + muted blue text). `danger` uses .error-message and
 * `warning` .review-warning, the website's other two message styles.
 */
export function Notice({ tone = 'info', title, children, icon }: { tone?: NoticeTone; title?: string; children?: ReactNode; icon?: IconName }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const scheme = {
    info: { fg: colors.noticeText, bg: colors.noticeBg, border: colors.noticeBorder, icon: 'shield-checkmark' as IconName },
    success: { fg: colors.badge.green.fg, bg: colors.badge.green.bg, border: colors.badge.green.border, icon: 'checkmark-circle' as IconName },
    warning: { fg: colors.warning, bg: colors.warningBg, border: colors.badge.coral.border, icon: 'alert-triangle' as IconName },
    danger: { fg: colors.errorText, bg: colors.errorBg, border: colors.errorBorder, icon: 'alert-circle' as IconName },
  }[tone];
  return (
    <View style={[styles.notice, { backgroundColor: scheme.bg, borderColor: scheme.border }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      <View style={{ marginTop: 2 }}>
        <Icon name={icon ?? scheme.icon} size={18} color={scheme.fg} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        {title && (
          <AppText variant="label" color={tone === 'info' ? colors.text : scheme.fg}>
            {t(title)}
          </AppText>
        )}
        {typeof children === 'string' ? (
          <AppText variant="caption" color={scheme.fg}>
            {t(children)}
          </AppText>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

/** .page-heading: coral eyebrow, h1, description, optional action. */
export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: ReactNode; description?: string; action?: ReactNode }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={{ gap: 10 }}>
      <AppText variant="eyebrow" color={colors.primary}>
        {t(eyebrow)}
      </AppText>
      {typeof title === 'string' ? <AppText variant="title">{t(title)}</AppText> : title}
      {description ? <AppText muted>{t(description)}</AppText> : null}
      {action}
    </View>
  );
}

/** .panel (and .care-panel's gradient when `gradient`): bordered card, radius 13. */
export function Panel({
  children,
  gradient,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  gradient?: boolean;
  style?: ViewStyle;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const base = [styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }, style];
  if (gradient) {
    return (
      <LinearGradient colors={colors.cardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.panel, { borderColor: colors.border }, style]}>
        {children}
      </LinearGradient>
    );
  }
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [...base, pressed && { backgroundColor: colors.surfaceMuted }]}>
      {children}
    </Pressable>
  );
}
/** Older name still used by some screens. */
export const Card = Panel;

/** .panel-heading: icon box + h2 + small description. */
export function PanelHeading({
  icon,
  title,
  description,
  tone = 'coral',
  right,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  tone?: 'coral' | 'blue';
  right?: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
      {icon && <IconBadge icon={icon} tone={tone} />}
      <View style={{ flex: 1, gap: 3 }}>
        <AppText variant="heading">{t(title)}</AppText>
        {description ? (
          <AppText variant="caption" muted>
            {t(description)}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  iconRight,
  loading,
  disabled,
  small,
  accessibilityHint,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  accessibilityHint?: string;
  /** Spoken name when the visible title is a symbol (e.g. ‹ ›). */
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const font = useFont();
  const label = t(title);
  const inactive = disabled || loading;
  const fg = variant === 'primary' ? colors.onPrimary : variant === 'secondary' ? colors.secondaryText : colors.link;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ? t(accessibilityLabel) : label}
      accessibilityHint={accessibilityHint ? t(accessibilityHint) : undefined}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        variant === 'primary' && { backgroundColor: pressed ? colors.primaryPressed : colors.primary, borderColor: colors.primary },
        variant === 'secondary' && { backgroundColor: pressed ? colors.activeBg : 'transparent', borderColor: colors.secondaryBorder },
        variant === 'ghost' && { backgroundColor: pressed ? colors.activeBg : 'transparent', borderColor: 'transparent' },
        inactive && { opacity: 0.55 },
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Icon name={icon} size={small ? 15 : 17} color={fg} />}
          <Text style={{ fontFamily: font.semibold, fontSize: small ? 12 : 13, lineHeight: 18, color: fg, flexShrink: 1, textAlign: 'center' }}>{label}</Text>
          {iconRight && <Icon name={iconRight} size={small ? 15 : 17} color={fg} />}
        </>
      )}
    </Pressable>
  );
}

/** .text-link: blue inline link with an arrow. */
export function TextLink({ title, onPress, icon = 'arrow-up-right' }: { title: string; onPress: () => void; icon?: IconName }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: TOUCH_TARGET }}>
      <AppText variant="label" color={colors.link}>
        {t(title)}
      </AppText>
      <Icon name={icon} size={15} color={colors.link} />
    </Pressable>
  );
}

/** .empty-state: dashed icon box, h3, text, optional link. */
export function EmptyState({ icon = 'help', title, message, children }: { icon?: IconName; title: string; message?: string; children?: ReactNode }) {
  const { tone } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { borderColor: tone('-5781a247'), backgroundColor: tone('-278dda08') }]}>
        <Icon name={icon} size={26} color={tone('-638dab')} />
      </View>
      <AppText variant="subheading" style={{ textAlign: 'center' }}>
        {t(title)}
      </AppText>
      {message ? (
        <AppText variant="caption" muted style={{ textAlign: 'center', maxWidth: 340 }}>
          {t(message)}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

/** .stat-card: label + icon on top, big value, small note. */
export function StatCard({ label, value, note, icon }: { label: string; value: string; note?: string; icon: IconName }) {
  const { colors, tone } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <AppText variant="caption" color={tone('-617e95')} style={{ flexShrink: 1 }}>
          {t(label)}
        </AppText>
        <Icon name={icon} size={16} color={tone('-617e95')} />
      </View>
      <AppText style={{ fontSize: 27, lineHeight: 36, marginVertical: 4 }}>{t(value)}</AppText>
      {note ? (
        <AppText variant="caption" muted>
          {t(note)}
        </AppText>
      ) : null}
    </View>
  );
}

/** .read-only-value: dashed box for server values the user can't edit. */
export function ReadOnlyValue({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.readOnly, { borderColor: colors.inputBorder }]}>
      {typeof children === 'string' ? <AppText color={colors.textMuted}>{children}</AppText> : children}
    </View>
  );
}

/** Spinner with text, announced to screen readers. */
export function LoadingRow({ text, detail }: { text: string; detail?: string }) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const a = t(text);
  const b = detail ? t(detail) : undefined;
  return (
    <View style={styles.loadingRow} accessible accessibilityLabel={b ? `${a} ${b}` : a} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label">{a}</AppText>
        {b && (
          <AppText variant="caption" muted>
            {b}
          </AppText>
        )}
      </View>
    </View>
  );
}

/** Shown on first launch and in Settings. */
export function DemoDisclaimer() {
  return (
    <Notice tone="warning" title="Not medical advice">
      Reminder and information tool, not medical advice. Use fictional data in this demo.
    </Notice>
  );
}

/** .icon-box.coral / .icon-box.blue */
export function IconBadge({ icon, tone = 'coral' }: { icon: IconName; tone?: 'coral' | 'blue' }) {
  const { colors } = useTheme();
  const c = tone === 'coral' ? colors.iconCoral : colors.iconBlue;
  return (
    <View style={[styles.iconBox, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Icon name={icon} size={20} color={c.fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  screenContent: { flex: 1, padding: spacing.lg, gap: spacing.lg },
  brandIcon: { width: 39, height: 39, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badge: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.badge,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderWidth: 1, borderRadius: radius.notice, paddingVertical: 14, paddingHorizontal: 16 },
  panel: { borderWidth: 1, borderRadius: radius.panel, padding: 20, gap: spacing.md },
  button: {
    minHeight: TOUCH_TARGET,
    borderRadius: radius.button,
    borderWidth: 1,
    paddingHorizontal: 23,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
  },
  buttonSmall: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 11, minHeight: 245, paddingVertical: 25, paddingHorizontal: 15 },
  emptyIcon: {
    width: 59,
    height: 59,
    borderRadius: 17,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  stat: { flex: 1, minWidth: 140, padding: 14, borderRadius: 12, borderWidth: 1 },
  readOnly: { padding: 13, borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.input },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: TOUCH_TARGET },
  iconBox: { width: 43, height: 43, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
