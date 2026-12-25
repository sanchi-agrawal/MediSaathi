// Small set of reusable building blocks. Keep this file lean: add a component
// here only when two or more screens need it.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type TextProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, spacing, TOUCH_TARGET, type, useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const { colors } = useTheme();
  const content = <View style={styles.screenContent}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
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

type Variant = keyof typeof type;
export function AppText({
  variant = 'body',
  muted,
  color,
  style,
  ...props
}: TextProps & { variant?: Variant; muted?: boolean; color?: string }) {
  const { colors } = useTheme();
  return (
    <Text
      {...props}
      style={[type[variant], { color: color ?? (muted ? colors.textMuted : colors.text) }, style]}
      accessibilityRole={variant === 'title' || variant === 'heading' ? 'header' : props.accessibilityRole}
    />
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  accessibilityHint,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  const fg = variant === 'primary' ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
        variant === 'secondary' && {
          backgroundColor: pressed ? colors.primarySoft : colors.surface,
          borderWidth: 1.5,
          borderColor: colors.primary,
        },
        variant === 'ghost' && { backgroundColor: pressed ? colors.primarySoft : 'transparent' },
        inactive && { opacity: 0.55 },
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={20} color={fg} />}
          <Text style={[type.label, { color: fg, flexShrink: 1, textAlign: 'center' }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Card({ children, onPress, accessibilityLabel }: { children: ReactNode; onPress?: () => void; accessibilityLabel?: string }) {
  const { colors } = useTheme();
  const style = [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }];
  if (!onPress) return <View style={style}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [...style, pressed && { backgroundColor: colors.surfaceMuted }]}>
      {children}
    </Pressable>
  );
}

type Tone = 'info' | 'success' | 'warning' | 'danger';
const TONE_ICON: Record<Tone, IconName> = {
  info: 'information-circle',
  success: 'checkmark-circle',
  warning: 'warning',
  danger: 'alert-circle',
};

export function Notice({ tone = 'info', title, children }: { tone?: Tone; title?: string; children?: ReactNode }) {
  const { colors } = useTheme();
  const fg = colors[tone];
  const bg = colors[`${tone}Soft` as const];
  return (
    <View style={[styles.notice, { backgroundColor: bg }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      <Ionicons name={TONE_ICON[tone]} size={22} color={fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 2 }}>
        {title && <AppText variant="label" color={fg}>{title}</AppText>}
        {typeof children === 'string' ? <AppText variant="caption">{children}</AppText> : children}
      </View>
    </View>
  );
}

export function EmptyState({ icon, title, message, children }: { icon: IconName; title: string; message: string; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={36} color={colors.primary} />
      </View>
      <AppText variant="heading" style={{ textAlign: 'center' }}>{title}</AppText>
      <AppText muted style={{ textAlign: 'center' }}>{message}</AppText>
      {children}
    </View>
  );
}

/** Spinner with text, announced to screen readers. */
export function LoadingRow({ text, detail }: { text: string; detail?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.loadingRow} accessible accessibilityLabel={detail ? `${text} ${detail}` : text} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label">{text}</AppText>
        {detail && <AppText variant="caption" muted>{detail}</AppText>}
      </View>
    </View>
  );
}

/** Shown on first launch and in Profile. */
export function DemoDisclaimer() {
  return (
    <Notice tone="warning" title="Not medical advice">
      Reminder and information tool, not medical advice. Use fictional data in this demo.
    </Notice>
  );
}

export function IconBadge({ icon }: { icon: IconName }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.iconBadge, { backgroundColor: colors.primarySoft }]}>
      <Ionicons name={icon} size={24} color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  screenContent: { flex: 1, padding: spacing.lg, gap: spacing.lg },
  button: {
    minHeight: TOUCH_TARGET,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  notice: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: TOUCH_TARGET },
  iconBadge: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
