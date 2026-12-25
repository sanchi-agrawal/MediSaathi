// Design tokens. Colours follow the system light/dark setting.
import { useColorScheme } from 'react-native';

const light = {
  background: '#F4F7F8',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF3F4',
  border: '#D9E2E5',
  text: '#0F1F24',
  textMuted: '#4B5E64',
  primary: '#0F766E',
  primaryPressed: '#0B5F58',
  onPrimary: '#FFFFFF',
  primarySoft: '#E0F2EF',
  info: '#1D4ED8',
  infoSoft: '#E5EDFF',
  success: '#15803D',
  successSoft: '#E3F5E8',
  warning: '#9A5B00',
  warningSoft: '#FFF3DC',
  danger: '#B42318',
  dangerSoft: '#FDE8E6',
};

const dark: typeof light = {
  background: '#0B1416',
  surface: '#132024',
  surfaceMuted: '#1A2A2F',
  border: '#27393F',
  text: '#E7F0F1',
  textMuted: '#A3B5BA',
  primary: '#2DD4BF',
  primaryPressed: '#5EEAD4',
  onPrimary: '#042F2B',
  primarySoft: '#0F3A36',
  info: '#93B4FF',
  infoSoft: '#18264A',
  success: '#6EE7A0',
  successSoft: '#123222',
  warning: '#FCC864',
  warningSoft: '#3A2A0C',
  danger: '#FF9B91',
  dangerSoft: '#3D1714',
};

export type Colors = typeof light;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const type = {
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  subheading: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
} as const;

/** Minimum touch target (Android accessibility guidance: 48dp). */
export const TOUCH_TARGET = 48;

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { colors: isDark ? dark : light, isDark };
}
