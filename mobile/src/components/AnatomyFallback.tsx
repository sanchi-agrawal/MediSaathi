// The website's AnatomyFallback (frontend/src/components/AnatomyFallback.tsx):
// the same SVG body outline and messages.
import { View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';

import { useLanguage } from '@/i18n';
import { AppText } from './ui';

export function AnatomyFallback({ loading = false, height = 300 }: { loading?: boolean; height?: number }) {
  const { t } = useLanguage();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', gap: 12, height }} accessibilityRole="text" accessibilityLiveRegion="polite">
      <Svg viewBox="0 0 200 350" width={(height - 50) * (200 / 350)} height={height - 50} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <G fill="#278dda33" stroke="#79c9ee">
          <Ellipse cx="100" cy="40" rx="24" ry="30" />
          <Path d="M87 70 L65 85 42 190 53 195 77 120 78 205 68 330 87 330 100 220 113 330 132 330 122 205 123 120 147 195 158 190 135 85 113 70Z" />
          <Path d="M93 99 Q64 88 78 155 L94 148Z M107 99 Q136 88 122 155 L106 148Z" fill="#278dda88" />
          <Path d="M99 130 C83 110 83 141 102 151 122 132 112 116 99 130" fill="#ff5967" />
        </G>
      </Svg>
      <AppText variant="caption" muted>
        {t(loading ? 'Loading anatomy…' : '3D unavailable. Please reload to try again.')}
      </AppText>
    </View>
  );
}
