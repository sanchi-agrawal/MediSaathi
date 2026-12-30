// Advice after a photo is picked: suggests a retake when it looks blurry or has
// glare. Never blocks: "Use anyway" dismisses it and the upload stays available.
import { View } from 'react-native';

import type { QualityReport } from '@/lib/photoQuality';
import { AppText, Button, Notice } from './ui';

export function PhotoQualityNotice({
  quality,
  onRetake,
  onDismiss,
}: {
  quality: QualityReport | null;
  onRetake: () => void;
  onDismiss: () => void;
}) {
  if (!quality || quality.issues.length === 0) return null;
  const blurry = quality.issues.includes('blurry');
  const glare = quality.issues.includes('glare');
  return (
    <Notice tone="warning" title="This photo may be hard to read" icon="camera">
      {blurry && <AppText t>The photo looks blurry. Hold the phone steady and tap the screen to focus.</AppText>}
      {glare && <AppText t>Part of the page looks washed out by light or flash. Tilt the page or move away from the lamp.</AppText>}
      <AppText t muted variant="caption">
        A clearer photo helps the AI read the handwriting. You will still review every field.
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
        <Button small icon="camera" title="Retake photo" onPress={onRetake} />
        <Button small variant="secondary" title="Use anyway" onPress={onDismiss} />
      </View>
    </Notice>
  );
}
