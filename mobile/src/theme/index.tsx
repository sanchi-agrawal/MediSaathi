// The website's design system (frontend/src/theme-tokens.css, styles.css,
// theme.css) in React Native. Colours come from the generated token file, so
// they match the site exactly. Dark ("Midnight navy and coral") is the default,
// as on the website; Settings switches to light ("White and purple").
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { webTokens } from '@/web/tokens.generated';

export type Appearance = 'dark' | 'light';
type ToneName = keyof typeof webTokens.dark.tone;

function build(mode: Appearance) {
  const t = webTokens[mode];
  const tone = (name: ToneName) => t.tone[name] as string;
  const isLight = mode === 'light';
  const role = t.role;
  return {
    isDark: !isLight,
    /** Raw website tone, e.g. tone('-91acc4') for var(--tone--91acc4). */
    tone,
    colors: {
      background: role.bg,
      surface: role.card,
      /** Inputs and dashed read-only values (var(--tone--0a1b2d)). */
      surfaceMuted: isLight ? t['surface-secondary'] : tone('-0a1b2d'),
      sidebar: isLight ? t['surface-secondary'] : tone('-08182b'),
      border: role.line,
      inputBorder: isLight ? role.line : tone('-7896b22e'),
      text: role.text,
      textMuted: role.muted,
      label: isLight ? role.text : tone('-b5c7d9'),
      primary: role.coral,
      primaryPressed: isLight ? t.accent : tone('-ff7380'),
      onPrimary: t['on-primary'],
      primarySoft: tone('-ff596715'),
      blue: isLight ? t.accent : tone('-58aaeb'),
      link: tone('-75baf0'),
      eyebrowMuted: tone('-93abc3'),
      footnote: tone('-7891a9'),
      secondaryText: isLight ? t.accent : tone('-c9daec'),
      secondaryBorder: isLight ? role.line : tone('-8aacc52b'),
      // .notice
      noticeText: isLight ? t.accent : tone('-91acc4'),
      noticeBg: isLight ? t['surface-secondary'] : tone('-278dda07'),
      noticeBorder: isLight ? role.line : tone('-278dda22'),
      // .error-message
      errorText: isLight ? t['danger-text'] : tone('-ffa1aa'),
      errorBg: isLight ? t['danger-surface'] : tone('-ff596710'),
      errorBorder: isLight ? t['danger-border'] : tone('-ff59674a'),
      // .review-warning / .handwriting-note
      warning: isLight ? t.warning : tone('-c4a77f'),
      handwriting: isLight ? t.warning : tone('-d6a066'),
      warningBg: isLight ? t['warning-surface'] : 'transparent',
      success: isLight ? t.success : tone('-6bdbaf'),
      danger: t.danger,
      dangerSoft: t['danger-surface'],
      // Badges (.badge, .badge-coral, .badge-green, .badge-muted)
      badge: {
        blue: { fg: tone('-7dbff0'), bg: tone('-278dda12'), border: tone('-278dda26') },
        coral: { fg: tone('-ff8690'), bg: tone('-ff59670d'), border: tone('-ff59672b') },
        green: isLight
          ? { fg: t.success, bg: t['success-surface'], border: t['success-border'] }
          : { fg: tone('-6bdbaf'), bg: tone('-54cf9f10'), border: tone('-54cf9f25') },
        muted: { fg: tone('-8da6bf'), bg: tone('-94b3ce09'), border: tone('-94b3ce19') },
      },
      // .icon-box.coral / .icon-box.blue
      iconCoral: { fg: role.coral, bg: tone('-ff596711'), border: tone('-ff59671b') },
      iconBlue: { fg: isLight ? t.accent : tone('-58aaeb'), bg: tone('-278dda12'), border: tone('-278dda1f') },
      // .sidebar-link.active (used for selected tabs and options)
      activeFg: isLight ? t.accent : tone('-ff929b'),
      activeBg: isLight ? t['surface-secondary'] : tone('-ff596710'),
      activeBorder: isLight ? role.line : tone('-ff59671d'),
      navMuted: tone('-8ea5bb'),
      avatarBg: tone('-19354f'),
      cardGradient: [role.card, tone('-0a1b2e')] as [string, string],
      welcomeGradient: [tone('-11283f'), role.card] as [string, string],
    },
  };
}

export type Theme = ReturnType<typeof build>;
export type Colors = Theme['colors'];

// Spacing and radius from styles.css (phone breakpoints).
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { badge: 6, input: 8, button: 9, notice: 9, icon: 12, panel: 13, welcome: 14, pill: 999, sm: 8, md: 9, lg: 13 } as const;

/** Android accessibility minimum. The website's buttons are 45px; we use 48. */
export const TOUCH_TARGET = 48;

/**
 * Type scale: the website's phone sizes (styles.css @media max-width:440px plus
 * dashboard-typography.css). Text never goes below 11 so it stays readable.
 */
export const type = {
  title: { fontSize: 25, lineHeight: 33, weight: 'semibold', letterSpacing: -0.9 },
  heading: { fontSize: 18, lineHeight: 26, weight: 'semibold', letterSpacing: -0.6 },
  subheading: { fontSize: 16, lineHeight: 24, weight: 'semibold', letterSpacing: -0.3 },
  body: { fontSize: 15, lineHeight: 24, weight: 'regular', letterSpacing: 0 },
  caption: { fontSize: 13, lineHeight: 20, weight: 'regular', letterSpacing: 0 },
  label: { fontSize: 13, lineHeight: 19, weight: 'semibold', letterSpacing: 0 },
  eyebrow: { fontSize: 11, lineHeight: 16, weight: 'semibold', letterSpacing: 1.7 },
  micro: { fontSize: 11, lineHeight: 15, weight: 'semibold', letterSpacing: 1.1 },
  button: { fontSize: 13, lineHeight: 18, weight: 'semibold', letterSpacing: 0 },
} as const;
export type TypeVariant = keyof typeof type;

export const FONT = {
  en: { regular: 'Inter_400Regular', semibold: 'Inter_600SemiBold' },
  hi: { regular: 'NotoSansDevanagari_400Regular', semibold: 'NotoSansDevanagari_600SemiBold' },
} as const;

const KEY = 'medisaathi.appearance'; // same key as the website
const themes = { dark: build('dark'), light: build('light') };
const Ctx = createContext<{ appearance: Appearance; setAppearance: (a: Appearance) => void }>({
  appearance: 'dark',
  setAppearance: () => {},
});

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setState] = useState<Appearance>('dark');
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => v === 'light' && setState('light'), () => {});
  }, []);
  const setAppearance = useCallback((next: Appearance) => {
    setState(next);
    AsyncStorage.setItem(KEY, next).catch(() => {});
  }, []);
  const value = useMemo(() => ({ appearance, setAppearance }), [appearance, setAppearance]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const { appearance, setAppearance } = useContext(Ctx);
  return { ...themes[appearance], appearance, setAppearance };
}
